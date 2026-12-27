import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    trim: true,
    unique: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
  },
  // Solo se cambia directamente en la base de datos; ningún endpoint lo modifica
  role: {
    type: String,
    enum: ["user", "admin"],
    default: "user",
  },
  // false solo mientras falta confirmar el correo; las cuentas sin este campo cuentan como verificadas
  emailVerified: Boolean,
  // Email en minúsculas de las cuentas creadas con verificación; las anteriores no lo tienen.
  // Su índice único se crea en registerPending
  emailKey: { type: String, select: false },
  // Código de verificación vigente: se guarda su HMAC, nunca el código
  verifyCode: { type: String, select: false },
  verifyExpires: { type: Date, select: false },
  verifyAttempts: { type: Number, select: false },
  // Fechas de los últimos envíos, para limitar cuántos códigos se piden
  verifySends: { type: [Date], default: undefined, select: false },
  favorites: {
    type: [
      {
        id: Number,
        name: String,
        image: String,
      }
    ],
    default: [] 
  }
  
},
{timestamps: true}
);

export default mongoose.model("User", userSchema);