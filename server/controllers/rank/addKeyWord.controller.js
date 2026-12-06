// server/controllers/rank/addKeyWord.controller.js

import { addKeywordService } from "../../services/rank-tracker/add-keyword.service.js";

export const addKeyWord = async (req, res) => {
  try {
    const { tracking, result, isNew } = await addKeywordService(
      req.userId,
      req.body
    );

    const message = !result.success
      ? isNew
        ? "Keyword added, but initial ranking check failed"
        : "Existing tracking re-checked, but the ranking check failed"
      : isNew
        ? "Keyword tracking added successfully"
        : "Existing tracking re-checked successfully";

    return res.status(isNew ? 201 : 200).json({
      success: true,
      message,
      data: tracking,
      rankingCheck: result.success
        ? { success: true }
        : { success: false, message: result.message },
    });
  } catch (error) {
    console.error("Error in addKeyWord:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You are already tracking this keyword for the given domain",
      });
    }

    if (
      error.message === "Keyword and URL are required" ||
      error.message === "Invalid URL format" ||
      error.message === "You are already tracking this keyword for the given domain" ||
      error.message === "A ranking check for this keyword is already in progress"
    ) {
      const status =
        error.message.includes("already tracking") ||
        error.message.includes("already in progress")
          ? 409
          : 400;
      return res.status(status).json({ success: false, message: error.message });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};