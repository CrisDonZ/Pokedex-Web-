import mongoose from "mongoose";

// Correos enviados por día (_id: "2025-01-31")
const mailCounterSchema = new mongoose.Schema({
    _id: String,
    count: {
        type: Number,
        default: 0,
    },
    createdAt: {
        type: Date,
        default: Date.now,
        expires: "2d",
    },
});

export default mongoose.model("MailCounter", mailCounterSchema);
