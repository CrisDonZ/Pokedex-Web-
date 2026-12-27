import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import User from "../models/users.model.js";
import MailCounter from "../models/mailCounter.model.js";
import { sendVerificationMail } from "./mail.js";
import { TOKEN_SECRET, cookieOptions } from "../config.js";

export const DAY_MS = 24 * 60 * 60 * 1000;
export const MAX_ATTEMPTS = 5; // Por código
const CODE_TTL_MS = 10 * 60 * 1000;
const COOLDOWN_MS = 60 * 1000;
const MAX_SENDS = 5; // Códigos por cuenta en 24 h
const MAX_PER_DAY = 250; // Correos en total al día: por debajo de los 300 gratuitos de Brevo

const hmac = (text) => createHmac("sha256", TOKEN_SECRET).update(text).digest("hex");

export const safeEqual = (a, b) =>
    typeof a === "string" && typeof b === "string" && a.length === b.length
    && timingSafeEqual(Buffer.from(a), Buffer.from(b));

// Con clave y ligado a la cuenta: un hash simple de 4 dígitos se revierte probando los 10.000 posibles
export const hashCode = (userId, code) => hmac(`code:${userId}:${code}`);

// Identifica al navegador que hizo el último registro o que acertó la contraseña. Sin ella, alguien
// podría registrar un correo ajeno con su propia clave y esperar a que la dueña active esa cuenta con
// el código que recibe. Cambia con la contraseña y no sirve como sesión.
const registrantKey = (user) => hmac(`registrant:${user._id}:${user.password}`);
const COOKIE = "pending";
const registrantCookie = { ...cookieOptions, httpOnly: true };
export const setRegistrantCookie = (res, user) =>
    res.cookie(COOKIE, registrantKey(user), { ...registrantCookie, maxAge: DAY_MS });
export const clearRegistrantCookie = (res) => res.clearCookie(COOKIE, registrantCookie);
export const isRegistrant = (req, user) => safeEqual(req.cookies[COOKIE], registrantKey(user));

// Sin distinguir mayúsculas, igual que el registro
export const findPending = (email) =>
    User.findOne({ emailKey: email.toLowerCase(), emailVerified: false });

// Segundos que faltan para poder enviar otro código a la cuenta
export const secondsUntilSend = async (userId) => {
    const user = await User.findById(userId).select("verifySends");
    const sends = user?.verifySends ?? [];
    if (sends.length === 0) return 0;
    const cooldownEnds = sends.at(-1).getTime() + COOLDOWN_MS;
    const limitEnds = sends.length >= MAX_SENDS ? sends[0].getTime() + DAY_MS : 0;
    return Math.max(0, Math.ceil((Math.max(cooldownEnds, limitEnds) - Date.now()) / 1000));
};

// Cuenta un correo del cupo diario. Va en la base porque Render reinicia el proceso a menudo.
const takeQuota = async (day) => {
    const filter = { _id: day, count: { $lt: MAX_PER_DAY } };
    const update = { $inc: { count: 1 } };
    try {
        await MailCounter.updateOne(filter, update, { upsert: true });
        return true;
    } catch (error) {
        if (error.code !== 11000) throw error;
        // El contador ya existía: o está lleno o lo acaba de crear otra petición
        const { modifiedCount } = await MailCounter.updateOne(filter, update);
        return modifiedCount === 1;
    }
};

// Envía un código nuevo. Devuelve "sent", "cooldown", "limit" o "failed".
export const sendVerification = async (userId) => {
    const now = new Date();

    // Reserva el envío en una sola operación: dos peticiones a la vez mandan un solo correo.
    // verifySends guarda los últimos MAX_SENDS; el más antiguo es el 0.
    const user = await User.findOneAndUpdate(
        {
            _id: userId,
            emailVerified: false,
            verifySends: { $not: { $elemMatch: { $gt: new Date(now - COOLDOWN_MS) } } },
            $or: [
                { [`verifySends.${MAX_SENDS - 1}`]: { $exists: false } },
                { "verifySends.0": { $lte: new Date(now - DAY_MS) } },
            ],
        },
        { $push: { verifySends: { $each: [now], $slice: -MAX_SENDS } } },
        { new: true }
    );
    if (!user) {
        const recent = await User.exists({ _id: userId, verifySends: { $elemMatch: { $gt: new Date(now - COOLDOWN_MS) } } });
        return recent ? "cooldown" : "limit";
    }
    const releaseSend = () => User.updateOne({ _id: userId }, { $pull: { verifySends: now } });

    const day = now.toISOString().slice(0, 10);
    if (!(await takeQuota(day))) {
        console.error("Daily verification email limit reached");
        await releaseSend();
        return "limit";
    }

    const code = String(randomInt(10000)).padStart(4, "0");
    let status = "sent";
    try {
        await sendVerificationMail(user, code);
    } catch (error) {
        // Solo el motivo: nunca la petición, que lleva la clave y el código
        console.error("Verification email failed:", error.detail ?? error.cause?.code ?? error.name);
        status = "failed";
        if (error.name !== "TimeoutError") {
            await releaseSend();
            await MailCounter.updateOne({ _id: day }, { $inc: { count: -1 } });
            return status;
        }
        // Si se agotó el tiempo, el correo pudo salir: el código vale y el envío cuenta
    }

    // El código se guarda, con intentos nuevos, solo cuando el envío ya está contado: provocar envíos
    // fallidos no da más intentos. Sustituye al anterior, que deja de valer.
    await User.updateOne({ _id: userId, emailVerified: false }, {
        verifyCode: hashCode(userId, code),
        verifyExpires: new Date(Date.now() + CODE_TTL_MS),
        verifyAttempts: 0,
    });
    return status;
};
