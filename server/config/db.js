import mongoose from "mongoose";

const connectDB = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing in environment variables");
    }

    mongoose.connection.on("connected", () => {
      console.log(`MongoDB Connected: ${mongoose.connection.host}`);
    });

    mongoose.connection.on("disconnected", () => {
      console.warn("MongoDB disconnected. Attempting to reconnect...");
    });

    mongoose.connection.on("error", (err) => {
      console.error("MongoDB Runtime Error:", err.message);
    });

    await mongoose.connect(process.env.MONGODB_URI, {
      maxPoolSize: 50,               // Adjust: 25 for Shared Hosting, 50-100 for Cloud/VPS
      minPoolSize: 5,                // Keeps 5 warm connections ready for sudden traffic
      serverSelectionTimeoutMS: 5000,// Fail fast (5s) if Atlas is unreachable
      socketTimeoutMS: 45000,        // Close hung sockets after 45s
    });
  } catch (error) {
    console.error("Initial MongoDB Connection Failed:", error.message);
    process.exit(1); // Exit so Hostinger/PM2 automatically restarts the app
  }
};

export default connectDB;