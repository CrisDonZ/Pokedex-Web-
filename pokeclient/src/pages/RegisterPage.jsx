import {useForm} from "react-hook-form"
import { useAuth } from "../context/AuthContext.jsx";
import  {useEffect, useState} from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaArrowLeft } from "react-icons/fa";
import { savePending } from "../api/pending.js";
import Captcha from "../components/Captcha.jsx";
import logo from "../assets/logo.png";

function RegisterPage () {
    const {register, handleSubmit, formState:{errors, isSubmitting}} = useForm();
    const {signup, isAuthenticated, errors: registerErrors = []} = useAuth()
    const navigate = useNavigate()
    const [captcha, setCaptcha] = useState(null)
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        if(isAuthenticated) {
            navigate("/")
        }
    }, [isAuthenticated, navigate]);

    const onSubmit = handleSubmit(async values => {
        const verification = await signup({...values, captchaToken: captcha});
        if(verification) {
            savePending(verification.email, verification.emailStatus, verification.retryAfter);
            navigate("/verify-email");
            return;
        }
        // El token del captcha ya se gastó: hace falta otro para reintentar
        setCaptcha(null);
        setAttempt(n => n + 1);
    });

  return (
    <div className="auth-page">
      <Link to="/" className="auth-back">
        <FaArrowLeft /> Volver al inicio
      </Link>

      <div className="auth-card">
        {
          registerErrors.map((error, i) => (
              <div className="bg-red-500 text-white text-center p-2 rounded-xl mb-3 text-sm" key={i}>
                {error}
              </div>
          ))
        }
        <div className="card-header">
          <Link to="/">
            <img src={logo} alt="Pokédex Web" className="logo" />
          </Link>
          <h1 className="title">Crea tu cuenta</h1>
          <p className="p">Guarda tus Pokémon favoritos</p>
        </div>

          <form onSubmit={onSubmit}>
              <input type="text" {...register("username", {required: true, minLength: 3})}
              className="auth-input" placeholder="Nombre de usuario"/>
              {errors.username && <p className="auth-error">El nombre de usuario debe tener al menos 3 caracteres</p>}

              <input type="email" {...register("email", {required:true})}
              className="auth-input" placeholder="Email"/>
              {errors.email && <p className="auth-error">El email es obligatorio</p>}

              <input type="password" {...register("password", {required:true, minLength: 6})}
              className="auth-input" placeholder="Contraseña"/>
              {errors.password && <p className="auth-error">La contraseña debe tener al menos 6 caracteres</p>}

              <Captcha key={attempt} onChange={setCaptcha} />

              <button className="buttonR" type="submit" disabled={isSubmitting || captcha === null}>
                {isSubmitting ? "Creando cuenta..." : "Registrarse"}
              </button>
              {isSubmitting && <p className="p text-center mb-3">Si el servidor estaba inactivo, puede tardar hasta un minuto.</p>}
          </form>
          <p className="text-center text-sm text-zinc-500">
            ¿Ya tienes cuenta? <Link to="/login" className="font-semibold text-[var(--poke-red)] hover:underline">Inicia sesión</Link>
          </p>
      </div>
    </div>
  );
}

export default RegisterPage;
