import crypto from "node:crypto";
import mongoose from "mongoose";
import Payment from "../models/Payment.js";
import PaymentEvent from "../models/PaymentEvent.js";
import User from "../models/user.model.js";
import PaymentError from "../utils/payment-error.js";

const PLAN_PRICES = {
  pro: {
    amountPaisa: 900,       // $9.00 USD (900 cents)
    currency: "USD",
    label: "Pro Plan (Monthly)",
  },
};

const GATEWAY_TIMEOUT_MS = 10000;
const PAYMENT_LEASE_MS = 2 * 60 * 1000;
const EVENT_LEASE_MS = 2 * 60 * 1000;
const RECONCILE_AFTER_MS = 5 * 60 * 1000;
const MAX_RECONCILE_BATCH = 50;

/* ===================================================== */
/* Gateway helpers                                       */
/* ===================================================== */

function gatewayConfig() {
  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWD;

  if (!storeId || !storePassword) {
    throw new PaymentError(
      "gateway_unavailable",
      "Payment gateway credentials are not configured.",
      { statusCode: 503, retryable: true }
    );
  }

  return {
    storeId,
    storePassword,
    baseUrl:
      process.env.SSLCOMMERZ_IS_LIVE === "true"
        ? "https://securepay.sslcommerz.com"
        : "https://sandbox.sslcommerz.com",
  };
}

async function gatewayRequest(path, parameters, method = "GET") {
  const config = gatewayConfig();
  const url = new URL(path, config.baseUrl);

  const values = new URLSearchParams({
    ...parameters,
    store_id: config.storeId,
    store_passwd: config.storePassword,
    format: "json",
  });

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    GATEWAY_TIMEOUT_MS
  );

  try {
    const response = await fetch(
      method === "GET" ? `${url}?${values}` : url,
      {
        method,
        headers:
          method === "POST"
            ? { "Content-Type": "application/x-www-form-urlencoded" }
            : undefined,
        body: method === "POST" ? values : undefined,
        signal: controller.signal,
      }
    );

    const responseText = await response.text();

    console.error("[SSLCommerz] Gateway response:", {
      endpoint: path,
      method,
      status: response.status,
      ok: response.ok,
      body: responseText.slice(0, 1500),
    });

    if (!response.ok) {
      throw new PaymentError(
        "gateway_unavailable",
        `SSLCommerz returned HTTP ${response.status}.`,
        { statusCode: 503, retryable: true }
      );
    }

    let result;

    try {
      result = JSON.parse(responseText);
    } catch {
      throw new PaymentError(
        "gateway_invalid_response",
        "SSLCommerz returned an unreadable response.",
        { statusCode: 503, retryable: true }
      );
    }

    if (!result || typeof result !== "object" || Array.isArray(result)) {
      throw new PaymentError(
        "gateway_invalid_response",
        "SSLCommerz returned an invalid response.",
        { statusCode: 503, retryable: true }
      );
    }

    return result;
  } catch (error) {
    console.error("[SSLCommerz] Request failed:", {
      endpoint: path,
      errorName: error?.name,
      errorMessage: error?.message,
      cause: error?.cause?.message,
    });

    if (error instanceof PaymentError) throw error;

    throw new PaymentError(
      error?.name === "AbortError"
        ? "gateway_timeout"
        : "gateway_unavailable",
      error?.name === "AbortError"
        ? "SSLCommerz request timed out."
        : "SSLCommerz is temporarily unavailable.",
      { statusCode: 503, retryable: true }
    );
  } finally {
    clearTimeout(timeout);
  }
}

/* ===================================================== */
/* Utilities                                             */
/* ===================================================== */

export function moneyToPaisa(value) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const text = String(value).trim();
  const match = /^(0|[1-9]\d*)(?:\.(\d{1,2}))?$/.exec(text);
  if (!match) return null;

  const fraction = (match[2] || "").padEnd(2, "0");
  const paisa = Number(match[1]) * 100 + Number(fraction || 0);
  return Number.isSafeInteger(paisa) ? paisa : null;
}

export function addOneMonth(date) {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();
  const targetMonth = month + 1;
  const targetYear = year + Math.floor(targetMonth / 12);
  const normalizedMonth = targetMonth % 12;
  const lastDay = new Date(
    Date.UTC(targetYear, normalizedMonth + 1, 0)
  ).getUTCDate();
  const result = new Date(date);
  result.setUTCFullYear(targetYear, normalizedMonth, Math.min(day, lastDay));
  return result;
}

