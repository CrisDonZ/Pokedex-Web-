import { BrowserRouter, Navigate, Routes, Route} from "react-router-dom";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import Pokedex from "./pages/home/layout/Pokedex.jsx";
import HomePage from "./pages/Inicio/HomePage.jsx";
import UserPage from "./pages/userPage/UserPage.jsx";
import VerifyCodePage from "./pages/VerifyCodePage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import ProtectedRoute from "./ProtectedRoute.jsx";

function App () {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage/>} />
          <Route path="/Login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage/>} />
          <Route path="/verify-email" element={<VerifyCodePage/>} />
          <Route path="/pokedex" element={<Pokedex/>} />

          <Route element={<ProtectedRoute/>}>
            <Route path="/favorite" element={<Navigate to="/userPage" replace />} />
            <Route path="/userPage" element={<UserPage/>} />
          </Route>

          <Route path="*" element={<NotFoundPage/>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
export default App;