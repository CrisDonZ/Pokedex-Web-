import { Link } from "react-router-dom";
import logo from "../assets/logo.png";

function NotFoundPage() {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="card-header">
          <img src={logo} alt="Pokédex Web" className="logo" />
          <h1 className="title">Página no encontrada</h1>
          <p className="p">Esta dirección no existe. Quizá el Pokémon que buscas se escapó.</p>
        </div>
        <Link to="/pokedex" className="buttonR block text-center">Ir a la Pokédex</Link>
        <p className="text-center text-sm text-zinc-500">
          <Link to="/" className="font-semibold text-[var(--poke-red)] hover:underline">Volver al inicio</Link>
        </p>
      </div>
    </div>
  );
}

export default NotFoundPage;
