
import express from "express";

// Controllers
import registerController from "../controllers/auth/register.controller.js";
import loginController from "../controllers/auth/login.controller.js";
import refreshController from "../controllers/auth/refresh.controller.js";
import logoutController from "../controllers/auth/logout.controller.js";
import csrfController from "../controllers/auth/csrf.controller.js";
import forgotPasswordController from "../controllers/auth/forgot-password.controller.js";
import resetPasswordController from "../controllers/auth/reset-password.controller.js";

// Validators
import registerSchema from "../validators/auth/register.validator.js";
import loginSchema from "../validators/auth/login.validator.js";
import refreshSchema from "../validators/auth/refresh.validator.js";
import forgotPasswordSchema from "../validators/auth/forgot-password.validator.js";
import resetPasswordSchema from "../validators/auth/reset-password.validator.js";

// Middleware
import validate from "../middleware/validate.middleware.js";
import verifyOrigin from "../middleware/verify-origin.middleware.js";
import { doubleCsrfProtection } from "../middleware/csrf.middleware.js";
import csrfSessionMiddleware from "../middleware/csrf-session.middleware.js";
import authRateLimit from "../middleware/auth-rate-limit.middleware.js";
import authMiddleware from "../middleware/auth.middleware.js";
import meController from "../controllers/auth/me.controller.js";

const router = express.Router();

// Get CSRF token
router.get("/csrf-token", csrfSessionMiddleware, csrfController);

// Register
router.post(
  "/register",
  verifyOrigin,
  authRateLimit,
  doubleCsrfProtection,
  validate(registerSchema),
  registerController
);

// Login
router.post(
  "/login",
  verifyOrigin,
  authRateLimit,
  doubleCsrfProtection,
  validate(loginSchema),
  loginController
);

// Refresh access token
router.post(
  "/refresh",
  verifyOrigin,
  authRateLimit,
  doubleCsrfProtection,
  validate(refreshSchema),
  refreshController
);

// Logout
router.post(
  "/logout",
  verifyOrigin,
  doubleCsrfProtection,
  logoutController
);

// Forgot password
router.post(
  "/forgot-password",
  verifyOrigin,
  authRateLimit,
  doubleCsrfProtection,
  validate(forgotPasswordSchema),
  forgotPasswordController
);

// Reset password
router.post(
  "/reset-password",
  verifyOrigin,
  authRateLimit,
  doubleCsrfProtection,
  validate(resetPasswordSchema),
  resetPasswordController
);

router.get("/me", authMiddleware, meController);


export default router;
