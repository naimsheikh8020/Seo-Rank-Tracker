import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";
import Payment from "../../models/Payment.js";
import PaymentEvent from "../../models/PaymentEvent.js";
import User from "../../models/user.model.js";
import authMiddleware from "../../middleware/auth.middleware.js";
import paymentRoutes from "../../routes/payment.routes.js";
import { paymentIpnController } from "../../controllers/payment.controller.js";
import {
  addOneMonth,
  initiatePayment,
  initializePaymentInfrastructure,
  migrateLegacySubscriptions,
  moneyToPaisa,
  persistPaymentNotification,
  reconcilePayment,
  validateAndFulfill,
  verifyValidationResponse,
} from "../../services/payment.service.js";

const transactionId = "TXN_01234567890123456789012345";
const validationId = "validation-id";

function installMock(target, key, value, restores) {
  const descriptor = Object.getOwnPropertyDescriptor(target, key);
  target[key] = value;
  restores.push(() => {
    if (descriptor) Object.defineProperty(target, key, descriptor);
    else delete target[key];
  });
}

function withGatewayEnvironment(restores) {
  for (const [key, value] of Object.entries({
    SSLCOMMERZ_STORE_ID: "test-store",
    SSLCOMMERZ_STORE_PASSWD: "test-password",
    SSLCOMMERZ_IS_LIVE: "false",
    BACKEND_URL: "https://api.example.test",
  })) {
    const previous = process.env[key];
    process.env[key] = value;
    restores.push(() => {
      if (previous === undefined) delete process.env[key];
      else process.env[key] = previous;
    });
  }
}