/* ===================================================== */
/* Validation — handles USD→BDT conversion               */
/* ===================================================== */

function doOwnershipCheck(validation, payment) {
  const expectedUserId = String(payment.userId);
  if (
    validation.value_a !== expectedUserId ||
    validation.value_b !== payment.tran_id
  ) {
    throw new PaymentError(
      "payment_ownership_mismatch",
      "The validated payment does not match its owner.",
      { statusCode: 409 }
    );
  }
}

export function verifyValidationResponse(validation, payment, requestedValId) {
  if (validation?.APIConnect && validation.APIConnect !== "DONE") {
    throw new PaymentError(
      "gateway_unavailable",
      "SSLCommerz could not validate the transaction.",
      { statusCode: 503, retryable: true }
    );
  }

  const status = String(validation?.status || "").toUpperCase();
  if (status === "INVALID_TRANSACTION") {
    throw new PaymentError(
      "invalid_val_id",
      "SSLCommerz did not recognize the validation ID.",
      { statusCode: 400 }
    );
  }
  if (!["VALID", "VALIDATED"].includes(status)) {
    throw new PaymentError(
      "gateway_unavailable",
      "SSLCommerz has not confirmed this payment.",
      { statusCode: 503, retryable: true }
    );
  }

  if (validation.val_id !== requestedValId) {
    throw new PaymentError(
      "validation_id_mismatch",
      "SSLCommerz returned a different validation ID.",
      { statusCode: 400 }
    );
  }
  if (validation.tran_id !== payment.tran_id) {
    throw new PaymentError(
      "transaction_id_mismatch",
      "SSLCommerz returned a different transaction ID.",
      { statusCode: 400 }
    );
  }

  const expectedPaisa = Number.isSafeInteger(payment.amountPaisa)
    ? payment.amountPaisa
    : moneyToPaisa(payment.amount);

  if (expectedPaisa === null) {
    throw new PaymentError(
      "amount_mismatch",
      "Order amount could not be verified.",
      { statusCode: 409 }
    );
  }

  const paymentCurrency = String(payment.currency || "").toUpperCase();
  const validationCurrency = String(validation.currency || "").toUpperCase();
  const validationCurrencyType = String(
    validation.currency_type || ""
  ).toUpperCase();

  // Scenario 1: same currency — strict comparison
  if (validationCurrency === paymentCurrency) {
    const actualPaisa = moneyToPaisa(validation.amount);
    if (actualPaisa === null || actualPaisa !== expectedPaisa) {
      throw new PaymentError(
        "amount_mismatch",
        `Amount mismatch: expected ${expectedPaisa / 100} ${paymentCurrency}, got ${validation.amount} ${validationCurrency}.`,
        { statusCode: 409 }
      );
    }
    doOwnershipCheck(validation, payment);
    return validation;
  }

  // Scenario 2 & 3: gateway converted the currency
  const isUsdToBdt =
    paymentCurrency === "USD" && validationCurrency === "BDT";

  if (!isUsdToBdt) {
    throw new PaymentError(
      "currency_mismatch",
      `Currency mismatch: expected ${paymentCurrency}, got ${validationCurrency}.`,
      { statusCode: 409 }
    );
  }

  // Scenario 2: currency_amount is available — strict comparison
  if (validation.currency_amount != null && validationCurrencyType === "USD") {
    const originalPaisa = moneyToPaisa(validation.currency_amount);
    if (originalPaisa === null || originalPaisa !== expectedPaisa) {
      throw new PaymentError(
        "amount_mismatch",
        `Amount mismatch: expected ${expectedPaisa / 100} USD, got ${validation.currency_amount} USD (converted to ${validation.amount} BDT).`,
        { statusCode: 409 }
      );
    }
    doOwnershipCheck(validation, payment);
    return validation;
  }

  // Scenario 3: no currency_amount — accept the BDT settlement
  console.warn(
    `[PAYMENT] No currency_amount in validation for ${payment.tran_id}. ` +
    `Accepting BDT settlement (${validation.amount} BDT for ${payment.amount} USD).`
  );
  doOwnershipCheck(validation, payment);
  return validation;
}

/* ===================================================== */
/* MongoDB transaction support check                     */
/* ===================================================== */

