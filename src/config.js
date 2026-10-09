import "dotenv/config";

export const PORT = process.env.PORT || 5000;
export const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/pokedex";
export const TOKEN_SECRET = process.env.TOKEN_SECRET || "some secret key";
// Orígenes permitidos para CORS, separados por coma (solo necesario si el frontend está en otro dominio)
export const CORS_ORIGIN = (process.env.CORS_ORIGIN || "http://localhost:5173,http://localhost:8080")
    .split(",")
    .map(o => o.trim());
// true cuando frontend y backend están en dominios distintos sobre HTTPS (p. ej. Render)
export const CROSS_SITE_COOKIES = process.env.CROSS_SITE_COOKIES === "true";

export const cookieOptions = CROSS_SITE_COOKIES
    ? { sameSite: "none", secure: true, httpOnly: false }
    : { sameSite: "lax", secure: false, httpOnly: false };
