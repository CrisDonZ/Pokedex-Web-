import { createContext, useContext, useState, useEffect, useRef, useCallback } from "react";
import { registerRequest, loginRequest, verifyTokenRequest, logoutRequest, verifyEmailRequest } from "../api/auth.js";
import { parseErrors } from "../api/errors.js";
import { rememberSession } from "../api/sessionHint.js";

const CHECK_INTERVAL_MS = 300000;
const MAX_RETRY_MS = 30000;

export const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);
    if(!context) throw new Error("useAuth must be used within an AuthProvider")
    return context;
}

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [errors, setErrors] = useState([]);
    const [loading, setLoading] = useState(true); // true hasta saber si hay sesión
    const [offline, setOffline] = useState(false); // El servidor no responde y se está reintentando
    const changes = useRef(0); // Cuenta los inicios y cierres de sesión

    const setSession = useCallback((userData) => {
        changes.current++;
        rememberSession(Boolean(userData));
        setUser(userData);
        setIsAuthenticated(Boolean(userData));
        setLoading(false);
        setOffline(false);
    }, []);

    // Pregunta al servidor si hay sesión. Solo un 401 la cierra: si no se puede saber (sin red, 5xx o
    // servidor despertando) la deja como está y devuelve false.
    const checkSession = useCallback(async () => {
        const before = changes.current;
        let userData = null;
        try {
            const res = await verifyTokenRequest();
            if (!res.data?.id) return false;
            userData = res.data;
        } catch (error) {
            if (error.response?.status !== 401) return false;
        }
        // Si mientras tanto se inició o cerró sesión, esta respuesta ya es antigua
        if (before === changes.current) setSession(userData);
        return true;
    }, [setSession]);

    // Devuelve los datos de la verificación si falta confirmar el correo: en ese caso no hay sesión
    const signup = async (userData) => {
        try {
            const res = await registerRequest(userData);
            if (res.data.verificationRequired) return res.data;
            setSession(res.data);
        } catch (error) {
            console.error('Signup error:', error);
            setErrors(parseErrors(error, 'Error en el registro'));
        }
    }

    // Devuelve los datos de la verificación si la contraseña es correcta pero falta confirmar el correo
    const signIn = async (userData) => {
        try {
            const res = await loginRequest(userData);
            setSession(res.data);
        } catch (error) {
            if (error.response?.data?.code === 'EMAIL_NOT_VERIFIED') return error.response.data;
            console.error('Login error:', error);
            setErrors(parseErrors(error, 'Error en el login'));
        }
    }

    // Activa la cuenta e inicia sesión. Devuelve el mensaje de error, o null si fue bien
    const verifyEmail = async (data) => {
        try {
            const res = await verifyEmailRequest(data);
            setSession(res.data);
            return null;
        } catch (error) {
            return parseErrors(error, 'No se pudo activar la cuenta. Inténtalo de nuevo').join('. ');
        }
    }

    // Devuelve un mensaje si no se pudo salir: la cookie solo la puede borrar el servidor
    const logout = async () => {
        try {
            await logoutRequest();
            setSession(null);
            setErrors([]);
            return null;
        } catch (error) {
            console.error('Logout error:', error);
            if (error.response?.data?.code !== 'SESSION_NOT_REVOKED') return 'No se pudo cerrar la sesión. Inténtalo de nuevo';
            // Este navegador ya no tiene la cookie: el aviso se ve en la página de inicio de sesión
            setSession(null);
            setErrors([error.response.data.message]);
            return null;
        }
    };

    // Al cargar la app, reintenta hasta que el servidor conteste
    useEffect(() => {
        let cancelled = false;
        let timer;

        const check = async (wait) => {
            const answered = await checkSession();
            if (answered || cancelled) return;
            setOffline(true);
            timer = setTimeout(() => check(Math.min(wait * 2, MAX_RETRY_MS)), wait);
        };
        check(2000);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [checkSession]);

    // Comprueba cada 5 minutos si la sesión ha caducado
    useEffect(() => {
        if (!isAuthenticated) return;
        const interval = setInterval(checkSession, CHECK_INTERVAL_MS);
        return () => clearInterval(interval);
    }, [isAuthenticated, checkSession]);

    useEffect(() => {
        if (errors.length > 0) {
            const timer = setTimeout(() => {
                setErrors([]);
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [errors]);

    return (
        <AuthContext.Provider value={{
            signup,
            signIn,
            verifyEmail,
            logout,
            loading,
            offline,
            user,
            isAuthenticated,
            errors
        }}>
            {children}
        </AuthContext.Provider>
    );
}
