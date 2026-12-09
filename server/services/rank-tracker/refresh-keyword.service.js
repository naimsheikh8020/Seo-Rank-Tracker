// server/services/rank-tracker/refresh-keyword.service.js

import KeywordTracking from "../../models/keywordTracking.js";
import { keywordTracking } from "./keyword-tracking.service.js";

export async function refreshKeywordService(userId, keywordId) {
  const tracking = await KeywordTracking.findOneAndUpdate(
    { _id: keywordId, userId, status: { $ne: "checking" } },
    { $set: { status: "checking" } },
    { returnDocument: "after" }
  );

  if (!tracking) {
    const exists = await KeywordTracking.exists({ _id: keywordId, userId });
    if (!exists) return null;
    return { tracking: null, started: false };
  }

  void keywordTracking(tracking).catch((error) => {
    console.error("Background keyword refresh error:", error);
  });

  return { tracking, started: true };
}