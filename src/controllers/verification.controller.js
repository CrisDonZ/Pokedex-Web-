import User from "../models/users.model.js";
import { createAccessToken } from "../libs/jwt.js";
import { MAX_ATTEMPTS, clearRegistrantCookie, findPending, hashCode, isRegistrant, safeEqual, sendVerification } from "../libs/verification.js";
import { TURNSTILE_SITE_KEY, captchaEnabled, cookieOptions, mailEnabled } from "../config.js";

// Configuración pública para el frontend. Nada secreto aquí.
export const getConfig = (req, res) => {
    res.json({ turnstileSiteKey: captchaEnabled ? TURNSTILE_SITE_KEY : null });
};

// Sin correo configurado, estas rutas no existen
export const mailRequired = (req, res, next) => mailEnabled ? next() : next("route");

// Activa la cuenta con el código del correo y abre la sesión
export const verifyEmail = async (req, res) => {
    const { email, code } = req.body;
    // La misma respuesta en todos los casos: no revela si el correo existe
    const rejected = () => res.status(400).json({
        message: "El código no es válido o ha caducado. Tras 5 intentos fallidos hay que pedir otro",
    });

    const pending = await findPending(email);
    if (!pending || !isRegistrant(req, pending)) return rejected();

    // El intento se cuenta antes de comparar y en una sola operación: las peticiones simultáneas no
    // pasan del máximo. La contraseña en el filtro descarta un registro que se acabe de sustituir.
    const current = { _id: pending._id, emailVerified: false, password: pending.password };
    const attempt = await User.findOneAndUpdate(
        { ...current, verifyExpires: { $gt: new Date() }, verifyAttempts: { $lt: MAX_ATTEMPTS } },
        { $inc: { verifyAttempts: 1 } },
        { new: true }
    ).select("+verifyCode");
    if (!attempt || !safeEqual(attempt.verifyCode, hashCode(pending._id, code))) return rejected();

    const user = await User.findOneAndUpdate(
        { ...current, verifyCode: attempt.verifyCode },
        { $set: { emailVerified: true }, $unset: { verifyCode: 1, verifyExpires: 1, verifyAttempts: 1, verifySends: 1 } },
        { new: true }
    );
    if (!user) return rejected();

    clearRegistrantCookie(res);
    res.cookie("token", await createAccessToken({ id: user._id }), cookieOptions);
    res.json({
        id: user._id,
        username: user.username,
        email: user.email,
        createdAt: user.createdAt,
    });
};

export const resendVerification = async (req, res) => {
    const user = await findPending(req.body.email);

    // Misma respuesta siempre y sin esperar al envío: ni el texto ni el tiempo revelan si la cuenta existe
    res.json({ message: "Si hay una cuenta pendiente con ese correo, recibirás un código en unos minutos. Se pueden pedir 5 cada 24 horas" });

    if (user) sendVerification(user._id).catch(error => console.error("Resend failed:", error.name));
};
