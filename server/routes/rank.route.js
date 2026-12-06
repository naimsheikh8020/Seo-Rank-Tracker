
import express from "express";

import { addKeyWord } from "../controllers/rank/addKeyWord.controller.js";

import { getKeywords } from "../controllers/rank/get-keywords.controller.js";

import { getKeyword } from "../controllers/rank/get-keyword.controller.js";

import { refreshKeyword } from "../controllers/rank/refresh-keyword.controller.js";

import { deleteKeyword } from "../controllers/rank/delete-keyword.controller.js";

import { toggleTracking } from "../controllers/rank/toggle-tracking.controller.js";

import authMiddleware from "../middleware/auth.middleware.js";

const router = express.Router();

// All keyword tracking routes require authentication
router.use(authMiddleware);

// Add keyword
router.post("/", addKeyWord);

// Get all tracked keywords
router.get("/", getKeywords);

// Get single keyword with full history
router.get("/:id", getKeyword);

// Manually refresh keyword ranking
router.post("/:id/refresh", refreshKeyword);

// Toggle tracking active/inactive
router.patch("/:id/toggle", toggleTracking);

// Delete keyword tracking
router.delete("/:id", deleteKeyword);

export default router;
