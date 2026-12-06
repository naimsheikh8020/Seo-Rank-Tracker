// server/controllers/rank/addKeyWord.controller.js

import { addKeywordService } from "../../services/rank-tracker/add-keyword.service.js";

export const addKeyWord = async (req, res) => {
  try {
    const { tracking, isNew } = await addKeywordService(
      req.userId,
      req.body
    );

    return res.status(isNew ? 201 : 200).json({
      success: true,
      message: isNew
        ? "Keyword tracking added; initial ranking check started"
        : "Existing keyword tracking re-check started",
      data: tracking,
      rankingCheck: { status: "checking" },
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