
import crypto from "node:crypto";

import User from "../../models/user.model.js";
import PasswordResetToken from "../../models/password-reset-token.model.js";
import sendEmail from "../../utils/send-email.js";

const forgotPasswordService = async ({ email }) => {
  const user = await User.findOne({ email });

  // Do not reveal whether an account exists.
  if (!user) return;

  // Remove previous unused OTPs.
  await PasswordResetToken.deleteMany({
    user: user._id,
    usedAt: null,
  });

  // Generate a 6-digit OTP.
  const otp = crypto
    .randomInt(100000, 1000000)
    .toString();

  // Store only the hashed OTP.
  const tokenHash = crypto
    .createHash("sha256")
    .update(otp)
    .digest("hex");

  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

  await PasswordResetToken.create({
    user: user._id,
    tokenHash,
    expiresAt,
  });

  try {
    await sendEmail({
      to: user.email,
      subject: "Your password reset code",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto;">
          <h2>Password Reset Request</h2>

          <p>We received a request to reset your password.</p>

          <p>Your password reset verification code is:</p>

          <h1 style="letter-spacing: 8px; text-align: center;">
            ${otp}
          </h1>

          <p>This code expires in <strong>5 minutes</strong>.</p>

          <p>If you didn't request this, you can ignore this email.</p>
        </div>
      `,
    });
  } catch (error) {
    await PasswordResetToken.deleteOne({ tokenHash });
    throw error;
  }
};

export default forgotPasswordService;
