//Get all tracked keywords for user
import { getKeywordsService } from "../../services/rank-tracker/get-keywords.service.js";

export const getKeywords = async (req, res) => {
  try {
    const keywords = await getKeywordsService(req.userId);

    return res.status(200).json({
      success: true,
      keywords,
    });
  } catch (error) {
    console.error("Get keywords error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
