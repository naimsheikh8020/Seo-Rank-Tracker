
import normalizeOrigin from "../utils/normalize-origin.js";

const verifyOrigin = (req, res, next) => {
  const origin = req.get("origin");
  const allowedOrigin = normalizeOrigin(process.env.FRONTEND_URL);

  // Browser requests with an Origin header must match your frontend.
  if (origin && origin !== allowedOrigin) {
    return res.status(403).json({
      success: false,
      message: "Untrusted request origin",
    });
  }

  next();
};

export default verifyOrigin;
