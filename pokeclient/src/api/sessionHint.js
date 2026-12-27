// Recuerda si este navegador tenía sesión, solo para saber qué mostrar mientras responde el servidor.
// No da acceso a nada: la sesión va en una cookie que JavaScript no puede leer.
const KEY = "hadSession";

export const hadSession = () => {
    try {
        return localStorage.getItem(KEY) !== null;
    } catch {
        return false; // Almacenamiento bloqueado por el navegador
    }
};

export const rememberSession = (active) => {
    try {
        if (active) localStorage.setItem(KEY, "1");
        else localStorage.removeItem(KEY);
    } catch {
        // Sin almacenamiento solo se pierde la pista
    }
};
