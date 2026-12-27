import { useEffect, useState } from "react";
import { resendVerificationRequest } from "../api/auth.js";
import { parseErrors } from "../api/errors.js";
import { startWait } from "../api/pending.js";
import Captcha from "./Captcha.jsx";

const secondsUntil = (time) => Math.max(0, Math.ceil((time - Date.now()) / 1000));

const formatWait = (s) => s < 120 ? `${s} s` : s < 7200 ? `${Math.ceil(s / 60)} min` : `${Math.ceil(s / 3600)} h`;

// Pide otro código, con cuenta atrás entre envíos
function ResendVerification({ email, initialWaitUntil }) {
    const [waitUntil, setWaitUntil] = useState(initialWaitUntil);
    const [seconds, setSeconds] = useState(() => secondsUntil(initialWaitUntil));
    const [captcha, setCaptcha] = useState(null);
    const [attempt, setAttempt] = useState(0);
    const [sending, setSending] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        setSeconds(secondsUntil(waitUntil));
        const timer = setInterval(() => {
            const left = secondsUntil(waitUntil);
            setSeconds(left);
            if (left === 0) clearInterval(timer);
        }, 1000);
        return () => clearInterval(timer);
    }, [waitUntil]);

    const onSubmit = async (e) => {
        e.preventDefault();
        setSending(true);
        setMessage("");
        setError("");
        try {
            const res = await resendVerificationRequest({ email, captchaToken: captcha });
            setMessage(res.data.message);
            setWaitUntil(startWait());
        } catch (err) {
            setError(parseErrors(err, "No se pudo pedir el código").join(". "));
        } finally {
            // El token del captcha ya se gastó
            setSending(false);
            setCaptcha(null);
            setAttempt(n => n + 1);
        }
    };

    return (
        <form onSubmit={onSubmit}>
            <div aria-live="polite">
                {message && <p className="p text-center mt-3">{message}</p>}
                {error && <p className="auth-error text-center mt-3">{error}</p>}
            </div>
            {/* Durante la espera no hace falta captcha, y su token caducaría */}
            {seconds === 0 && <Captcha key={attempt} onChange={setCaptcha} />}
            <button className="w-full p-3 text-sm font-semibold text-[var(--poke-red)] hover:underline disabled:text-zinc-500 disabled:no-underline"
                type="submit" disabled={sending || seconds > 0 || captcha === null}>
                {sending ? "Enviando..." : seconds > 0 ? `Enviar otro código (${formatWait(seconds)})` : "Enviar otro código"}
            </button>
        </form>
    );
}

export default ResendVerification;
