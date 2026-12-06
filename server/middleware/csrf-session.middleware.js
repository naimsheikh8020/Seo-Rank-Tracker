
import crypto from "node:crypto";

const csrfSessionMiddleware = (req, res, next) => {
  if (!req.cookies?.csrfSession) {
    const sessionId = crypto.randomUUID();

    res.cookie("csrfSession", sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 24 * 60 * 60 * 1000,
    });

    req.cookies.csrfSession = sessionId;
  }

  next();
};

export default csrfSessionMiddleware;
