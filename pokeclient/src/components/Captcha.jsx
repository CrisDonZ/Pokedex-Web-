import { useEffect, useRef, useState } from "react";
import { configRequest } from "../api/auth.js";

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let configPromise;
let scriptPromise;

// Si la configuración no llega, se vuelve a pedir en el siguiente intento
const loadConfig = () => {
    configPromise ??= configRequest().then(res => res.data).catch(() => {
        configPromise = undefined;
        return {};
    });
    return configPromise;
};

const loadScript = () => {
    scriptPromise ??= new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = SCRIPT_URL;
        script.async = true;
        script.onload = () => resolve(window.turnstile);
        script.onerror = () => {
            script.remove();
            scriptPromise = undefined;
            reject(new Error("Turnstile no disponible"));
        };
        document.head.appendChild(script);
    });
    return scriptPromise;
};

// Llama a onChange con el token resuelto, "" si el servidor no pide captcha o null mientras falte.
// Cada token vale una sola vez: para pedir otro, cambia la prop "key" y el widget se crea de nuevo.
function Captcha({ onChange }) {
    const container = useRef(null);
    const [status, setStatus] = useState("loading");

    useEffect(() => {
        let cancelled = false;
        let turnstile, widgetId;

        const start = async () => {
            const { turnstileSiteKey } = await loadConfig();
            if (cancelled) return;
            if (!turnstileSiteKey) {
                setStatus("ready");
                onChange("");
                return;
            }
            try {
                turnstile = await loadScript();
                if (cancelled) return;
                setStatus("waiting");
                widgetId = turnstile.render(container.current, {
                    sitekey: turnstileSiteKey,
                    language: "es",
                    // "flexible" necesita 300 px: en móviles no cabe dentro de la tarjeta
                    size: container.current.offsetWidth < 300 ? "compact" : "flexible",
                    callback: (token) => { setStatus("ready"); onChange(token); },
                    "expired-callback": () => { setStatus("waiting"); onChange(null); },
                    "timeout-callback": () => { setStatus("waiting"); onChange(null); },
                    "error-callback": () => { setStatus("error"); onChange(null); return true; },
                });
            } catch {
                if (!cancelled) setStatus("error");
            }
        };
        start();

        return () => {
            cancelled = true;
            if (widgetId) turnstile.remove(widgetId);
        };
    }, [onChange]);

    return (
        <div className="mt-3">
            {status === "loading" && <p className="p text-center">Conectando con el servidor... Si estaba inactivo, puede tardar hasta un minuto.</p>}
            {status === "waiting" && <p className="p text-center mb-2">Esperando la verificación de seguridad...</p>}
            {status === "error" && <p className="auth-error">No se pudo cargar la verificación de seguridad. Desactiva el bloqueador de anuncios y recarga la página.</p>}
            <div ref={container} className="text-center" />
        </div>
    );
}

export default Captcha;
