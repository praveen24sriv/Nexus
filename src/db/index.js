import mongoose from "mongoose";
import { DB_NAME } from "../constants.js";

export default async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGODB_URI, { dbName: DB_NAME, maxPoolSize: 10 });
    console.log("MongoDB connected");
  } catch (error) {
    console.error("MongoDB connection failed. Check MONGODB_URI and network access.", error.name);
    process.exit(1);
  }
}
