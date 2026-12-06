
import { deleteKeywordService } from "../../services/rank-tracker/delete-keyword.service.js";

export const deleteKeyword = async (req, res) => {
  try {
    const tracking = await deleteKeywordService(
      req.userId,
      req.params.id
    );

    if (!tracking) {
      return res.status(404).json({
        success: false,
        message: "Keyword tracking not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Keyword tracking deleted",
    });
  } catch (error) {
    console.error("Delete keyword error:", error);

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
