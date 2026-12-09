import mongoose from "mongoose";

const paymentEventSchema = new mongoose.Schema(
  {
    eventKey: {
      type: String,
      required: true,
      unique: true,
    },
    tran_id: {
      type: String,
      required: true,
      maxlength: 30,
    },
    notificationStatus: {
      type: String,
      default: null,
      maxlength: 20,
    },
    status: {
      type: String,
      enum: ["pending", "processing", "retry", "processed"],
      default: "pending",
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    availableAt: {
      type: Date,
      default: Date.now,
    },
    leaseExpiresAt: {
      type: Date,
      default: null,
    },
    leaseOwner: {
      type: String,
      default: null,
    },
    lastErrorCode: {
      type: String,
      default: null,
    },
    processedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

paymentEventSchema.index({ status: 1, availableAt: 1, createdAt: 1 });
paymentEventSchema.index({ status: 1, leaseExpiresAt: 1 });

const PaymentEvent = mongoose.model("PaymentEvent", paymentEventSchema);

export default PaymentEvent;
