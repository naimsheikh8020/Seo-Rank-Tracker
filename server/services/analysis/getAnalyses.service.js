
import Analysis from "../../models/Analysis.js";

export const getAnalysesService = async (userId, query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);

  const limit = Math.min(
    50,
    Math.max(1, parseInt(query.limit, 10) || 10)
  );

  const filter = { userId };

  if (query.status) {
    const allowedStatuses = [
      "pending",
      "processing",
      "completed",
      "failed",
    ];

    if (!allowedStatuses.includes(query.status)) {
      const error = new Error("Invalid analysis status");
      error.statusCode = 400;
      throw error;
    }

    filter.status = query.status;
  }

  const skip = (page - 1) * limit;

  const [analyses, total] = await Promise.all([
    Analysis.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),

    Analysis.countDocuments(filter),
  ]);

  return {
    analyses,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1,
    },
  };
};