function gatewayResponse(data) {
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

function validResponse(overrides = {}) {
  return {
    status: "VALID",
    val_id: validationId,
    tran_id: transactionId,
    amount: "999.00",
    currency: "BDT",
    currency_type: "BDT",
    value_a: "user-1",
    value_b: transactionId,
    ...overrides,
  };
}

function paymentRecord(overrides = {}) {
  return {
    _id: "payment-1",
    userId: "user-1",
    tran_id: transactionId,
    amount: 999,
    amountPaisa: 99900,
    currency: "BDT",
    plan: "pro",
    status: "pending",
    ...overrides,
  };
}

function mockFulfillment(restores, options = {}) {
  const payment = paymentRecord();
  const user = {
    _id: "user-1",
    plan: options.plan || "free",
    subscriptionStatus: options.subscriptionStatus || "free",
    subscriptionStartedAt: options.subscriptionStartedAt || null,
    subscriptionExpiresAt: options.subscriptionExpiresAt || null,
    async save() {},
  };
  let owner;

  installMock(
    mongoose.connection,
    "getClient",
    () => ({
      topology: {
        description: {
          type: "ReplicaSetWithPrimary",
          servers: new Map([
            ["primary", { type: "RSPrimary", maxWireVersion: 25 }],
          ]),
        },
      },
    }),
    restores
  );
  installMock(
    mongoose,
    "startSession",
    async () => ({
      async withTransaction(callback) {
        await callback();
      },
      async endSession() {},
    }),
    restores
  );
  installMock(
    Payment,
    "findOneAndUpdate",
    async (filter, update) => {
      if (update.$inc?.processingAttempts) {
        owner = update.$set.processingOwner;
        return { ...payment, status: "processing", processingOwner: owner };
      }
      return {
        ...payment,
        ...update.$set,
        status: update.$set.status,
        subscriptionExpiresAt: update.$set.subscriptionExpiresAt,
      };
    },
    restores
  );
  installMock(
    Payment,
    "findOne",
    (filter) => ({
      session: async () => ({
        ...payment,
        status: "processing",
        processingOwner: filter.processingOwner || owner,
      }),
    }),
    restores
  );
  installMock(
    User,
    "findById",
    () => ({ session: async () => user }),
    restores
  );
  installMock(
    globalThis,
    "fetch",
    async () => gatewayResponse(validResponse()),
    restores
  );

  return { payment, user, getOwner: () => owner };
}

function restoreAll(restores) {
  for (const restore of restores.reverse()) restore();
}

test("commits payment and new monthly subscription in one Mongo transaction", async () => {
  const restores = [];
  withGatewayEnvironment(restores);
  const { user } = mockFulfillment(restores);
  try {
    const result = await validateAndFulfill({
      val_id: validationId,
      tran_id: transactionId,
    });

    assert.equal(result.payment.status, "valid");
    assert.equal(user.plan, "pro");
    assert.equal(user.subscriptionStatus, "active");
    assert.ok(user.subscriptionExpiresAt instanceof Date);
    assert.equal(result.payment.subscriptionExpiresAt, user.subscriptionExpiresAt);
  } finally {
    restoreAll(restores);
  }
});

test("extends a future Pro subscription instead of resetting its remaining time", async () => {
  const restores = [];
  withGatewayEnvironment(restores);
  const existingStart = new Date("2026-01-15T00:00:00.000Z");
  const currentExpiry = new Date("2027-01-31T12:30:00.000Z");
  const { user } = mockFulfillment(restores, {
    plan: "pro",
    subscriptionStatus: "active",
    subscriptionStartedAt: existingStart,
    subscriptionExpiresAt: currentExpiry,
  });
  try {
    await validateAndFulfill({
      val_id: validationId,
      tran_id: transactionId,
    });
    assert.equal(user.subscriptionStartedAt, existingStart);
    assert.equal(
      user.subscriptionExpiresAt.toISOString(),
      "2027-02-28T12:30:00.000Z"
    );
  } finally {
    restoreAll(restores);
  }
});

test("duplicate success callback returns the existing valid payment without gateway access", async () => {
  const restores = [];
  installMock(
    Payment,
    "findOneAndUpdate",
    async () => null,
    restores
  );
  installMock(
    Payment,
    "findOne",
    async () => paymentRecord({ status: "valid" }),
    restores
  );
  installMock(
    globalThis,
    "fetch",
    async () => {
      assert.fail("A valid payment must not be revalidated.");
    },
    restores
  );
  try {
    const result = await validateAndFulfill({
      val_id: validationId,
      tran_id: transactionId,
    });
    assert.equal(result.alreadyProcessed, true);
    assert.equal(result.payment.status, "valid");
  } finally {
    restoreAll(restores);
  }
});

test("concurrent success and IPN work cannot acquire the same processing lock", async () => {
  const restores = [];
  withGatewayEnvironment(restores);
  mockFulfillment(restores);
  let locked = false;
  let releaseGateway;
  const gatewayStarted = new Promise((resolve) => {
    releaseGateway = resolve;
  });
  let resolveResponse;
  const delayedResponse = new Promise((resolve) => {
    resolveResponse = resolve;
  });

  installMock(
    Payment,
    "findOneAndUpdate",
    async (filter, update) => {
      if (!update.$inc?.processingAttempts) {
        return paymentRecord({ status: "valid" });
      }
      if (locked) return null;
      locked = true;
      const owner = update.$set.processingOwner;
      return paymentRecord({ status: "processing", processingOwner: owner });
    },
    restores
  );
  installMock(
    Payment,
    "findOne",
    (filter) =>
      filter._id
        ? {
            session: async () =>
              paymentRecord({
                status: "processing",
                processingOwner: filter.processingOwner,
              }),
          }
        : Promise.resolve(paymentRecord({ status: "processing" })),
    restores
  );
  installMock(
    globalThis,
    "fetch",
    async () => {
      releaseGateway();
      return delayedResponse;
    },
    restores
  );

  try {
    const first = validateAndFulfill({
      val_id: validationId,
      tran_id: transactionId,
    });
    await gatewayStarted;
    await assert.rejects(
      validateAndFulfill({ val_id: validationId, tran_id: transactionId }),
      (error) => error.code === "payment_processing" && error.retryable
    );
    resolveResponse(gatewayResponse(validResponse()));
    const result = await first;
    assert.equal(result.payment.status, "valid");
  } finally {
    restoreAll(restores);
  }
});

test("claims abandoned processing payments after their lease expires", async () => {
  const restores = [];
  withGatewayEnvironment(restores);
  mockFulfillment(restores);
  let observedClaim;
  installMock(
    Payment,
    "findOneAndUpdate",
    async (filter, update) => {
      if (!update.$inc?.processingAttempts) {
        return paymentRecord({ status: "valid" });
      }
      observedClaim = filter;
      return paymentRecord({
        status: "processing",
        processingOwner: update.$set.processingOwner,
      });
    },
    restores
  );
  try {
    await validateAndFulfill({
      val_id: validationId,
      tran_id: transactionId,
    });
    const staleLockClause = observedClaim.$or.find(
      (condition) => condition.status === "processing"
    );
    assert.ok(staleLockClause);
    assert.ok(staleLockClause.$or.some((condition) =>
      Object.hasOwn(condition, "processingLeaseExpiresAt")
    ));
  } finally {
    restoreAll(restores);
  }
});

test("gateway timeout releases the payment for retry instead of failing it", async () => {
  const restores = [];
  withGatewayEnvironment(restores);
  mockFulfillment(restores);
  let update;
  installMock(
    Payment,
    "updateOne",
    async (_filter, changes) => {
      update = changes;
      return { matchedCount: 1 };
    },
    restores
  );
  installMock(
    globalThis,
    "fetch",
    async () => {
      const error = new Error("timeout");
      error.name = "AbortError";
      throw error;
    },
    restores
  );
  try {
    await assert.rejects(
      validateAndFulfill({ val_id: validationId, tran_id: transactionId }),
      (error) => error.code === "gateway_timeout" && error.retryable
    );
    assert.equal(update.$set.status, "pending");
    assert.equal(update.$set.failureReason, "gateway_timeout");
  } finally {
    restoreAll(restores);
  }
});

test("invalid validation ID leaves the payment pending", async () => {
  const restores = [];
  withGatewayEnvironment(restores);
  mockFulfillment(restores);
  let update;
  installMock(
    Payment,
    "updateOne",
    async (_filter, changes) => {
      update = changes;
      return { matchedCount: 1 };
    },
    restores
  );
  installMock(
    globalThis,
    "fetch",
    async () => gatewayResponse({ status: "INVALID_TRANSACTION" }),
    restores
  );
  try {
    await assert.rejects(
      validateAndFulfill({ val_id: validationId, tran_id: transactionId }),
      (error) => error.code === "invalid_val_id"
    );
    assert.equal(update.$set.status, "pending");
    assert.equal(update.$set.failureReason, "invalid_val_id");
  } finally {
    restoreAll(restores);
  }
});

test("gateway transaction ID mismatch cannot fulfill or permanently fail an order", async () => {
  const restores = [];
  withGatewayEnvironment(restores);
  mockFulfillment(restores);
  let update;
  installMock(
    Payment,
    "updateOne",
    async (_filter, changes) => {
      update = changes;
      return { matchedCount: 1 };
    },
    restores
  );
  installMock(
    globalThis,
    "fetch",
    async () =>
      gatewayResponse(validResponse({ tran_id: "another-transaction" })),
    restores
  );
  try {
    await assert.rejects(
      validateAndFulfill({ val_id: validationId, tran_id: transactionId }),
      (error) => error.code === "transaction_id_mismatch"
    );
    assert.equal(update.$set.status, "pending");
  } finally {
    restoreAll(restores);
  }
});

test("amount mismatch is quarantined for review", async () => {
  const restores = [];
  withGatewayEnvironment(restores);
  mockFulfillment(restores);
  let update;
  installMock(
    Payment,
    "updateOne",
    async (_filter, changes) => {
      update = changes;
      return { matchedCount: 1 };
    },
    restores
  );
  installMock(
    globalThis,
    "fetch",
    async () => gatewayResponse(validResponse({ amount: "998.99" })),
    restores
  );
  try {
    await assert.rejects(
      validateAndFulfill({ val_id: validationId, tran_id: transactionId }),
      (error) => error.code === "amount_mismatch"
    );
    assert.equal(update.$set.status, "review");
  } finally {
    restoreAll(restores);
  }
});

test("currency mismatch is quarantined for review", async () => {
  const restores = [];
  withGatewayEnvironment(restores);
  mockFulfillment(restores);
  let update;
  installMock(
    Payment,
    "updateOne",
    async (_filter, changes) => {
      update = changes;
      return { matchedCount: 1 };
    },
    restores
  );
  installMock(
    globalThis,
    "fetch",
    async () =>
      gatewayResponse(validResponse({ currency: "USD", currency_type: "USD" })),
    restores
  );
  try {
    await assert.rejects(
      validateAndFulfill({ val_id: validationId, tran_id: transactionId }),
      (error) => error.code === "currency_mismatch"
    );
    assert.equal(update.$set.status, "review");
  } finally {
    restoreAll(restores);
  }
});

test("verified FAILED gateway reconciliation marks only that payment failed", async () => {
  const restores = [];
  withGatewayEnvironment(restores);
  let update;
  installMock(
    Payment,
    "findOneAndUpdate",
    async (_filter, changes) =>
      paymentRecord({
        status: "processing",
        processingOwner: changes.$set.processingOwner,
      }),
    restores
  );
  installMock(
    Payment,
    "updateOne",
    async (_filter, changes) => {
      update = changes;
      return { matchedCount: 1 };
    },
    restores
  );
  installMock(
    Payment,
    "findById",
    async () => paymentRecord({ status: "failed" }),
    restores
  );
  installMock(
    globalThis,
    "fetch",
    async () =>
      gatewayResponse({
        APIConnect: "DONE",
        element: [{ tran_id: transactionId, status: "FAILED" }],
      }),
    restores
  );
  try {
    const result = await reconcilePayment(transactionId);
    assert.equal(update.$set.status, "failed");
    assert.equal(result.payment.status, "failed");
  } finally {
    restoreAll(restores);
  }
});

test("verified CANCELLED gateway reconciliation marks payment cancelled", async () => {
  const restores = [];
  withGatewayEnvironment(restores);
  let update;
  installMock(
    Payment,
    "findOneAndUpdate",
    async (_filter, changes) =>
      paymentRecord({
        status: "processing",
        processingOwner: changes.$set.processingOwner,
      }),
    restores
  );
  installMock(
    Payment,
    "updateOne",
    async (_filter, changes) => {
      update = changes;
      return { matchedCount: 1 };
    },
    restores
  );
  installMock(
    Payment,
    "findById",
    async () => paymentRecord({ status: "cancelled" }),
    restores
  );
  installMock(
    globalThis,
    "fetch",
    async () =>
      gatewayResponse({
        APIConnect: "DONE",
        element: [{ tran_id: transactionId, status: "CANCELLED" }],
      }),
    restores
  );
  try {
    await reconcilePayment(transactionId);
    assert.equal(update.$set.status, "cancelled");
  } finally {
    restoreAll(restores);
  }
});

test("PENDING gateway reconciliation is recoverable, not a payment failure", async () => {
  const restores = [];
  withGatewayEnvironment(restores);
  let update;
  installMock(
    Payment,
    "findOneAndUpdate",
    async (_filter, changes) =>
      paymentRecord({
        status: "processing",
        processingOwner: changes.$set.processingOwner,
      }),
    restores
  );
  installMock(
    Payment,
    "updateOne",
    async (_filter, changes) => {
      update = changes;
      return { matchedCount: 1 };
    },
    restores
  );
  installMock(
    globalThis,
    "fetch",
    async () =>
      gatewayResponse({
        APIConnect: "DONE",
        element: [{ tran_id: transactionId, status: "PENDING" }],
      }),
    restores
  );
  try {
    await assert.rejects(
      reconcilePayment(transactionId),
      (error) => error.code === "gateway_pending" && error.retryable
    );
    assert.equal(update.$set.status, "pending");
  } finally {
    restoreAll(restores);
  }
});

test("reconciliation can recover a previously reviewed payment after fresh full validation", async () => {
  const restores = [];
  withGatewayEnvironment(restores);
  mockFulfillment(restores);
  let fetchCount = 0;
  let claimFilter;
  installMock(
    Payment,
    "findOneAndUpdate",
    async (filter, update) => {
      if (update.$inc?.processingAttempts) {
        claimFilter = filter;
        return paymentRecord({
          status: "processing",
          processingOwner: update.$set.processingOwner,
        });
      }
      return paymentRecord({ status: "valid" });
    },
    restores
  );
  installMock(
    globalThis,
    "fetch",
    async () => {
      fetchCount += 1;
      return fetchCount === 1
        ? gatewayResponse({
            APIConnect: "DONE",
            element: [
              {
                tran_id: transactionId,
                status: "VALID",
                val_id: validationId,
              },
            ],
          })
        : gatewayResponse(validResponse());
    },
    restores
  );
  try {
    const result = await reconcilePayment(transactionId);
    assert.ok(
      claimFilter.$or.some((condition) =>
        condition.status?.$in?.includes("review")
      )
    );
    assert.equal(fetchCount, 2);
    assert.equal(result.payment.status, "valid");
  } finally {
    restoreAll(restores);
  }
});

test("initialization failure persists a pending record before contacting SSLCommerz", async () => {
  const restores = [];
  withGatewayEnvironment(restores);
  let created;
  let finalUpdate;
  installMock(
    Payment,
    "findOne",
    () => ({ select: async () => null }),
    restores
  );
  installMock(
    Payment,
    "create",
    async (data) => {
      created = { _id: "payment-1", ...data };
      return created;
    },
    restores
  );
  installMock(
    Payment,
    "updateOne",
    async (_filter, update) => {
      finalUpdate = update;
      return { matchedCount: 1 };
    },
    restores
  );
  installMock(
    globalThis,
    "fetch",
    async () => {
      assert.ok(created, "payment must exist before session initialization");
      return gatewayResponse({ failedreason: "rejected" });
    },
    restores
  );
  try {
    await assert.rejects(
      initiatePayment(
        { _id: "user-1", name: "Test", email: "test@example.com" },
        "pro",
        "intent-12345"
      ),
      (error) => error.code === "gateway_initialization_rejected"
    );
    assert.equal(created.amountPaisa, 99900);
    assert.equal(finalUpdate.$set.status, "pending");
    assert.equal(finalUpdate.$set.initializationStatus, "failed");
  } finally {
    restoreAll(restores);
  }
});

test("successful initialization saves the gateway URL and session key", async () => {
  const restores = [];
  withGatewayEnvironment(restores);
  let created;
  let saved;
  installMock(
    Payment,
    "findOne",
    () => ({ select: async () => null }),
    restores
  );
  installMock(
    Payment,
    "create",
    async (data) => {
      created = { _id: "payment-1", ...data };
      return created;
    },
    restores
  );
  installMock(
    Payment,
    "findOneAndUpdate",
    async (_filter, update) => {
      saved = update.$set;
      return { ...created, ...saved };
    },
    restores
  );
  installMock(
    globalThis,
    "fetch",
    async () =>
      gatewayResponse({
        GatewayPageURL:
          "https://sandbox.sslcommerz.com/gwprocess/v4/gw.php?session=x",
        sessionkey: "gateway-session",
      }),
    restores
  );
  try {
    const result = await initiatePayment(
      { _id: "user-1", name: "Test", email: "test@example.com" },
      "pro",
      "intent-12345"
    );
    assert.equal(result.GatewayPageURL, saved.gatewayPageURL);
    assert.equal(saved.gatewaySessionKey, "gateway-session");
    assert.equal(saved.initializationStatus, "succeeded");
  } finally {
    restoreAll(restores);
  }
});

test("same idempotency key reuses the saved gateway session", async () => {
  const restores = [];
  let gatewayCalled = false;
  installMock(
    Payment,
    "findOne",
    () => ({
      select: async () =>
        paymentRecord({
          initializationStatus: "succeeded",
          gatewayPageURL:
            "https://sandbox.sslcommerz.com/gwprocess/v4/gw.php?session=x",
        }),
    }),
    restores
  );
  installMock(
    globalThis,
    "fetch",
    async () => {
      gatewayCalled = true;
      return gatewayResponse({});
    },
    restores
  );
  try {
    const result = await initiatePayment(
      { _id: "user-1" },
      "pro",
      "intent-12345"
    );
    assert.equal(result.tran_id, transactionId);
    assert.equal(gatewayCalled, false);
  } finally {
    restoreAll(restores);
  }
});

test("duplicate IPN records are deduplicated durably", async () => {
  const restores = [];
  const stored = new Set();
  installMock(Payment, "exists", async () => ({ _id: "payment-1" }), restores);
  installMock(
    PaymentEvent,
    "create",
    async (event) => {
      if (stored.has(event.eventKey)) {
        const error = new Error("duplicate key");
        error.code = 11000;
        throw error;
      }
      stored.add(event.eventKey);
      return event;
    },
    restores
  );
  try {
    const first = await persistPaymentNotification({
      tran_id: transactionId,
      val_id: validationId,
      status: "VALID",
    });
    const second = await persistPaymentNotification({
      tran_id: transactionId,
      val_id: validationId,
      status: "FAILED",
    });
    assert.equal(first.duplicate, false);
    assert.equal(second.duplicate, true);
    assert.equal(stored.size, 1);
  } finally {
    restoreAll(restores);
  }
});

test("IPN acknowledgement waits until the event is persisted", async () => {
  const restores = [];
  installMock(Payment, "exists", async () => ({ _id: "payment-1" }), restores);
  let persistEvent;
  const persisted = new Promise((resolve) => {
    persistEvent = resolve;
  });
  installMock(PaymentEvent, "create", () => persisted, restores);
  let acknowledged = false;
  let responseStatus;
  let responseBody;
  const response = {
    status(code) {
      responseStatus = code;
      return this;
    },
    send(body) {
      acknowledged = true;
      responseBody = body;
      return this;
    },
  };
  try {
    const handler = paymentIpnController(
      { body: { tran_id: transactionId, val_id: validationId, status: "VALID" } },
      response
    );
    await Promise.resolve();
    assert.equal(acknowledged, false);
    persistEvent({});
    await handler;
    assert.equal(acknowledged, true);
    assert.equal(responseStatus, 200);
    assert.equal(responseBody, "IPN recorded");
  } finally {
    restoreAll(restores);
  }
});

test("unauthenticated requests are rejected by the payment auth middleware", () => {
  let statusCode;
  let payload;
  let nextCalled = false;
  const response = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(value) {
      payload = value;
      return this;
    },
  };

  authMiddleware({ cookies: {} }, response, () => {
    nextCalled = true;
  });

  assert.equal(statusCode, 401);
  assert.equal(payload.success, false);
  assert.equal(nextCalled, false);
});

