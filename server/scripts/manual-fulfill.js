import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import { reconcilePayment } from "../services/payment.service.js";

async function main() {
  await connectDB();
  console.log("MongoDB connected");

  const tran_id = "TXN_bf28377fb4744a3c9e563aceaa";
  console.log(`Reconciling ${tran_id}...`);

  try {
    const result = await reconcilePayment(tran_id);
    console.log("Result:", {
      alreadyProcessed: result.alreadyProcessed,
      status: result.payment?.status,
      tran_id: result.payment?.tran_id,
      val_id: result.payment?.val_id,
      card_type: result.payment?.card_type,
      bank_tran_id: result.payment?.bank_tran_id,
    });
    console.log("✅ Reconciliation succeeded");
  } catch (err) {
    console.error("❌ Reconciliation failed:", {
      message: err?.message,
      code: err?.code,
      stack: err?.stack,
    });
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected");
  }
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});