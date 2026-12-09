
import mongoose from "mongoose";
import RefreshToken from "../../models/refresh-token.model.js";
import AppError from "../../utils/app-error.js";
import generateAccessToken from "../../utils/generate-access-token.js";
import generateRefreshToken from "../../utils/generate-refresh-token.js";
import hashRefreshToken from "../../utils/hash-refresh-token.js";

const refreshService = async (currentRefreshToken) => {
  if (!currentRefreshToken) {
    throw new AppError("Refresh token is required", 401);
  }

  const currentTokenHash = hashRefreshToken(currentRefreshToken);
  const now = new Date();

  const mongoSession = await mongoose.startSession();

  let result;

  try {
    await mongoSession.withTransaction(
      async () => {
        // 1. Atomically consume the current refresh token.
        const currentSession = await RefreshToken.findOneAndUpdate(
          {
            tokenHash: currentTokenHash,
            revokedAt: null,
            expiresAt: { $gt: now },
          },
          {
            $set: { revokedAt: now },
          },
          {
            returnDocument: "before",
            session: mongoSession,
          }
        );

        // 2. Token was not consumed: check for reuse.
        if (!currentSession) {
          const existingToken = await RefreshToken.findOne({
            tokenHash: currentTokenHash,
          }).session(mongoSession);

          if (existingToken?.revokedAt) {
            // 3. Revoke every active token in this login session.
            await RefreshToken.updateMany(
              {
                familyId: existingToken.familyId,
                revokedAt: null,
              },
              {
                $set: { revokedAt: now },
              },
              { session: mongoSession }
            );

            // Do not throw here. It would abort the transaction.
            result = { replayDetected: true };
            return;
          }

          result = { invalidToken: true };
          return;
        }

        // 4. Generate replacement tokens.
        const accessToken = generateAccessToken(currentSession.user);
        const refreshToken = generateRefreshToken();

        const refreshDays = Number(
          process.env.REFRESH_TOKEN_EXPIRES_DAYS || 7
        );

        const expiresAt = new Date(
          Date.now() + refreshDays * 24 * 60 * 60 * 1000
        );

        // 5. Store replacement in the same family and transaction.
        await RefreshToken.create(
          [
            {
              user: currentSession.user,
              familyId: currentSession.familyId,
              tokenHash: hashRefreshToken(refreshToken),
              expiresAt,
            },
          ],
          { session: mongoSession }
        );

        result = {
          accessToken,
          refreshToken,
        };
      },
      {
        readPreference: "primary",
        readConcern: { level: "snapshot" },
        writeConcern: { w: "majority" },
      }
    );
  } finally {
    await mongoSession.endSession();
  }

  // 6. Throw only after the transaction has committed.
  if (result?.replayDetected) {
    throw new AppError(
      "Refresh token reuse detected. This session has been revoked. Please log in again.",
      401
    );
  }

  if (result?.invalidToken || !result) {
    throw new AppError("Invalid or expired refresh token", 401);
  }

  return result;
};

export default refreshService;
