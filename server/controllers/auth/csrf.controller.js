// import crypto from "node:crypto";
// import { generateCsrfToken } from "../../middleware/csrf.middleware.js";

// const csrfController = (req, res, next) => {
//   try {
//     let sessionId = req.cookies?.csrfSession;

//     if (!sessionId) {
//       sessionId = crypto.randomUUID();

//       res.cookie("csrfSession", sessionId, {
//         httpOnly: true,
//         secure: process.env.NODE_ENV === "production",
//         sameSite: "lax",
//         path: "/",
//         maxAge: 24 * 60 * 60 * 1000,
//       });
//     }

//     // Make the identifier available during this request.
//     req.csrfSessionId = sessionId;

//     const csrfToken = generateCsrfToken(req, res);

//     return res.status(200).json({
//       success: true,
//       data: { csrfToken },
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// export default csrfController;


import { generateCsrfToken } from "../../middleware/csrf.middleware.js";

const csrfController = (req, res) => {
  const csrfToken = generateCsrfToken(req, res);

  res.set("Cache-Control", "no-store");

  return res.status(200).json({
    success: true,
    csrfToken,
  });
};

export default csrfController;