function assertMongoTransactionSupport() {
  const topology = mongoose.connection.getClient()?.topology?.description;
  const topologyType = topology?.type;
  const servers = Array.from(topology?.servers?.values?.() || []);
  const maxWireVersion = Math.max(
    0,
    ...servers.map((server) => server.maxWireVersion || 0)
  );
  const replicaSet =
    (topologyType === "ReplicaSetWithPrimary" ||
      servers.some((server) => server.type === "RSPrimary")) &&
    maxWireVersion >= 7;
  const sharded =
    (topologyType === "Sharded" ||
      servers.some((server) => server.type === "Mongos")) &&
    maxWireVersion >= 8;
  const loadBalanced = topologyType === "LoadBalanced" && maxWireVersion >= 8;

  if (!replicaSet && !sharded && !loadBalanced) {
    throw new Error(
      "Payment fulfillment requires MongoDB 4.0+ replica-set transactions or MongoDB 4.2+ sharded transactions."
    );
  }
}

export async function initializePaymentInfrastructure() {
  assertMongoTransactionSupport();
  await Promise.all([
    Payment.createIndexes(),
    PaymentEvent.createIndexes(),
    User.createIndexes(),
  ]);
  await migrateLegacySubscriptions();
}

/* ===================================================== */
/* URL & conflict helpers                                */
/* ===================================================== */

function paymentUrl(value, expectedBaseUrl) {
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      url.hostname !== new URL(expectedBaseUrl).hostname
    ) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

function paymentConflict(message) {
  return new PaymentError("payment_conflict", message, { statusCode: 409 });
}

async function findExistingIdempotentPayment(userId, key) {
  return Payment.findOne({ userId, idempotencyKey: key }).select(
    "+gatewayPageURL"
  );
}

function idempotentPaymentResult(payment, plan) {
  if (payment.plan !== plan) {
    throw paymentConflict(
      "This idempotency key was already used for a different plan."
    );
  }
  if (
    payment.initializationStatus === "succeeded" &&
    payment.gatewayPageURL &&
    payment.status === "pending"
  ) {
    return {
      GatewayPageURL: payment.gatewayPageURL,
      tran_id: payment.tran_id,
    };
  }
  // Allow retry after a failed initialization: reuse the same payment record.
  if (
    payment.initializationStatus === "failed" &&
    payment.status === "pending"
  ) {
    return null; // caller will re-run initialization on this record
  }
  throw paymentConflict(
    "A payment request with this idempotency key already exists."
  );
}

/* ===================================================== */
/* Initiate payment                                      */
/* ===================================================== */

