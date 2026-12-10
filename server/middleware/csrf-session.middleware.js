
import crypto from "node:crypto";
import getCookieOptions, {
  CSRF_COOKIE_MAX_AGE_MS,
} from "../utils/cookie-options.js";

const csrfSessionMiddleware = (req, res, next) => {
  if (!req.cookies?.csrfSession) {
    const sessionId = crypto.randomUUID();

    res.cookie("csrfSession", sessionId, {
      ...getCookieOptions(),
      maxAge: CSRF_COOKIE_MAX_AGE_MS,
    });

    req.cookies.csrfSession = sessionId;
  }

  next();
};

export default csrfSessionMiddleware;
