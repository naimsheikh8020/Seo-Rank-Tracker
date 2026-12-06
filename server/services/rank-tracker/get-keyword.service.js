
import KeywordTracking from "../../models/keywordTracking.js";

export async function getKeywordService(userId, keywordId) {
  return await KeywordTracking.findOne({
    _id: keywordId,
    userId,
  }).lean();
}
