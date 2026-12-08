
import "dotenv/config";

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import mongoose from "mongoose";

import connectDB from "./config/db.js";
import authRouter from "./routes/auth.route.js";
import rankRoutes from "./routes/rank.route.js";
import analysisRoutes from "./routes/analysis.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";


import csrfSessionMiddleware from "./middleware/csrf-session.middleware.js";
import globalErrorHandler from "./middleware/error.middleware.js";
import { startRankTrackingCron } from "./cron/rank-tracking.cron.js";

const app = express();
const PORT = process.env.PORT || 5000;

// Security headers
app.use(helmet());

// CORS
app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "X-CSRF-Token"],
  })
);

// Body parsing
app.use(express.json());
app.use(cookieParser());

// CSRF session cookie
app.use(csrfSessionMiddleware);

// Health check
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is running",
  });
});

// Authentication routes
app.use("/api/auth", authRouter);
app.use("/api/rank", rankRoutes);
app.use("/api/analysis", analysisRoutes);
app.use("/api/dashboard", dashboardRoutes);

// Global error handler (must remain last)
app.use(globalErrorHandler);

// Start server
const startServer = async () => {
  try {
    console.log("Connecting to MongoDB...");

    await connectDB();

    console.log("MongoDB connection successful!");
      // ✅ Start the rank tracking cron AFTER DB is connected
    startRankTrackingCron();

    const server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });

    let isShuttingDown = false;

    const shutdown = async (signal) => {
      if (isShuttingDown) return;

      isShuttingDown = true;

      console.log(`Received ${signal}. Shutting down...`);

      const forceExit = setTimeout(() => {
        console.error("Shutdown timed out. Forcing exit...");
        process.exit(1);
      }, 10000);

      forceExit.unref();

      server.close(async (error) => {
        try {
          if (error) throw error;

          console.log("HTTP server closed.");

          await mongoose.connection.close();

          console.log("MongoDB connection closed.");

          clearTimeout(forceExit);

          process.exit(0);
        } catch (error) {
          console.error("Shutdown failed:", error);
          process.exit(1);
        }
      });
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));

    server.on("error", (error) => {
      console.error("HTTP Server Error:", error);
      process.exit(1);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();
