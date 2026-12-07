
import { getAnalysisService } from "../../services/analysis/getAnalysis.service.js";

export const getAnalysis = async (req, res) => {
  try {
    const analysis = await getAnalysisService(
      req.userId,
      req.params.id
    );

    return res.status(200).json({
      success: true,
      analysis,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};
