import cron from "node-cron";
import {
  expireSubscriptions,
  processPaymentEvents,
  reconcilePendingPayments,
} from "../services/payment.service.js";

async function runPaymentEventJobs() {
  try {
    await processPaymentEvents();
  } catch (error) {
    console.error(
      "[PAYMENT CRON] Event processing failed:",
      error?.code || error?.message || "internal_error"
    );
  }
}

async function runPaymentReconciliation() {
  try {
    await reconcilePendingPayments();
  } catch (error) {
    console.error(
      "[PAYMENT CRON] Reconciliation failed:",
      error?.code || error?.message || "internal_error"
    );
  }
}

async function runSubscriptionExpiry() {
  try {
    const result = await expireSubscriptions();
    if (result.modifiedCount > 0) {
      console.log(
        `[PAYMENT CRON] Expired ${result.modifiedCount} subscriptions.`
      );
    }
  } catch (error) {
    console.error(
      "[PAYMENT CRON] Subscription expiry failed:",
      error?.message || "internal_error"
    );
  }
}

export function startPaymentCron() {
  cron.schedule("* * * * *", runPaymentEventJobs);
  cron.schedule("*/5 * * * *", runPaymentReconciliation);
  cron.schedule("0 * * * *", runSubscriptionExpiry);

  void runPaymentEventJobs();
  void runPaymentReconciliation();
  void runSubscriptionExpiry();

  console.log(
    "[PAYMENT CRON] Notification processing, reconciliation, and subscription expiry scheduled."
  );
}
