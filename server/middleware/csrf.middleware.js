
// import crypto from "node:crypto";
// import { doubleCsrf } from "csrf-csrf";

// const getSessionIdentifier = (req, res) => {
//   let sessionId = req.cookies?.csrfSession;

//   if (!sessionId) {
//     sessionId = crypto.randomUUID();

//     res.cookie("csrfSession", sessionId, {
//       httpOnly: true,
//       secure: process.env.NODE_ENV === "production",
//       sameSite: "lax",
//       path: "/",
//       maxAge: 24 * 60 * 60 * 1000,
//     });
//   }

//   return sessionId;
// };

// const {
//   generateCsrfToken,
//   doubleCsrfProtection,
// } = doubleCsrf({
//   getSecret: () => {
//     if (!process.env.CSRF_SECRET) {
//       throw new Error("CSRF_SECRET is missing");
//     }

//     return process.env.CSRF_SECRET;
//   },

//   getSessionIdentifier,

//   cookieName: "csrfToken",

//   cookieOptions: {
//     httpOnly: true,
//     secure: process.env.NODE_ENV === "production",
//     sameSite: "lax",
//     path: "/",
//   },

//   getCsrfTokenFromRequest: (req) =>
//     req.headers["x-csrf-token"],
// });

// export { generateCsrfToken, doubleCsrfProtection };

import { doubleCsrf } from "csrf-csrf";
import getCookieOptions, {
  CSRF_COOKIE_MAX_AGE_MS,
} from "../utils/cookie-options.js";

const {
  generateCsrfToken,
  doubleCsrfProtection,
} = doubleCsrf({
  getSecret: () => {
    if (!process.env.CSRF_SECRET) {
      throw new Error("CSRF_SECRET is missing");
    }

    return process.env.CSRF_SECRET;
  },

  getSessionIdentifier: (req) => req.cookies?.csrfSession ?? "",

  cookieName: "csrfToken",

  cookieOptions: {
    ...getCookieOptions(),
    maxAge: CSRF_COOKIE_MAX_AGE_MS,
  },

  getCsrfTokenFromRequest: (req) =>
    req.headers["x-csrf-token"],
});

export { generateCsrfToken, doubleCsrfProtection };
