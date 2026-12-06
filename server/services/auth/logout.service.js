
import crypto from "node:crypto";
import RefreshToken from "../../models/refresh-token.model.js";

const logoutService = async (refreshToken) => {
  if (!refreshToken) return;

  const tokenHash = crypto
    .createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  await RefreshToken.updateOne(
    {
      tokenHash,
      revokedAt: null,
    },
    {
      $set: { revokedAt: new Date() },
    }
  );
};

export default logoutService;
