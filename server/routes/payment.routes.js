import express from "express";
import {
  initiatePaymentController,
  paymentSuccessController,
  paymentFailController,
  paymentCancelController,
  paymentIpnController,
  getPaymentHistoryController,
} from "../controllers/payment.controller.js";
import authMiddleware from "../middleware/auth.middleware.js";
import verifyOrigin from "../middleware/verify-origin.middleware.js";
import { doubleCsrfProtection } from "../middleware/csrf.middleware.js";

const router = express.Router();

// Authenticated routes
router.post(
  "/initiate",
  verifyOrigin,
  doubleCsrfProtection,
  authMiddleware,
  initiatePaymentController
);
router.get("/history", authMiddleware, getPaymentHistoryController);

// SSLCommerz callback routes (NO auth — SSLCommerz posts directly)
router.post("/success", paymentSuccessController);
router.post("/fail", paymentFailController);
router.post("/cancel", paymentCancelController);
router.post("/ipn", paymentIpnController);

export default router;