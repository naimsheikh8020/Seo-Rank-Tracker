
import KeywordTracking from "../../models/keywordTracking.js";

export async function getKeywordsService(userId) {
  return await KeywordTracking.find({ userId })
    .sort({ createdAt: -1 })
    .select("-rankHistory")
    .lean();
}
