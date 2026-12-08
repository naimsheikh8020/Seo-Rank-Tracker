
// import mongoose from "mongoose";

// const { Schema, model } = mongoose;

// // -------------------------------------
// // Issue Schema
// // -------------------------------------
// const issueSchema = new Schema(
//   {
//     severity: {
//       type: String,
//       enum: ["critical", "warning", "info"],
//       required: true,
//     },
//     category: {
//       type: String,
//       required: true,
//       trim: true,
//     },
//     message: {
//       type: String,
//       required: true,
//       trim: true,
//     },
//     recommendation: {
//       type: String,
//       required: true,
//       trim: true,
//     },
//   },
//   { _id: false }
// );

// // -------------------------------------
// // Keyword Schema
// // -------------------------------------
// const keywordSchema = new Schema(
//   {
//     word: {
//       type: String,
//       required: true,
//       trim: true,
//     },
//     count: {
//       type: Number,
//       required: true,
//       min: 0,
//     },
//     density: {
//       type: Number,
//       required: true,
//       min: 0,
//     },
//   },
//   { _id: false }
// );

// // -------------------------------------
// // Analysis Schema
// // -------------------------------------
// const analysisSchema = new Schema(
//   {
//     userId: {
//       type: Schema.Types.ObjectId,
//       ref: "User",
//       required: true,
//       index: true,
//     },

//     url: {
//       type: String,
//       required: true,
//       trim: true,
//     },

//     overallScore: {
//       type: Number,
//       default: 0,
//       min: 0,
//       max: 100,
//     },

//     // Category Scores
//     categories: {
//       seo: { type: Number, default: 0, min: 0, max: 100 },
//       performance: { type: Number, default: 0, min: 0, max: 100 },
//       accessibility: { type: Number, default: 0, min: 0, max: 100 },
//       bestPractices: { type: Number, default: 0, min: 0, max: 100 },
//     },

//     // SEO Metadata
//     metaData: {
//       title: { type: String, default: "" },
//       description: { type: String, default: "" },
//       canonical: { type: String, default: "" },
//       robots: { type: String, default: "" },
//       ogTitle: { type: String, default: "" },
//       ogDescription: { type: String, default: "" },
//       ogImage: { type: String, default: "" },
//       twitterCard: { type: String, default: "" },
//       viewport: { type: String, default: "" },
//       charset: { type: String, default: "" },
//     },

//     // Heading Analysis
//     headings: {
//       h1: { type: Number, default: 0, min: 0 },
//       h2: { type: Number, default: 0, min: 0 },
//       h3: { type: Number, default: 0, min: 0 },
//       h4: { type: Number, default: 0, min: 0 },
//       h5: { type: Number, default: 0, min: 0 },
//       h6: { type: Number, default: 0, min: 0 },
//       h1Texts: {
//         type: [{ type: String, trim: true }],
//         default: [],
//       },
//     },

//     // Link Analysis
//     links: {
//       internal: { type: Number, default: 0, min: 0 },
//       external: { type: Number, default: 0, min: 0 },
//       broken: { type: Number, default: 0, min: 0 },
//       total: { type: Number, default: 0, min: 0 },
//     },

//     // Image Analysis
//     images: {
//       total: { type: Number, default: 0, min: 0 },
//       missingAlt: { type: Number, default: 0, min: 0 },
//       withAlt: { type: Number, default: 0, min: 0 },
//     },

//     // Store only top relevant keywords in the service (e.g. 50).
//     keywords: {
//       type: [keywordSchema],
//       default: [],
//       validate: {
//         validator: (value) => value.length <= 50,
//         message: "Maximum 50 keywords allowed per analysis.",
//       },
//     },

//     // SEO Issues
//     issues: {
//       type: [issueSchema],
//       default: [],
//     },

//     // Technical Metrics
//     loadTime: {
//       type: Number,
//       default: 0,
//       min: 0,
//     },

//     pageSize: {
//       type: Number,
//       default: 0,
//       min: 0,
//     },

//     wordCount: {
//       type: Number,
//       default: 0,
//       min: 0,
//     },

//     // Analysis Status
//     status: {
//       type: String,
//       enum: ["pending", "processing", "completed", "failed"],
//       default: "pending",
//       index: true,
//     },

//     errorMessage: {
//       type: String,
//       default: null,
//     },

