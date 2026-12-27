import { BREVO_API_KEY, BREVO_API_URL, MAIL_FROM } from "../config.js";

const TIMEOUT_MS = 8000;

const escapeHtml = (text) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// El nombre lo elige quien se registra, que puede no ser el dueño del correo: sin saltos de línea,
// recortado, y omitido si podría convertirse en un enlace dentro de un mensaje nuestro.
const greeting = (username) => {
    const name = username.replace(/\s+/g, " ").slice(0, 40);
    return /[.:/@]/.test(name) ? "Hola" : `Hola, ${name}`;
};

// Envía por la API HTTPS de Brevo (Render gratuito bloquea SMTP). Lanza un error si no se pudo enviar.
export const sendVerificationMail = async ({ username, email }, code) => {
    const hello = greeting(username);

    const response = await fetch(BREVO_API_URL, {
        method: "POST",
        headers: { "api-key": BREVO_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        body: JSON.stringify({
            sender: { name: "Pokédex Web", email: MAIL_FROM },
            to: [{ email }],
            subject: "Tu código de verificación de Pokédex Web",
            textContent: `${hello}:

Tu código para activar la cuenta de Pokédex Web es:

${code}

Caduca en 10 minutos. No lo compartas con nadie. Si no te has registrado tú, ignora este mensaje.`,
            htmlContent: `<!DOCTYPE html>
<html lang="es"><body style="font-family:Arial,sans-serif;color:#1f2933;line-height:1.5">
<h1 style="font-size:22px">Confirma tu correo</h1>
<p>${escapeHtml(hello)}:</p>
<p>Tu código para activar la cuenta de Pokédex Web es:</p>
<p style="font-size:36px;font-weight:bold;letter-spacing:10px;color:#e3350d">${code}</p>
<p style="color:#6b7280;font-size:13px">Caduca en 10 minutos. No lo compartas con nadie. Si no te has registrado tú, ignora este mensaje.</p>
</body></html>`,
        }),
    });

    if (!response.ok) {
        const body = await response.json().catch(() => null);
        const error = new Error("Brevo rejected the email");
        error.detail = `HTTP ${response.status} ${body?.code ?? ""}`;
        throw error;
    }
};
