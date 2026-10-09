import { createContext, useContext, useState, useEffect } from "react";
import { registerRequest, loginRequest, verifyTokenRequest, logoutRequest } from "../api/auth.js";
import Cookies from "js-cookie";

export const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);
    if(!context) throw new Error("useAuth must be used within an AuthProvider")
    return context;
}

// Normaliza los errores del backend: zod devuelve un array, el resto { message }
const parseErrors = (error, fallback) => {
    const data = error.response?.data;
    if (Array.isArray(data)) return data;
    if (data?.message) return [data.message];
    return [fallback];
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [errors, setErrors] = useState([]);
    const [loading, setLoading] = useState(true);

    const clearSession = () => {
        Cookies.remove('token');
        setUser(null);
        setIsAuthenticated(false);
    };

    const signup = async (userData) => {
        try {
            const res = await registerRequest(userData);
            setUser(res.data);
            setIsAuthenticated(true);
        } catch (error) {
            console.error('Signup error:', error);
            setErrors(parseErrors(error, 'Error en el registro'));
        }
    }

    const signIn = async (userData) => {
        try {
            const res = await loginRequest(userData);
            setUser(res.data);
            setIsAuthenticated(true);
        } catch (error) {
            console.error('Login error:', error);
            setErrors(parseErrors(error, 'Error en el login'));
        }
    }

    const logout = async () => {
        try {
            await logoutRequest();
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            clearSession();
            setErrors([]);
        }
    };

    // Al cargar la app, el servidor decide si la cookie sigue siendo válida
    useEffect(() => {
        const checkAuth = async () => {
            if (!Cookies.get('token')) {
                setLoading(false);
                return;
            }
            try {
                const res = await verifyTokenRequest();
                setUser(res.data);
                setIsAuthenticated(true);
            } catch {
                clearSession();
            } finally {
                setLoading(false);
            }
        };

        checkAuth();
    }, []);

    // Verificar token cada 5 minutos para detectar sesiones expiradas
    useEffect(() => {
        if (!isAuthenticated) return;
        const interval = setInterval(async () => {
            try {
                await verifyTokenRequest();
            } catch {
                console.log('Session expired, logging out...');
                clearSession();
            }
        }, 300000);

        return () => clearInterval(interval);
    }, [isAuthenticated]);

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
            logout,
            loading,
            user,
            isAuthenticated,
            errors
        }}>
            {children}
        </AuthContext.Provider>
    );
}
