
import { deleteAnalysisService } from "../../services/analysis/deleteAnalysis.service.js";

export const deleteAnalysis = async (req, res) => {
  try {
    await deleteAnalysisService(req.userId, req.params.id);

    return res.status(200).json({
      success: true,
      message: "Analysis deleted successfully",
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};
