
import mongoose from "mongoose";
import Analysis from "../../models/Analysis.js";

export const deleteAnalysisService = async (userId, analysisId) => {
  if (!mongoose.isValidObjectId(analysisId)) {
    const error = new Error("Invalid analysis ID");
    error.statusCode = 400;
    throw error;
  }

  const analysis = await Analysis.findOneAndDelete({
    _id: analysisId,
    userId,
  });

  if (!analysis) {
    const error = new Error("Analysis not found");
    error.statusCode = 404;
    throw error;
  }

  return analysis;
};