export async function initiatePayment(user, plan = "pro", idempotencyKey) {
  const price = PLAN_PRICES[plan];
  if (!price) {
    throw new PaymentError("invalid_plan", "Invalid plan selected.", {
      statusCode: 400,
    });
  }
  if (
    typeof idempotencyKey !== "string" ||
    idempotencyKey.trim().length < 8 ||
    idempotencyKey.trim().length > 128
  ) {
    throw new PaymentError(
      "invalid_idempotency_key",
      "A valid Idempotency-Key header is required.",
      { statusCode: 400 }
    );
  }
  idempotencyKey = idempotencyKey.trim();

  let payment = await findExistingIdempotentPayment(
    user._id,
    idempotencyKey
  );

  if (payment) {
    const reusable = idempotentPaymentResult(payment, plan);
    if (reusable) return reusable;
    // reset for retry
    payment.initializationStatus = "initializing";
    payment.failureReason = null;
    payment.gatewayPageURL = undefined;
    payment.gatewaySessionKey = undefined;
    await payment.save();
  } else {
    const tran_id = `TXN_${crypto
      .randomUUID()
      .replaceAll("-", "")
      .slice(0, 26)}`;
    try {
      payment = await Payment.create({
        userId: user._id,
        tran_id,
        amountPaisa: price.amountPaisa,
        amount: price.amountPaisa / 100,
        currency: price.currency,
        plan,
        idempotencyKey,
        status: "pending",
        initializationStatus: "initializing",
      });
    } catch (error) {
      if (error?.code === 11000) {
        const duplicate = await findExistingIdempotentPayment(
          user._id,
          idempotencyKey
        );
        if (duplicate) {
          const reusable = idempotentPaymentResult(duplicate, plan);
          if (reusable) return reusable;
        }
      }
      throw error;
    }
  }

  const tran_id = payment.tran_id;

  const backendBase = process.env.BACKEND_URL || "http://localhost:5000";
  const customerName =
    typeof user.name === "string" && user.name.trim()
      ? user.name.trim()
      : "Customer";
  const customerEmail =
    typeof user.email === "string" && user.email.trim()
      ? user.email.trim()
      : "customer@example.com";

  const form = {
    total_amount: (price.amountPaisa / 100).toFixed(2),
    currency: price.currency,
    tran_id,
    success_url: `${backendBase}/api/payment/success`,
    fail_url: `${backendBase}/api/payment/fail`,
    cancel_url: `${backendBase}/api/payment/cancel`,
    ipn_url: `${backendBase}/api/payment/ipn`,
    shipping_method: "NO",
    num_of_item: "1",
    product_name: price.label,
    productcategory: "Digital",
    product_category: "Digital",
    product_profile: "non-physical-goods",
    cus_name: customerName,
    cus_email: customerEmail,
    cus_add1: "N/A",
    cus_city: "N/A",
    cus_postcode: "0000",
    cus_country: "Bangladesh",
    cus_phone: "0000000000",
    value_a: String(user._id),
    value_b: tran_id,
  };

  let response;
  try {
    response = await gatewayRequest("/gwprocess/v4/api.php", form, "POST");
  } catch (error) {
    const failureCode =
      error instanceof PaymentError ? error.code : "gateway_unavailable";
    await Payment.updateOne(
      { _id: payment._id, status: "pending" },
      {
        $set: {
          status: "pending",
          initializationStatus: "failed",
          failureReason: failureCode,
        },
      }
    );
    if (error instanceof PaymentError) throw error;
    throw new PaymentError(
      "gateway_unavailable",
      "SSLCommerz is temporarily unavailable.",
      { statusCode: 503, retryable: true }
    );
  }

  const expectedGatewayBase =
    process.env.SSLCOMMERZ_IS_LIVE === "true"
      ? "https://securepay.sslcommerz.com"
      : "https://sandbox.sslcommerz.com";
  const gatewayPageURL = paymentUrl(
    response.GatewayPageURL,
    expectedGatewayBase
  );
  if (!gatewayPageURL) {
    await Payment.updateOne(
      { _id: payment._id, status: "pending" },
      {
        $set: {
          status: "pending",
          initializationStatus: "failed",
          failureReason: "gateway_initialization_rejected",
        },
      }
    );
    throw new PaymentError(
      "gateway_initialization_rejected",
      "SSLCommerz did not create a payment session.",
      { statusCode: 502 }
    );
  }

  try {
    const updated = await Payment.findOneAndUpdate(
      { _id: payment._id, status: "pending" },
      {
        $set: {
          initializationStatus: "succeeded",
          gatewaySessionKey: response.sessionkey || null,
          gatewayPageURL,
          failureReason: null,
        },
      },
      { returnDocument: "after" }
    );
    if (!updated) {
      throw new Error("Payment record was not available to save the session.");
    }
  } catch {
    throw new PaymentError(
      "database_failure",
      "The payment session could not be saved.",
      { statusCode: 503, retryable: true }
    );
  }

  return { GatewayPageURL: gatewayPageURL, tran_id };
}

/* ===================================================== */
/* Gateway queries                                       */
/* ===================================================== */

async function validateWithSSLCommerz(val_id) {
  return gatewayRequest("/validator/api/validationserverAPI.php", {
    val_id,
    v: "1",
  });
}

async function queryTransactionById(tran_id) {
  return gatewayRequest("/validator/api/merchantTransIDvalidationAPI.php", {
    tran_id,
    v: "1",
  });
}

/* ===================================================== */
/* Payment claim / release                               */
/* ===================================================== */

function lockExpiredFilter(now) {
  return {
    $or: [
      { processingLeaseExpiresAt: { $lte: now } },
      { processingLeaseExpiresAt: null },
      { processingLeaseExpiresAt: { $exists: false } },
    ],
  };
}

async function claimPayment(tran_id, val_id = null) {
  const now = new Date();
  const owner = crypto.randomUUID();
  const set = {
    status: "processing",
    processingOwner: owner,
    processingStartedAt: now,
    processingLeaseExpiresAt: new Date(now.getTime() + PAYMENT_LEASE_MS),
  };
  if (val_id) set.val_id = val_id;

  const payment = await Payment.findOneAndUpdate(
    {
      tran_id,
      $or: [
        { status: { $in: ["pending", "review"] } },
        { status: "processing", ...lockExpiredFilter(now) },
      ],
    },
    { $set: set, $inc: { processingAttempts: 1 } },
    { returnDocument: "after" }
  );

  if (payment) return { payment, owner };

  const existing = await Payment.findOne({ tran_id });
  if (!existing) {
    throw new PaymentError("invalid_transaction", "Payment not found.", {
      statusCode: 404,
    });
  }
  if (existing.status === "valid") {
    return { payment: existing, alreadyProcessed: true };
  }
  if (existing.status === "processing") {
    throw new PaymentError(
      "payment_processing",
      "Payment processing is already in progress.",
      { statusCode: 409, retryable: true }
    );
  }
  if (existing.status === "review") {
    throw new PaymentError(
      "manual_review_required",
      "Payment requires manual review.",
      { statusCode: 409 }
    );
  }
  throw new PaymentError(
    "invalid_payment_state",
    "Payment is not in a processable state.",
    { statusCode: 409 }
  );
}

