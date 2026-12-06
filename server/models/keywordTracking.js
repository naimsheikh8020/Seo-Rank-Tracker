
import mongoose from "mongoose";

const rankEntrySchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: true,
    },
    position: {
      type: Number,
      default: null,
      min: 1,
    },
    page: {
      type: Number,
      default: null,
      min: 1,
    },
    title: {
      type: String,
      default: "",
    },
    snippet: {
      type: String,
      default: "",
    },
  },
  { _id: false }
);

const competitorSchema = new mongoose.Schema(
  {
    position: {
      type: Number,
      required: true,
      min: 1,
    },
    url: {
      type: String,
      required: true,
      trim: true,
    },
    domain: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    title: {
      type: String,
      default: "",
    },
    snippet: {
      type: String,
      default: "",
    },
  },
  { _id: false }
);

const keywordTrackingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    keyword: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    url: {
      type: String,
      required: true,
      trim: true,
    },

    domain: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    currentPosition: {
      type: Number,
      default: null,
      min: 1,
    },

    currentPage: {
      type: Number,
      default: null,
      min: 1,
    },

    bestPosition: {
      type: Number,
      default: null,
      min: 1,
    },

    positionChange: {
      type: Number,
      default: null,
    },

    rankHistory: {
      type: [rankEntrySchema],
      default: [],
    },

    competitors: {
      type: [competitorSchema],
      default: [],
    },

    active: {
      type: Boolean,
      default: true,
    },

    lastChecked: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: ["pending", "checking", "completed", "failed"],
      default: "pending",
    },
  },
  {
    timestamps: true,
  }
);

// One keyword per domain per user
keywordTrackingSchema.index(
  { userId: 1, keyword: 1, domain: 1 },
  { unique: true }
);

// Fetch a user's tracking records efficiently
keywordTrackingSchema.index({ userId: 1, createdAt: -1 });

// Find tracking jobs that need processing
keywordTrackingSchema.index({ status: 1, lastChecked: 1 });

const KeywordTracking = mongoose.model(
  "KeywordTracking",
  keywordTrackingSchema
);

export default KeywordTracking;
