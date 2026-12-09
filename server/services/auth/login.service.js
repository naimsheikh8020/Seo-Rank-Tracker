import bcrypt from "bcrypt";
import crypto from "node:crypto";

import User from "../../models/user.model.js";
import RefreshToken from "../../models/refresh-token.model.js";

import AppError from "../../utils/app-error.js";
import generateAccessToken from "../../utils/generate-access-token.js";
import generateRefreshToken from "../../utils/generate-refresh-token.js";
import hashRefreshToken from "../../utils/hash-refresh-token.js";

const loginService = async ({ email, password }) => {
  const user = await User.findOne({ email }).select("+password");

  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  const isPasswordCorrect = await bcrypt.compare(
    password,
    user.password
  );

  if (!isPasswordCorrect) {
    throw new AppError("Invalid email or password", 401);
  }

  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken();
  const familyId = crypto.randomUUID();

  const refreshDays = Number(
    process.env.REFRESH_TOKEN_EXPIRES_DAYS || 7
  );

  const expiresAt = new Date(
    Date.now() + refreshDays * 24 * 60 * 60 * 1000
  );

  await RefreshToken.create({
    user: user._id,
    tokenHash: hashRefreshToken(refreshToken),
    familyId,
    expiresAt,
  });

  return {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      plan: user.plan,
      subscriptionStatus: user.subscriptionStatus,
      subscriptionExpiresAt: user.subscriptionExpiresAt,
    },
    tokens: {
      accessToken,
      refreshToken,
    },
  };
};

export default loginService;