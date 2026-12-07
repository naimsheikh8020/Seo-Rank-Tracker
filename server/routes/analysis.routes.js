
import { Router } from "express";


import { analyzeUrl } from "../controllers/analysis/analyzeUrl.controller.js";
import { getAnalysis } from "../controllers/analysis/getAnalysis.controller.js";
import { getAnalyses } from "../controllers/analysis/getAnalyses.controller.js";
import { deleteAnalysis } from "../controllers/analysis/deleteAnalysis.controller.js";
import authMiddleware from "../middleware/auth.middleware.js";

const router = Router();

router.use(authMiddleware);

router.post("/", analyzeUrl);
router.get("/", getAnalyses);
router.get("/:id", getAnalysis);
router.delete("/:id", deleteAnalysis);

export default router;
