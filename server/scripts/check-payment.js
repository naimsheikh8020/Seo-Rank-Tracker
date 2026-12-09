import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Payment from "../models/Payment.js";
import User from "../models/user.model.js";

async function main() {
  await connectDB();

  const tran_id = "TXN_bf28377fb4744a3c9e563aceaa";

  const payment = await Payment.findOne({ tran_id }).lean();
  console.log("\n=== PAYMENT ===");
  if (!payment) {
    console.log("❌ Payment not found");
  } else {
    console.log({
      tran_id: payment.tran_id,
      status: payment.status,
      amount: payment.amount,
      currency: payment.currency,
      amountPaisa: payment.amountPaisa,
      val_id: payment.val_id,
      completedAt: payment.completedAt,
      subscriptionExpiresAt: payment.subscriptionExpiresAt,
    });

    // Check the user
    const user = await User.findById(payment.userId)
      .select("name email plan subscriptionStatus subscriptionExpiresAt")
      .lean();

    console.log("\n=== USER ===");
    console.log(user);
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});