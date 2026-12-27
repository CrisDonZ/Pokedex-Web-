// Limita los intentos fallidos de login por email. Se guarda en memoria: vale para una sola instancia.
// Va por email y no por IP porque, tras los proxies, la IP llega en una cabecera que el cliente puede falsear.
const MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000;
const attempts = new Map();

setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of attempts) if (entry.resetAt <= now) attempts.delete(key);
}, WINDOW_MS).unref();

export const loginLimiter = (req, res, next) => {
    const key = req.body.email.toLowerCase();
    const now = Date.now();
    let entry = attempts.get(key);
    if (!entry || entry.resetAt <= now) {
        entry = { count: 0, resetAt: now + WINDOW_MS };
        attempts.set(key, entry);
    }

    if (entry.count >= MAX_ATTEMPTS) {
        const seconds = Math.ceil((entry.resetAt - now) / 1000);
        res.set("Retry-After", String(seconds));
        return res.status(429).json({ message: `Demasiados intentos. Prueba de nuevo en ${Math.ceil(seconds / 60)} min` });
    }

    // Se cuenta antes de comprobar la contraseña para que los intentos simultáneos también sumen
    entry.count++;
    res.on("finish", () => {
        if (res.statusCode === 200) attempts.delete(key);
        // Un fallo del servidor no es culpa del usuario, y con 403 la contraseña era correcta (falta verificar el correo)
        else if (res.statusCode >= 500 || res.statusCode === 403) entry.count--;
    });
    next();
};
