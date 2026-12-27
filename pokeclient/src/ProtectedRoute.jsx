import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import PokeLoader from "./components/PokeLoader.jsx";

function ProtectedRoute() {
    const { loading, offline, isAuthenticated } = useAuth();

    if (loading) {
        return <PokeLoader text={offline ? "El servidor no responde. Reintentando..." : "Verificando tu sesión..."} fullScreen />;
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
}

export default ProtectedRoute;
