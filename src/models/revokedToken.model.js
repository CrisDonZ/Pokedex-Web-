import mongoose from "mongoose";

// Tokens anulados al cerrar sesión. _id es un SHA-256, nunca el token; Mongo los borra cuando caducan
const revokedTokenSchema = new mongoose.Schema({
    _id: String,
    expiresAt: {
        type: Date,
        required: true,
        expires: 0,
    },
});

export default mongoose.model("RevokedToken", revokedTokenSchema);