async function releasePaymentClaim(payment, owner, code) {
  const result = await Payment.updateOne(
    { _id: payment._id, status: "processing", processingOwner: owner },
    {
      $set: {
        status: "pending",
        failureReason: code,
        lastValidationAt: new Date(),
      },
      $unset: {
        processingOwner: "",
        processingStartedAt: "",
        processingLeaseExpiresAt: "",
      },
    }
  );

  if (result.matchedCount === 0) {
    const current = await Payment.findById(payment._id);
    if (current?.status === "valid") return current;
    throw new PaymentError(
      "payment_lock_lost",
      "Payment processing ownership was lost.",
      { statusCode: 409, retryable: true }
    );
  }
  return null;
}

async function movePaymentToReview(payment, owner, error) {
  const result = await Payment.updateOne(
    { _id: payment._id, status: "processing", processingOwner: owner },
    {
      $set: {
        status: "review",
        failureReason: error.code,
        gatewayStatus: "VALID",
        lastValidationAt: new Date(),
      },
      $unset: {
        processingOwner: "",
        processingStartedAt: "",
        processingLeaseExpiresAt: "",
      },
    }
  );
  if (result.matchedCount === 0) {
    const current = await Payment.findById(payment._id);
    if (current?.status === "valid") return current;
    throw new PaymentError(
      "payment_lock_lost",
      "Payment processing ownership was lost.",
      { statusCode: 409, retryable: true }
    );
  }
  return null;
}

async function finishVerifiedFailure(payment, owner, status, gatewayStatus) {
  const result = await Payment.updateOne(
    { _id: payment._id, status: "processing", processingOwner: owner },
    {
      $set: {
        status,
        gatewayStatus,
        failureReason: `gateway_${gatewayStatus.toLowerCase()}`,
        completedAt: new Date(),
        lastValidationAt: new Date(),
      },
      $unset: {
        processingOwner: "",
        processingStartedAt: "",
        processingLeaseExpiresAt: "",
      },
    }
  );
  if (result.matchedCount === 0) {
    const current = await Payment.findById(payment._id);
    if (current?.status === "valid") return current;
    throw new PaymentError(
      "payment_lock_lost",
      "Payment processing ownership was lost.",
      { statusCode: 409, retryable: true }
    );
  }
  return Payment.findById(payment._id);
}

/* ===================================================== */
/* Subscription helpers                                  */
/* ===================================================== */

function subscriptionIsActive(user, now) {
  const hasFutureExpiry =
    user.subscriptionExpiresAt instanceof Date &&
    user.subscriptionExpiresAt > now;
  if (user.plan !== "pro" || user.subscriptionStatus === "expired") {
    return false;
  }
  return hasFutureExpiry || !user.subscriptionExpiresAt;
}

async function fulfillPayment(paymentId, owner, validation) {
  assertMongoTransactionSupport();
  const session = await mongoose.startSession();
  let fulfilled;

  try {
    await session.withTransaction(
      async () => {
        const payment = await Payment.findOne({
          _id: paymentId,
          status: "processing",
          processingOwner: owner,
        }).session(session);
        if (!payment) {
          throw new PaymentError(
            "payment_lock_lost",
            "Payment processing ownership was lost.",
            { statusCode: 409, retryable: true }
          );
        }

        const user = await User.findById(payment.userId).session(session);
        if (!user) {
          throw new PaymentError(
            "payment_user_missing",
            "The payment owner no longer exists.",
            { statusCode: 409 }
          );
        }

        const now = new Date();
        const active = subscriptionIsActive(user, now);
        const subscriptionAnchor =
          active && user.subscriptionExpiresAt > now
            ? user.subscriptionExpiresAt
            : now;
        const subscriptionExpiresAt = addOneMonth(subscriptionAnchor);
        if (!active) user.subscriptionStartedAt = now;
        else if (!user.subscriptionStartedAt) user.subscriptionStartedAt = now;
        user.subscriptionExpiresAt = subscriptionExpiresAt;
        user.subscriptionStatus = "active";
        user.plan = "pro";
        await user.save({ session });

        const updated = await Payment.findOneAndUpdate(
          {
            _id: payment._id,
            status: "processing",
            processingOwner: owner,
          },
          {
            $set: {
              status: "valid",
              val_id: validation.val_id,
              gatewayStatus: validation.status,
              card_type: validation.card_type || null,
              bank_tran_id: validation.bank_tran_id || null,
              risk_level: [0, 1].includes(Number(validation.risk_level))
                ? Number(validation.risk_level)
                : null,
              completedAt: now,
              lastValidationAt: now,
              failureReason: null,
              subscriptionExpiresAt,
            },
            $unset: {
              processingOwner: "",
              processingStartedAt: "",
              processingLeaseExpiresAt: "",
            },
          },
          { returnDocument: "after", session }
        );
        if (!updated) {
          throw new PaymentError(
            "payment_lock_lost",
            "Payment processing ownership was lost.",
            { statusCode: 409, retryable: true }
          );
        }
        fulfilled = updated;
      },
      {
        readConcern: { level: "snapshot" },
        writeConcern: { w: "majority" },
        readPreference: "primary",
      }
    );
    return fulfilled;
  } finally {
    await session.endSession();
  }
}

