import mongoose from "mongoose";
import dns from "dns";

// Fix Node.js DNS resolution for MongoDB Atlas SRV records
dns.setServers(["1.1.1.1", "1.0.0.1"]);

const connectDB = async (): Promise<void> => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing from environment variables");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    console.log("MongoDB connected successfully!");
  } catch (error) {
    console.error("MongoDB connection failed:", error);
    process.exit(1);
  }
};

export default connectDB;