import mongoose from "mongoose";
import { MONGO_URI } from "./config.js";

export const connectDB = async (retries = 10) => {
    for (let attempt = 1; attempt <= retries; attempt++) {
        try {
            await mongoose.connect(MONGO_URI);
            console.log("Database connected");
            return;
        } catch (error) {
            console.log(`Database connection failed (attempt ${attempt}/${retries}): ${error.message}`);
            await new Promise(resolve => setTimeout(resolve, 3000));
        }
    }
    console.log("Could not connect to the database");
    process.exit(1);
};