test("initiation requires CSRF and authentication while gateway callbacks stay public", () => {
  const routeHandlers = new Map(
    paymentRoutes.stack.map((layer) => [
      layer.route?.path,
      layer.route?.stack?.map((item) => item.name),
    ])
  );
  assert.deepEqual(routeHandlers.get("/initiate"), [
    "verifyOrigin",
    "doubleCsrfProtection",
    "authMiddleware",
    "initiatePaymentController",
  ]);
  for (const [path, controller] of [
    ["/success", "paymentSuccessController"],
    ["/fail", "paymentFailController"],
    ["/cancel", "paymentCancelController"],
    ["/ipn", "paymentIpnController"],
  ]) {
    assert.deepEqual(routeHandlers.get(path), [controller]);
  }
});

test("database failure during fulfillment releases the lock for recovery", async () => {
  const restores = [];
  withGatewayEnvironment(restores);
  const { user } = mockFulfillment(restores);
  let update;
  installMock(
    mongoose,
    "startSession",
    async () => ({
      async withTransaction() {
        throw new Error("database unavailable");
      },
      async endSession() {},
    }),
    restores
  );
  installMock(
    Payment,
    "findById",
    async () => paymentRecord({ status: "processing" }),
    restores
  );
  installMock(
    Payment,
    "updateOne",
    async (_filter, changes) => {
      update = changes;
      return { matchedCount: 1 };
    },
    restores
  );
  try {
    await assert.rejects(
      validateAndFulfill({ val_id: validationId, tran_id: transactionId }),
      (error) => error.code === "database_failure" && error.retryable
    );
    assert.equal(update.$set.status, "pending");
    assert.equal(update.$set.failureReason, "database_failure");
    assert.equal(user.plan, "free");
  } finally {
    restoreAll(restores);
  }
});

