
import { analyzeUrlService } from "../../services/analysis/analyzeUrl.service.js";

export const analyzeUrl = async (req, res) => {
  try {
    const userId = req.userId;
    const { url } = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (typeof url !== "string" || !url.trim()) {
      return res.status(400).json({
        success: false,
        message: "URL is required",
      });
    }

    const analysis = await analyzeUrlService(userId, url);

    return res.status(202).json({
      success: true,
      message: "Analysis started successfully",
      analysisId: analysis._id,
      status: analysis.status,
    });
  } catch (error) {
    console.error("[ANALYSIS CONTROLLER]", error.message);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};
