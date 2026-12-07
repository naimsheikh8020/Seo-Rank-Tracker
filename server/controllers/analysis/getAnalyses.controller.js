
import { getAnalysesService } from "../../services/analysis/getAnalyses.service.js";

export const getAnalyses = async (req, res) => {
  try {
    const result = await getAnalysesService(
      req.userId,
      req.query
    );

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};