test("monthly expiry clamps at the last day of the target month", () => {
  assert.equal(
    addOneMonth(new Date("2027-01-31T12:30:00.000Z")).toISOString(),
    "2027-02-28T12:30:00.000Z"
  );
  assert.equal(
    addOneMonth(new Date("2027-12-31T00:00:00.000Z")).toISOString(),
    "2028-01-31T00:00:00.000Z"
  );
});

test("currency values compare as exact integer paisa", () => {
  assert.equal(moneyToPaisa("999.00"), 99900);
  assert.equal(moneyToPaisa(999), 99900);
  assert.equal(moneyToPaisa("999.001"), null);
});

test("validation rejects gateway data that is missing or belongs to another user", () => {
  const payment = paymentRecord();
  assert.throws(
    () =>
      verifyValidationResponse(
        validResponse({ value_a: "different-user" }),
        payment,
        validationId
      ),
    (error) => error.code === "payment_ownership_mismatch"
  );
  assert.throws(
    () =>
      verifyValidationResponse(
        validResponse({ val_id: "different-validation" }),
        payment,
        validationId
      ),
    (error) => error.code === "validation_id_mismatch"
  );
});

test("payment schema defines unique transaction and user idempotency indexes", () => {
  const indexes = Payment.schema.indexes();
  assert.ok(
    indexes.some(([fields, options]) => fields.tran_id === 1 && options.unique)
  );
  assert.ok(
    indexes.some(
      ([fields, options]) =>
        fields.userId === 1 &&
        fields.idempotencyKey === 1 &&
        options.unique
    )
  );
});

