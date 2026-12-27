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

// Las cookies solo viajan por HTTPS salvo que se desactive para servir por http (Docker o desarrollo local)
const COOKIE_SECURE = process.env.COOKIE_SECURE !== "false";

export const cookieOptions = CROSS_SITE_COOKIES
    ? { sameSite: "none", secure: true, httpOnly: true }
    : { sameSite: "lax", secure: COOKIE_SECURE, httpOnly: true };

// Correo de verificación (opcional): solo se activa si están las dos variables
export const BREVO_API_KEY = process.env.BREVO_API_KEY?.trim();
export const MAIL_FROM = process.env.MAIL_FROM?.trim();
export const mailEnabled = Boolean(BREVO_API_KEY && MAIL_FROM);

// Captcha de Cloudflare Turnstile (opcional): solo se activa si están las dos claves
export const TURNSTILE_SITE_KEY = process.env.TURNSTILE_SITE_KEY?.trim();
export const TURNSTILE_SECRET_KEY = process.env.TURNSTILE_SECRET_KEY?.trim();
export const captchaEnabled = Boolean(TURNSTILE_SITE_KEY && TURNSTILE_SECRET_KEY);
// Dominios de los frontends donde se puede resolver el captcha, separados por coma
export const TURNSTILE_HOSTNAMES = (process.env.TURNSTILE_HOSTNAMES || "")
    .split(",")
    .map(h => h.trim())
    .filter(Boolean);

// Solo para pruebas con servidores simulados
export const BREVO_API_URL = process.env.BREVO_API_URL || "https://api.brevo.com/v3/smtp/email";
export const TURNSTILE_VERIFY_URL = process.env.TURNSTILE_VERIFY_URL || "https://challenges.cloudflare.com/turnstile/v0/siteverify";

// Una configuración a medias se desactiva: mejor que quede avisado al arrancar
if (!mailEnabled && (BREVO_API_KEY || MAIL_FROM)) {
    console.warn("Email verification disabled: set BREVO_API_KEY and MAIL_FROM");
}
if (!captchaEnabled && (TURNSTILE_SITE_KEY || TURNSTILE_SECRET_KEY)) {
    console.warn("Captcha disabled: set TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY");
}
if (captchaEnabled && TURNSTILE_HOSTNAMES.length === 0) {
    console.warn("Captcha hostname is not checked: set TURNSTILE_HOSTNAMES");
}