async function applyValidation(payment, owner, requestedValId, validation) {
  let verified;
  try {
    verified = verifyValidationResponse(validation, payment, requestedValId);
  } catch (error) {
    if (isReviewRequired(error)) {
      await movePaymentToReview(payment, owner, error);
    } else {
      await releasePaymentClaim(payment, owner, error.code);
    }
    throw error;
  }

  try {
    return {
      payment: await fulfillPayment(payment._id, owner, verified),
      alreadyProcessed: false,
    };
  } catch (error) {
    if (error.code === "payment_user_missing") {
      await movePaymentToReview(payment, owner, error);
      throw error;
    }
    const current = await Payment.findById(payment._id);
    if (current?.status === "valid") {
      return { payment: current, alreadyProcessed: true };
    }
    await releasePaymentClaim(payment, owner, "database_failure");
    if (error instanceof PaymentError) throw error;

    // Log the real error so it's visible in logs
    console.error("[PAYMENT] applyValidation unexpected error:", {
      message: error?.message,
      code: error?.code,
      name: error?.name,
      stack: error?.stack,
    });

    throw new PaymentError(
      "database_failure",
      "Payment fulfillment could not be committed.",
      { statusCode: 503, retryable: true }
    );
  }
}

function isReviewRequired(error) {
  return [
    "amount_mismatch",
    "currency_mismatch",
    "payment_ownership_mismatch",
  ].includes(error?.code);
}

/* ===================================================== */
/* Public: validate & fulfil                             */
/* ===================================================== */

export async function validateAndFulfill({ val_id, tran_id }) {
  try {
    if (
      typeof val_id !== "string" ||
      !val_id.trim() ||
      val_id.trim().length > 50 ||
      typeof tran_id !== "string" ||
      !tran_id.trim() ||
      tran_id.trim().length > 30
    ) {
      throw new PaymentError(
        "invalid_transaction",
        "A transaction and validation ID are required.",
        { statusCode: 400 }
      );
    }

    val_id = val_id.trim();
    tran_id = tran_id.trim();
    const claim = await claimPayment(tran_id, val_id);
    if (claim.alreadyProcessed) {
      return { payment: claim.payment, alreadyProcessed: true };
    }

    let validation;
    try {
      validation = await validateWithSSLCommerz(val_id);
    } catch (error) {
      await releasePaymentClaim(claim.payment, claim.owner, error.code);
      throw error;
    }
    return applyValidation(claim.payment, claim.owner, val_id, validation);
  } catch (error) {
    console.error("[PAYMENT] validateAndFulfill FAILED:", {
      message: error?.message,
      code: error?.code,
      name: error?.name,
      stack: error?.stack,
    });
    throw error;
  }
}

/* ===================================================== */
/* Reconcile                                             */
/* ===================================================== */

