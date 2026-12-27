import { createHash } from "node:crypto";
import jwt from "jsonwebtoken";
import RevokedToken from "../models/revokedToken.model.js";
import { TOKEN_SECRET } from "../config.js";

const MARGIN_MS = 60 * 1000; // Por si el reloj de Mongo va adelantado

const decode = (token) => {
    try {
        return jwt.verify(token, TOKEN_SECRET);
    } catch {
        return null;
    }
};

// Identifica el token por la parte firmada (cabecera y datos)
const tokenId = (token) => createHash("sha256").update(token.slice(0, token.lastIndexOf("."))).digest("hex");

// Única comprobación de sesión: devuelve los datos del token, o null si no es válido o se cerró la sesión.
// Si la base falla lanza el error, para que nadie pase sin comprobar.
export const getSession = async (token) => {
    const payload = decode(token);
    if (!payload || await RevokedToken.exists({ _id: tokenId(token) })) return null;
    return payload;
};

export const revokeSession = async (token) => {
    const payload = decode(token);
    if (!payload) return;
    await RevokedToken.updateOne(
        { _id: tokenId(token) },
        { expiresAt: new Date(payload.exp * 1000 + MARGIN_MS) },
        { upsert: true }
    );
};
