import bcrypt from "bcrypt";
import crypto from "node:crypto";

import User from "../../models/user.model.js";
import RefreshToken from "../../models/refresh-token.model.js";

import AppError from "../../utils/app-error.js";
import generateAccessToken from "../../utils/generate-access-token.js";
import generateRefreshToken from "../../utils/generate-refresh-token.js";
import hashRefreshToken from "../../utils/hash-refresh-token.js";

const registerService = async ({ name, email, password }) => {
  const hashedPassword = await bcrypt.hash(password, 12);

  let user;

  try {
    user = await User.create({
      name,
      email,
      password: hashedPassword,
    });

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
  } catch (error) {
    if (user) {
      await User.deleteOne({ _id: user._id }).catch(() => {});
    }

    if (error.code === 11000) {
      throw new AppError("Email is already registered", 409);
    }

    throw error;
  }
};

export default registerService;