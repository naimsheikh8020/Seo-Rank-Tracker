
import { refreshKeywordService } from "../../services/rank-tracker/refresh-keyword.service.js";

export const refreshKeyword = async (req, res) => {
  try {
    const result = await refreshKeywordService(
      req.userId,
      req.params.id
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Keyword tracking not found",
      });
    }

    if (!result.started) {
      return res.status(409).json({
        success: false,
        message: "A ranking check is already in progress",
      });
    }

    return res.status(202).json({
      success: true,
      message: "Rank check started",
    });
  } catch (error) {
    console.error("Refresh keyword error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid keyword tracking ID",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
