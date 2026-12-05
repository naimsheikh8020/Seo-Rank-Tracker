
import jwt from "jsonwebtoken";

const generateAccessToken = (userId) => {
  return jwt.sign(
    { sub: userId.toString() },
    process.env.JWT_ACCESS_SECRET,
    {
      expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
    }
  );
};

export default generateAccessToken;
