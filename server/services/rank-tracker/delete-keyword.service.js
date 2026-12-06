
import KeywordTracking from "../../models/keywordTracking.js";

export async function deleteKeywordService(userId, keywordId) {
  return await KeywordTracking.findOneAndDelete({
    _id: keywordId,
    userId,
  });
}
