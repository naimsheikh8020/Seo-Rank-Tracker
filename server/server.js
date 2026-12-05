import express from "express";
import cors from "cors";
import "dotenv/config";
import connectDB from "./config/db.js";
import mongoose from "mongoose";

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("Server is running");
});


const startServer = async () => {
  try {
    // STEP 1: Connect to MongoDB
    console.log("Connecting to MongoDB...");

    await connectDB();

    console.log("MongoDB connection successful!");

    // STEP 2: Start the Express HTTP server
    const server = app.listen(port, () => {
      console.log(`Server running on PORT ${port}`);
    });

    // STEP 3: Listen for server errors
    server.on("error", (error) => {
      console.error("HTTP Server Error:", error);
      process.exit(1);
    });

    // STEP 4: Create a graceful shutdown function
    const shutdown = async (signal) => {
      console.log(`Received ${signal}. Shutting down...`);

      // Force shutdown if graceful shutdown takes too long
      const forceExit = setTimeout(() => {
        console.error("Shutdown timed out. Forcing exit...");
        process.exit(1);
      }, 10000);

      forceExit.unref();

      // Stop accepting new HTTP requests
      server.close(async (error) => {
        try {
          if (error) {
            throw error;
          }

          console.log("HTTP server closed.");

          // Close MongoDB connection
          await mongoose.connection.close();

          console.log("MongoDB connection closed.");

          // Cancel the fallback shutdown timer
          clearTimeout(forceExit);

          // Exit successfully
          process.exit(0);
        } catch (error) {
          console.error("Shutdown failed:", error);
          process.exit(1);
        }
      });
    };

    // STEP 5: Listen for termination signals
    process.on("SIGTERM", () => {
      shutdown("SIGTERM");
    });

    process.on("SIGINT", () => {
      shutdown("SIGINT");
    });

  } catch (error) {
    // STEP 6: Handle startup errors
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

// STEP 7: Execute the function
startServer();
