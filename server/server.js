
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import "dotenv/config";
import mongoose from "mongoose";
import helmet from "helmet";

import connectDB from "./config/db.js";
import authRouter from "./routes/auth.route.js";
import globalErrorHandler from "./middleware/error.middleware.js";

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "X-CSRF-Token"],
  })
);
app.use(express.json());
app.use(cookieParser());
app.use(helmet());
// Health check
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is running",
  });
});

// Authentication routes
app.use("/api/auth", authRouter);

// Global error handler
app.use(globalErrorHandler);

// Start server
const startServer = async () => {
  try {
    console.log("Connecting to MongoDB...");

    await connectDB();

    console.log("MongoDB connection successful!");

    const server = app.listen(PORT, () => {
      console.log(`Server running on PORT ${PORT}`);
    });

    // HTTP server errors
    server.on("error", (error) => {
      console.error("HTTP Server Error:", error);
      process.exit(1);
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      console.log(`Received ${signal}. Shutting down...`);

      const forceExit = setTimeout(() => {
        console.error("Shutdown timed out. Forcing exit...");
        process.exit(1);
      }, 10000);

      forceExit.unref();

      server.close(async (error) => {
        try {
          if (error) {
            throw error;
          }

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

    // Termination signals
    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));

  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

// Initialize application
startServer();