test("startup rejects MongoDB standalone deployments before enabling payments", async () => {
  const restores = [];
  installMock(
    mongoose.connection,
    "getClient",
    () => ({
      topology: {
        description: {
          type: "Single",
          servers: new Map([
            ["standalone", { type: "Standalone", maxWireVersion: 25 }],
          ]),
        },
      },
    }),
    restores
  );
  try {
    await assert.rejects(
      initializePaymentInfrastructure(),
      /requires MongoDB 4\.0\+ replica-set transactions/
    );
  } finally {
    restoreAll(restores);
  }
});

test("legacy subscriptions use their latest paid date without resetting history", async () => {
  const restores = [];
  let updates = [];
  installMock(
    Payment,
    "aggregate",
    async () => [
      {
        _id: "user-1",
        firstPaidAt: new Date("2099-01-15T00:00:00.000Z"),
        lastPaidAt: new Date("2099-02-28T12:00:00.000Z"),
      },
    ],
    restores
  );
  installMock(
    User,
    "updateOne",
    async (filter, update) => {
      updates.push({ filter, update });
      return { matchedCount: 1 };
    },
    restores
  );
  installMock(
    User,
    "updateMany",
    async (_filter, update) => {
      updates.push({ update });
      return { modifiedCount: 0 };
    },
    restores
  );
  try {
    await migrateLegacySubscriptions();
    assert.equal(
      updates[0].update.$set.subscriptionStartedAt.toISOString(),
      "2099-01-15T00:00:00.000Z"
    );
    assert.equal(
      updates[0].update.$set.subscriptionExpiresAt.toISOString(),
      "2099-03-28T12:00:00.000Z"
    );
    assert.equal(updates[0].update.$set.plan, "pro");
  } finally {
    restoreAll(restores);
  }
});