//     completedAt: {
//       type: Date,
//       default: null,
//     },
//   },
//   {
//     timestamps: true,
//     versionKey: false,
//   }
// );

// // -------------------------------------
// // Indexes
// // -------------------------------------

// // User analysis history, newest first.
// analysisSchema.index({ userId: 1, createdAt: -1 });

// // User's analyses filtered by status.
// analysisSchema.index({ userId: 1, status: 1, createdAt: -1 });

// // -------------------------------------
// // Model
// // -------------------------------------
// const Analysis = model("Analysis", analysisSchema);

// export default Analysis;

import mongoose from "mongoose";

const { Schema, model } = mongoose;

// Issue Schema
const issueSchema = new Schema(
  {
    severity: {
      type: String,
      enum: ["critical", "warning", "info"],
      required: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    recommendation: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false }
);

// Keyword Schema
const keywordSchema = new Schema(
  {
    word: {
      type: String,
      required: true,
      trim: true,
    },
    count: {
      type: Number,
      required: true,
      min: 0,
    },
    density: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const crawledPageSchema = new Schema(
  {
    url: { type: String, required: true, trim: true },
    success: { type: Boolean, required: true },
    statusCode: { type: Number, default: null },
    errorMessage: { type: String, default: null },
    title: { type: String, default: "" },
    description: { type: String, default: "" },
    loadTime: { type: Number, default: null, min: 0 },
    pageSize: { type: Number, default: null, min: 0 },
    wordCount: { type: Number, default: null, min: 0 },
  },
  { _id: false }
);

// Analysis Schema
const analysisSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    url: {
      type: String,
      required: true,
      trim: true,
    },

    overallScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    categories: {
      seo: { type: Number, default: 0, min: 0, max: 100 },
      performance: { type: Number, default: 0, min: 0, max: 100 },
      accessibility: { type: Number, default: 0, min: 0, max: 100 },
      bestPractices: { type: Number, default: 0, min: 0, max: 100 },
    },

    metaData: {
      title: { type: String, default: "" },
      description: { type: String, default: "" },
      canonical: { type: String, default: "" },
      robots: { type: String, default: "" },
      ogTitle: { type: String, default: "" },
      ogDescription: { type: String, default: "" },
      ogImage: { type: String, default: "" },
      twitterCard: { type: String, default: "" },
      viewport: { type: String, default: "" },
      charset: { type: String, default: "" },
    },

    headings: {
      h1: { type: Number, default: 0, min: 0 },
      h2: { type: Number, default: 0, min: 0 },
      h3: { type: Number, default: 0, min: 0 },
      h4: { type: Number, default: 0, min: 0 },
      h5: { type: Number, default: 0, min: 0 },
      h6: { type: Number, default: 0, min: 0 },
      h1Texts: {
        type: [{ type: String, trim: true }],
        default: [],
      },
    },

    links: {
      internal: { type: Number, default: 0, min: 0 },
      external: { type: Number, default: 0, min: 0 },
      broken: { type: Number, default: 0, min: 0 },
      total: { type: Number, default: 0, min: 0 },
    },

    images: {
      total: { type: Number, default: 0, min: 0 },
      missingAlt: { type: Number, default: 0, min: 0 },
      withAlt: { type: Number, default: 0, min: 0 },
    },

    pages: {
      type: [crawledPageSchema],
      default: [],
      validate: {
        validator: (value) => value.length <= 100,
        message: "Maximum 100 crawled pages allowed per analysis.",
      },
    },

    keywords: {
      type: [keywordSchema],
      default: [],
      validate: {
        validator: (value) => value.length <= 50,
        message: "Maximum 50 keywords allowed per analysis.",
      },
    },

    issues: {
      type: [issueSchema],
      default: [],
    },

    loadTime: {
      type: Number,
      default: 0,
      min: 0,
    },

    pageSize: {
      type: Number,
      default: 0,
      min: 0,
    },

    wordCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    status: {
      type: String,
      enum: ["pending", "processing", "completed", "failed"],
      default: "pending",
    },

    errorMessage: {
      type: String,
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Indexes
analysisSchema.index({ userId: 1, createdAt: -1 });
analysisSchema.index({ userId: 1, status: 1, createdAt: -1 });

// Model
const Analysis = model("Analysis", analysisSchema);

export default Analysis;
