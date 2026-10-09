import axios from "axios";

// Por defecto usa "/api" (mismo origen: Nginx en Docker o el proxy de Vite en desarrollo).
// Para apuntar a otro backend, define VITE_API_URL al construir (p. ej. https://mi-backend.com/api).
const backendURL = import.meta.env.VITE_API_URL || "/api";

const instance = axios.create({
    baseURL: backendURL,
    withCredentials: true,
});

export default instance;
