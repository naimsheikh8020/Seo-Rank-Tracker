
import mongoose from "mongoose";
import User from "../models/user.model.js";
import Analysis from "../models/Analysis.js";

export const getDashboardService = async (userId) => {
  // Validate and convert user ID
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID");
  }

  const objectUserId = new mongoose.Types.ObjectId(userId);

  const [
    totalScans,
    scoreResult,
    user,
    recentActivity,
  ] = await Promise.all([
    // Total scans for user
    Analysis.countDocuments({
      userId: objectUserId,
    }),

    // Average score of completed analyses
    Analysis.aggregate([
      {
        $match: {
          userId: objectUserId,
          status: "completed",
        },
      },
      {
        $group: {
          _id: null,
          avgScore: {
            $avg: "$overallScore",
          },
        },
      },
    ]),

    User.findById(objectUserId)
      .select("plan subscriptionStatus analysisCount")
      .lean(),

    // Latest 6 analyses
    Analysis.find({
      userId: objectUserId,
    })
      .select("url overallScore status createdAt categories")
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
  ]);

  if (!user) {
    throw new Error("User not found");
  }

  const isPro = user.plan === "pro" && user.subscriptionStatus === "active";
  const scanLimit = isPro ? 50 : 1;

  return {
    totalScans,

    avgScore: Math.round(scoreResult[0]?.avgScore ?? 0),

    scansLeftToday: Math.max(scanLimit - (user.analysisCount || 0), 0),

    recentActivity,
  };
};
