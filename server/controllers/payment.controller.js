import User from "../models/user.model.js";
import Payment from "../models/Payment.js";
import {
  initiatePayment,
  persistPaymentNotification,
  validateAndFulfill,
} from "../services/payment.service.js";

const frontendBase = () =>
  process.env.FRONTEND_URL || "http://localhost:5173";

function paymentRedirect(path, tranId) {
  const url = new URL(path, frontendBase());
  if (tranId) url.searchParams.set("tran_id", tranId);
  return url.toString();
}

export async function initiatePaymentController(req, res, next) {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found." });
    }

    const result = await initiatePayment(
      user,
      req.body?.plan || "pro",
      req.get("Idempotency-Key")
    );
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function paymentSuccessController(req, res) {
  const { val_id, tran_id } = req.body || {};
  if (!val_id || !tran_id) {
    return res.redirect(paymentRedirect("/payment/pending", tran_id));
  }

  try {
    await persistPaymentNotification({ val_id, tran_id, status: "VALID" });
    const { payment } = await validateAndFulfill({ val_id, tran_id });
    return res.redirect(
      paymentRedirect("/payment/success", payment.tran_id)
    );
  } catch (error) {
    console.error(
      "[PAYMENT] Success callback deferred:",
      error?.code || "internal_error"
    );
    return res.redirect(
      paymentRedirect(
        error?.retryable ? "/payment/pending" : "/payment/fail",
        tran_id
      )
    );
  }
}

export async function paymentFailController(req, res) {
  const body = req.body || {};
  try {
    await persistPaymentNotification({
      tran_id: body.tran_id,
      val_id: body.val_id,
      status: body.status || "FAILED",
    });
  } catch (error) {
    console.error(
      "[PAYMENT] Fail callback could not be persisted:",
      error?.code || "internal_error"
    );
    return res.status(503).send("Payment notification could not be recorded.");
  }
  return res.redirect(paymentRedirect("/payment/fail", body.tran_id));
}

export async function paymentCancelController(req, res) {
  const body = req.body || {};
  try {
    await persistPaymentNotification({
      tran_id: body.tran_id,
      val_id: body.val_id,
      status: body.status || "CANCELLED",
    });
  } catch (error) {
    console.error(
      "[PAYMENT] Cancel callback could not be persisted:",
      error?.code || "internal_error"
    );
    return res.status(503).send("Payment notification could not be recorded.");
  }
  return res.redirect(paymentRedirect("/payment/cancel", body.tran_id));
}

export async function paymentIpnController(req, res) {
  const body = req.body || {};
  try {
    await persistPaymentNotification({
      tran_id: body.tran_id,
      val_id: body.val_id,
      status: body.status,
    });
    return res.status(200).send("IPN recorded");
  } catch (error) {
    console.error(
      "[PAYMENT] IPN persistence failed:",
      error?.code || "internal_error"
    );
    return res.status(error?.statusCode || 503).send("IPN not recorded");
  }
}

export async function getPaymentHistoryController(req, res, next) {
  try {
    if (!req.userId) {
      return res
        .status(401)
        .json({ success: false, message: "Authentication required." });
    }

    const payments = await Payment.find({ userId: req.userId })
      .select(
        "_id tran_id amount currency plan status initializationStatus failureReason subscriptionExpiresAt createdAt completedAt"
      )
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return res.status(200).json({ success: true, data: payments });
  } catch (error) {
    next(error);
  }
}