async function reconcileClaimedPayment(payment, owner) {
  let response;
  try {
    response = await queryTransactionById(payment.tran_id);
  } catch (error) {
    await releasePaymentClaim(payment, owner, error.code);
    throw error;
  }

  if (response.APIConnect !== "DONE") {
    const error = new PaymentError(
      "gateway_unavailable",
      "SSLCommerz could not query the transaction.",
      { statusCode: 503, retryable: true }
    );
    await releasePaymentClaim(payment, owner, error.code);
    throw error;
  }

  const transactions = Array.isArray(response.element) ? response.element : [];
  const transaction = transactions.find(
    (item) => item?.tran_id === payment.tran_id
  );
  if (!transaction) {
    const error = new PaymentError(
      "transaction_not_found_at_gateway",
      "SSLCommerz has not returned this transaction yet.",
      { statusCode: 503, retryable: true }
    );
    await releasePaymentClaim(payment, owner, error.code);
    throw error;
  }

  const status = String(transaction.status || "").toUpperCase();
  if (["VALID", "VALIDATED"].includes(status)) {
    if (!transaction.val_id) {
      const error = new PaymentError(
        "gateway_invalid_response",
        "SSLCommerz omitted the transaction validation ID.",
        { statusCode: 503, retryable: true }
      );
      await releasePaymentClaim(payment, owner, error.code);
      throw error;
    }
    let validation;
    try {
      validation = await validateWithSSLCommerz(transaction.val_id);
    } catch (error) {
      await releasePaymentClaim(payment, owner, error.code);
      throw error;
    }
    if (validation.val_id !== transaction.val_id) {
      const error = new PaymentError(
        "validation_id_mismatch",
        "SSLCommerz returned inconsistent validation IDs.",
        { statusCode: 503, retryable: true }
      );
      await releasePaymentClaim(payment, owner, error.code);
      throw error;
    }
    return applyValidation(payment, owner, transaction.val_id, validation);
  }

  const terminalStatuses = {
    FAILED: "failed",
    CANCELLED: "cancelled",
    EXPIRED: "expired",
    UNATTEMPTED: "expired",
  };
  if (terminalStatuses[status]) {
    const failed = await finishVerifiedFailure(
      payment,
      owner,
      terminalStatuses[status],
      status
    );
    return { payment: failed, alreadyProcessed: false };
  }

  const error = new PaymentError(
    "gateway_pending",
    "SSLCommerz has not completed this transaction.",
    { statusCode: 503, retryable: true }
  );
  await releasePaymentClaim(payment, owner, error.code);
  throw error;
}

export async function reconcilePayment(tran_id) {
  const claim = await claimPayment(tran_id);
  if (claim.alreadyProcessed) {
    return { payment: claim.payment, alreadyProcessed: true };
  }
  return reconcileClaimedPayment(claim.payment, claim.owner);
}

/* ===================================================== */
/* Notifications                                         */
/* ===================================================== */

export async function persistPaymentNotification({
  tran_id,
  val_id,
  status,
}) {
  if (
    typeof tran_id !== "string" ||
    !tran_id.trim() ||
    tran_id.trim().length > 30 ||
    (val_id != null &&
      (typeof val_id !== "string" || val_id.trim().length > 50)) ||
    (status != null && typeof status !== "string")
  ) {
    throw new PaymentError(
      "invalid_notification",
      "The payment notification is incomplete.",
      { statusCode: 400 }
    );
  }

  const normalized = {
    tran_id: tran_id.trim(),
    notificationStatus: [
      "VALID",
      "FAILED",
      "CANCELLED",
      "EXPIRED",
      "UNATTEMPTED",
      "PENDING",
    ].includes(status?.trim().toUpperCase())
      ? status.trim().toUpperCase()
      : status
        ? "UNKNOWN"
        : null,
  };
  const paymentExists = await Payment.exists({ tran_id: normalized.tran_id });
  if (!paymentExists) {
    throw new PaymentError(
      "invalid_transaction",
      "Payment not found.",
      { statusCode: 404 }
    );
  }
  const eventKey = crypto
    .createHash("sha256")
    .update(normalized.tran_id)
    .digest("hex");

  try {
    await PaymentEvent.create({ ...normalized, eventKey });
    return { duplicate: false };
  } catch (error) {
    if (error?.code === 11000) return { duplicate: true };
    throw error;
  }
}

function eventRetryDelay(attempts) {
  return Math.min(60 * 1000 * 2 ** Math.max(0, attempts - 1), 60 * 60 * 1000);
}

