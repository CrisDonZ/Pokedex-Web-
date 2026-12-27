import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { clearPending, readPending } from "../api/pending.js";
import ResendVerification from "../components/ResendVerification.jsx";
import logo from "../assets/logo.png";

const STATUS = {
  sent: "Te hemos enviado un código de 4 dígitos. Caduca en 10 minutos.",
  cooldown: "Hace un momento te enviamos un código de 4 dígitos. Usa ese mismo.",
  limit: "Hoy no podemos enviarte más códigos. Inténtalo mañana desde el inicio de sesión.",
  failed: "Tu cuenta está creada, pero no pudimos enviarte el código. Pide otro aquí abajo.",
  unconfirmed: "Tu cuenta está creada, pero no sabemos si el correo ha salido. Si el código no llega en un minuto, pide otro.",
  login: "Tu correo está sin verificar. Escribe el código que te enviamos o pide uno nuevo.",
};

function VerifyCodePage() {
  const { verifyEmail } = useAuth();
  const navigate = useNavigate();
  const [pending] = useState(readPending);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    setError("");
    const failure = await verifyEmail({ email: pending.email, code });
    setSending(false);
    if (failure) {
      setError(failure);
      setCode("");
      return;
    }
    clearPending();
    navigate("/");
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        {error && <div role="alert" className="bg-red-500 text-white text-center p-2 rounded-xl mb-3 text-sm">{error}</div>}
        <div className="card-header">
          <Link to="/">
            <img src={logo} alt="Pokédex Web" className="logo" />
          </Link>
          <h1 className="title">Verifica tu correo</h1>
          {pending ? (
            <>
              <p className="p"><strong className="break-all">{pending.email}</strong></p>
              <p className="p mt-2">{STATUS[pending.status]}</p>
              <p className="p mt-2">¿No lo encuentras? Mira en la carpeta de spam.</p>
            </>
          ) : <p className="p">Inicia sesión con tu correo y contraseña para escribir el código.</p>}
        </div>

        {pending && (
          <>
            <form onSubmit={onSubmit}>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                // Sin maxLength: recortaría un código pegado con espacios antes de limpiarlo
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
                className="auth-input text-center font-bold tracking-widest"
                placeholder="Código de 4 dígitos"
                aria-label="Código de 4 dígitos"
              />
              <button className="buttonR" type="submit" disabled={sending || code.length !== 4}>
                {sending ? "Verificando..." : "Verificar"}
              </button>
              {sending && <p className="p text-center mb-3">Si el servidor estaba inactivo, puede tardar hasta un minuto.</p>}
            </form>
            <div className="border-t border-zinc-200 mt-2 mb-2">
              <ResendVerification email={pending.email} initialWaitUntil={pending.waitUntil} />
            </div>
          </>
        )}
        <p className="text-center text-sm text-zinc-500">
          <Link to="/login" className="font-semibold text-[var(--poke-red)] hover:underline">Iniciar sesión</Link>
          {" · "}
          <Link to="/register" className="font-semibold text-[var(--poke-red)] hover:underline">Registrarse de nuevo</Link>
        </p>
      </div>
    </div>
  );
}

export default VerifyCodePage;
