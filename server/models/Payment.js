import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    tran_id: {
      type: String,
      required: true,
      unique: true,
      maxlength: 30,
    },
    val_id: {
      type: String,
      default: null,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    amountPaisa: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isInteger,
    },
    currency: {
      type: String,
      required: true,
      default: "BDT",
    },
    plan: {
      type: String,
      enum: ["pro"],
      required: true,
    },
    idempotencyKey: {
      type: String,
      maxlength: 128,
      default: null,
    },
    status: {
      type: String,
      enum: [
        "pending",
        "processing",
        "valid",
        "failed",
        "cancelled",
        "expired",
        "review",
        "refunded",
      ],
      default: "pending",
    },
    initializationStatus: {
      type: String,
      enum: ["initializing", "succeeded", "failed"],
      default: "initializing",
    },
    gatewaySessionKey: {
      type: String,
      default: null,
    },
    gatewayPageURL: {
      type: String,
      default: null,
      select: false,
    },
    gatewayStatus: {
      type: String,
      default: null,
    },
    processingStartedAt: {
      type: Date,
      default: null,
    },
    processingLeaseExpiresAt: {
      type: Date,
      default: null,
    },
    processingOwner: {
      type: String,
      default: null,
    },
    processingAttempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastValidationAt: {
      type: Date,
      default: null,
    },
    failureReason: {
      type: String,
      default: null,
    },
    card_type: {
      type: String,
      default: null,
    },
    bank_tran_id: {
      type: String,
      default: null,
    },
    risk_level: {
      type: Number,
      default: null,
    },
    subscriptionExpiresAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

paymentSchema.index(
  { userId: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: "string" } },
  }
);
paymentSchema.index({ userId: 1, createdAt: -1 });
paymentSchema.index({ status: 1, lastValidationAt: 1, updatedAt: 1 });
paymentSchema.index({ status: 1, processingLeaseExpiresAt: 1 });

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
