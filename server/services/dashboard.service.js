
import mongoose from "mongoose";
import Analysis from "../models/Analysis.js";

export const getDashboardService = async (userId) => {
  // Validate and convert user ID
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID");
  }

  const objectUserId = new mongoose.Types.ObjectId(userId);

  // Get start of today
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [
    totalScans,
    scoreResult,
    scansToday,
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

    // Scans created today
    Analysis.countDocuments({
      userId: objectUserId,
      createdAt: {
        $gte: today,
      },
    }),

    // Latest 6 analyses
    Analysis.find({
      userId: objectUserId,
    })
      .select("url overallScore status createdAt categories")
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
  ]);

  // Daily scan limit (dummy for now)
  const dailyLimit = 5;

  return {
    totalScans,

    avgScore: Math.round(scoreResult[0]?.avgScore ?? 0),

    scansLeftToday: Math.max(dailyLimit - scansToday, 0),

    recentActivity,
  };
};
