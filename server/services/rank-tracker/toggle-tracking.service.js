
import KeywordTracking from "../../models/keywordTracking.js";

export async function toggleTrackingService(userId, keywordId) {
  const tracking = await KeywordTracking.findOne({
    _id: keywordId,
    userId,
  });

  if (!tracking) {
    return null;
  }

  tracking.active = !tracking.active;

  await tracking.save();

  return tracking;
}