export async function processPaymentEvents(limit = 50) {
  for (let count = 0; count < limit; count += 1) {
    const now = new Date();
    const owner = crypto.randomUUID();
    const event = await PaymentEvent.findOneAndUpdate(
      {
        $or: [
          {
            status: { $in: ["pending", "retry"] },
            availableAt: { $lte: now },
          },
          {
            status: "processing",
            $or: [
              { leaseExpiresAt: { $lte: now } },
              { leaseExpiresAt: null },
              { leaseExpiresAt: { $exists: false } },
            ],
          },
        ],
      },
      {
        $set: {
          status: "processing",
          leaseOwner: owner,
          leaseExpiresAt: new Date(now.getTime() + EVENT_LEASE_MS),
        },
        $inc: { attempts: 1 },
      },
      {
        returnDocument: "after",
        sort: { availableAt: 1, createdAt: 1 },
      }
    );
    if (!event) return;

    try {
      await reconcilePayment(event.tran_id);
      await PaymentEvent.updateOne(
        { _id: event._id, status: "processing", leaseOwner: owner },
        {
          $set: { status: "processed", processedAt: new Date() },
          $unset: { leaseOwner: "", leaseExpiresAt: "" },
        }
      );
    } catch (error) {
      const retryable =
        error?.retryable === true ||
        !(error instanceof PaymentError);
      console.warn(
        `[PAYMENT] Notification processing deferred for ${event.tran_id}:`,
        error?.code || "internal_error"
      );
      await PaymentEvent.updateOne(
        { _id: event._id, status: "processing", leaseOwner: owner },
        {
          $set: {
            status: retryable ? "retry" : "processed",
            availableAt: new Date(
              Date.now() + eventRetryDelay(event.attempts)
            ),
            processedAt: retryable ? null : new Date(),
            lastErrorCode: error?.code || "internal_error",
          },
          $unset: { leaseOwner: "", leaseExpiresAt: "" },
        }
      );
    }
  }
}

/* ===================================================== */
/* Reconciliation cron                                   */
/* ===================================================== */

export async function reconcilePendingPayments(limit = MAX_RECONCILE_BATCH) {
  const now = new Date();
  const cutoff = new Date(now.getTime() - RECONCILE_AFTER_MS);
  const payments = await Payment.find({
    $or: [
      {
        status: { $in: ["pending", "review"] },
        $or: [
          { lastValidationAt: { $lte: cutoff } },
          { lastValidationAt: null, updatedAt: { $lte: cutoff } },
        ],
      },
      {
        status: "processing",
        ...lockExpiredFilter(now),
      },
    ],
  })
    .select("tran_id")
    .sort({ updatedAt: 1 })
    .limit(limit)
    .lean();

  for (const payment of payments) {
    try {
      await reconcilePayment(payment.tran_id);
    } catch (error) {
      console.warn(
        `[PAYMENT] Reconciliation deferred for ${payment.tran_id}:`,
        error?.code || "internal_error"
      );
    }
  }
}

/* ===================================================== */
/* Subscription expiry                                   */
/* ===================================================== */

export async function expireSubscriptions() {
  const now = new Date();
  return User.updateMany(
    {
      subscriptionStatus: "active",
      subscriptionExpiresAt: { $type: "date", $lte: now },
    },
    {
      $set: {
        plan: "free",
        subscriptionStatus: "expired",
      },
    }
  );
}

/* ===================================================== */
/* Migration                                             */
/* ===================================================== */

export async function migrateLegacySubscriptions() {
  const latestPayments = await Payment.aggregate([
    { $match: { status: "valid", userId: { $exists: true } } },
    {
      $project: {
        userId: 1,
        paidAt: { $ifNull: ["$completedAt", "$createdAt"] },
      },
    },
    {
      $group: {
        _id: "$userId",
        firstPaidAt: { $min: "$paidAt" },
        lastPaidAt: { $max: "$paidAt" },
      },
    },
  ]);
  const now = new Date();

  for (const payment of latestPayments) {
    if (!payment.firstPaidAt || !payment.lastPaidAt) continue;
    const subscriptionStartedAt = new Date(payment.firstPaidAt);
    const subscriptionExpiresAt = addOneMonth(new Date(payment.lastPaidAt));
    const active = subscriptionExpiresAt > now;
    await User.updateOne(
      {
        _id: payment._id,
        plan: "pro",
        subscriptionExpiresAt: null,
      },
      {
        $set: {
          plan: active ? "pro" : "free",
          subscriptionStatus: active ? "active" : "expired",
          subscriptionStartedAt,
          subscriptionExpiresAt,
        },
      }
    );
  }

  const legacy = await User.updateMany(
    {
      plan: "pro",
      subscriptionExpiresAt: null,
      $or: [
        { subscriptionStatus: "free" },
        { subscriptionStatus: { $exists: false } },
      ],
    },
    { $set: { subscriptionStatus: "active" } }
  );
  if (legacy.modifiedCount > 0) {
    console.warn(
      `[PAYMENT] Preserved ${legacy.modifiedCount} legacy Pro subscriptions without expiry dates.`
    );
  }
}