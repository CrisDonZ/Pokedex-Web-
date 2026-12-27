// Registro pendiente de verificar: { email, status, waitUntil }. En sessionStorage para que la pantalla
// del código siga funcionando al recargar la página.
const KEY = "pendingVerification";
const WAIT_MS = 60000;

export const readPending = () => {
    try {
        return JSON.parse(sessionStorage.getItem(KEY));
    } catch {
        return null;
    }
};

const write = (pending) => {
    sessionStorage.setItem(KEY, JSON.stringify(pending));
    return pending;
};

// status: "sent", "cooldown", "limit" o "failed" al registrarse; "login" si viene del inicio de sesión.
// retryAfter: segundos que el servidor hará esperar antes de enviar otro código.
export const savePending = (email, status, retryAfter = 0) =>
    write({
        email,
        // Un envío fallido que además obliga a esperar es uno sin respuesta: el correo pudo salir
        status: status === "failed" && retryAfter > 0 ? "unconfirmed" : status,
        waitUntil: Date.now() + retryAfter * 1000,
    });

export const startWait = () => write({ ...readPending(), waitUntil: Date.now() + WAIT_MS }).waitUntil;

export const clearPending = () => sessionStorage.removeItem(KEY);
