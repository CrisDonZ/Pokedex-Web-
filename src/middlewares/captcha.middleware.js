import { TURNSTILE_HOSTNAMES, TURNSTILE_SECRET_KEY, TURNSTILE_VERIFY_URL, captchaEnabled } from "../config.js";

const TIMEOUT_MS = 5000;
// Estos códigos indican un fallo nuestro o de Cloudflare, no del visitante
const SERVICE_ERRORS = ["missing-input-secret", "invalid-input-secret", "bad-request", "internal-error"];

const rejected = (res) => res.status(400).json({ message: "La verificación de seguridad no es válida o ha caducado. Inténtalo de nuevo" });
const unavailable = (res, reason) => {
    console.error("Turnstile unavailable:", reason);
    return res.status(503).json({ message: "No se pudo comprobar la verificación de seguridad. Inténtalo en unos minutos" });
};

// Valida el token de Turnstile antes de tocar la base o enviar correo. Sin claves configuradas, no hace nada.
export const captchaRequired = async (req, res, next) => {
    if (!captchaEnabled) return next();

    const { captchaToken } = req.body;
    if (typeof captchaToken !== "string" || !captchaToken) {
        return res.status(400).json({ message: "Completa la verificación de seguridad" });
    }
    if (captchaToken.length > 2048) return rejected(res);

    let result;
    try {
        const response = await fetch(TURNSTILE_VERIFY_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: AbortSignal.timeout(TIMEOUT_MS),
            body: JSON.stringify({ secret: TURNSTILE_SECRET_KEY, response: captchaToken }),
        });
        if (response.status >= 500) return unavailable(res, `HTTP ${response.status}`);
        result = await response.json();
    } catch (error) {
        return unavailable(res, error.cause?.code ?? error.name);
    }

    if (result?.success !== true) {
        const codes = result?.["error-codes"];
        if (!Array.isArray(codes) || codes.length === 0) return unavailable(res, "unexpected response");
        if (codes.some(code => SERVICE_ERRORS.includes(code))) return unavailable(res, codes.join(", "));
        return rejected(res);
    }
    if (TURNSTILE_HOSTNAMES.length > 0 && !TURNSTILE_HOSTNAMES.includes(result.hostname)) {
        console.error("Turnstile hostname not allowed:", result.hostname);
        return rejected(res);
    }
    next();
};
