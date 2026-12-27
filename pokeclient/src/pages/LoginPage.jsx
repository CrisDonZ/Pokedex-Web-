import { useForm } from "react-hook-form";
import { useAuth } from "../context/AuthContext.jsx";
import { Link, useNavigate} from "react-router-dom";
import { useEffect } from "react";
import { FaArrowLeft } from "react-icons/fa";
import { savePending } from "../api/pending.js";
import logo from "../assets/logo.png";

function LoginPage() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();
  const { signIn, isAuthenticated, errors: signInErrors } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/");
    }
  }, [isAuthenticated, navigate]);

  const onSubmit = handleSubmit(async (data) => {
    const verification = await signIn(data);
    if (verification) {
      savePending(data.email, "login", verification.retryAfter);
      navigate("/verify-email");
    }
  });

  return (
    <div className="auth-page">
      <Link to="/" className="auth-back">
        <FaArrowLeft /> Volver al inicio
      </Link>

      <div className="auth-card">
        {signInErrors.map((error, i) => (
            <div className="bg-red-500 text-white text-center p-2 rounded-xl mb-3 text-sm" key={i}>
              {error}
            </div>
        ))}
        <div className="card-header">
          <Link to="/">
            <img src={logo} alt="Pokédex Web" className="logo" />
          </Link>
          <h1 className="title">¡Bienvenido!</h1>
          <p className="p">Inicia sesión en tu cuenta de Pokédex Web</p>
        </div>

        <form onSubmit={onSubmit}>
          <input
            type="email"
            {...register("email", { required: true})}
            className="auth-input"
            placeholder="Email"
          />
          {errors.email && <p className="auth-error">Introduce un email válido</p>}

          <input
            type="password"
            {...register("password", { required: true })}
            className="auth-input"
            placeholder="Contraseña"
          />
          {errors.password && <p className="auth-error">La contraseña es obligatoria</p>}

          <button className="buttonR" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Entrando..." : "Iniciar sesión"}
          </button>
          {isSubmitting && <p className="p text-center mb-3">Si el servidor estaba inactivo, puede tardar hasta un minuto.</p>}
        </form>
        <p className="text-center text-sm text-zinc-500">
            ¿No tienes cuenta? <Link to="/register" className="font-semibold text-[var(--poke-red)] hover:underline">Regístrate</Link>
        </p>
      </div>
    </div>
  );
}

export default LoginPage;
