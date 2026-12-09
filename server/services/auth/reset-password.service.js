
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import crypto from "node:crypto";

import User from "../../models/user.model.js";
import PasswordResetToken from "../../models/password-reset-token.model.js";
import RefreshToken from "../../models/refresh-token.model.js";
import AppError from "../../utils/app-error.js";

const resetPasswordService = async ({ email, otp, password }) => {
  const user = await User.findOne({ email });

  if (!user) {
    throw new AppError("Invalid or expired OTP", 400);
  }

  const now = new Date();

  const resetRecord = await PasswordResetToken.findOne({
    user: user._id,
    usedAt: null,
    expiresAt: { $gt: now },
  }).sort({ createdAt: -1 });

  if (!resetRecord) {
    throw new AppError("Invalid or expired OTP", 400);
  }

  // Check OTP attempts
  if (resetRecord.attempts >= 5) {
    throw new AppError("Too many incorrect attempts. Request a new OTP.", 429);
  }

  // Hash submitted OTP
  const otpHash = crypto
    .createHash("sha256")
    .update(otp)
    .digest("hex");

  // Verify OTP
  if (otpHash !== resetRecord.tokenHash) {
    await PasswordResetToken.updateOne(
      {
        _id: resetRecord._id,
        attempts: { $lt: 5 },
      },
      { $inc: { attempts: 1 } }
    );

    throw new AppError("Incorrect OTP", 400);
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  const mongoSession = await mongoose.startSession();

  try {
    await mongoSession.withTransaction(async () => {
      // Claim OTP so it cannot be reused
      const claimedRecord = await PasswordResetToken.findOneAndUpdate(
        {
          _id: resetRecord._id,
          usedAt: null,
          expiresAt: { $gt: new Date() },
        },
        { $set: { usedAt: new Date() } },
        { returnDocument: "before", session: mongoSession }
      );

      if (!claimedRecord) {
        throw new AppError("Invalid or expired OTP", 400);
      }

      await User.updateOne(
        { _id: user._id },
        { $set: { password: hashedPassword } },
        { session: mongoSession }
      );

      // Revoke all active refresh sessions
      await RefreshToken.updateMany(
        {
          user: user._id,
          revokedAt: null,
        },
        { $set: { revokedAt: new Date() } },
        { session: mongoSession }
      );

      // Invalidate other password reset OTPs
      await PasswordResetToken.updateMany(
        {
          user: user._id,
          _id: { $ne: resetRecord._id },
          usedAt: null,
        },
        { $set: { usedAt: new Date() } },
        { session: mongoSession }
      );
    });
  } finally {
    await mongoSession.endSession();
  }
};

export default resetPasswordService;
