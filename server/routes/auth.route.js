
import express from "express";

import registerController from "../controllers/auth/register.controller.js";
import loginController from "../controllers/auth/login.controller.js";
import refreshController from "../controllers/auth/refresh.controller.js";
import logoutController from "../controllers/auth/logout.controller.js";
import csrfController from "../controllers/auth/csrf.controller.js";

import registerSchema from "../validators/auth/register.validator.js";
import loginSchema from "../validators/auth/login.validator.js";
import refreshSchema from "../validators/auth/refresh.validator.js";

import validate from "../middleware/validate.middleware.js";
import verifyOrigin from "../middleware/verify-origin.middleware.js";
import { doubleCsrfProtection } from "../middleware/csrf.middleware.js";

const router = express.Router();

// Get a CSRF token before making protected requests.
router.get("/csrf-token", csrfController);

// Protect every state-changing authentication request.
router.post(
  "/register",
  verifyOrigin,
  doubleCsrfProtection,
  validate(registerSchema),
  registerController
);

router.post(
  "/login",
  verifyOrigin,
  doubleCsrfProtection,
  validate(loginSchema),
  loginController
);

router.post(
  "/refresh",
  verifyOrigin,
  doubleCsrfProtection,
  validate(refreshSchema),
  refreshController
);

router.post(
  "/logout",
  verifyOrigin,
  doubleCsrfProtection,
  logoutController
);

export default router;
