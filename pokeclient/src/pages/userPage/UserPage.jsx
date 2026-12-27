import { useState, useEffect } from 'react';
import css from './userPage.module.scss';
import { useNavigate } from "react-router-dom";
import { getFavoritesRequest, deleteFavoriteRequest } from "../../api/auth.js";
import profileUser from '../../assets/profile-user.png';
import Header from "../home/header/header.jsx";
import Footer from "../home/footer/footer.jsx";
import PokeLoader from "../../components/PokeLoader.jsx";
import { useAuth } from '../../context/AuthContext.jsx';
import { FaFolder, FaHeart, FaSignOutAlt, FaStar, FaTrashAlt } from 'react-icons/fa';

const UserPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    const failure = await logout();
    if (failure) {
      setError(failure);
      setLoggingOut(false);
      return;
    }
    navigate("/login");
  };

  // La cuenta puede cambiar con la página abierta, si se entra con otra en una segunda pestaña
  const userId = user?.id;
  useEffect(() => {
    let cancelled = false;
    setFavorites([]);
    setError(null);
    setLoading(true);

    const fetchFavorites = async () => {
      try {
        const res = await getFavoritesRequest();
        if (cancelled) return;
        // Filtrar los valores nulos del array de favoritos
        setFavorites(res.data.filter(fav => fav !== null));
      } catch (err) {
        if (cancelled) return;
        console.error("Error al obtener favoritos:", err.response?.data || err.message);
        setError("No se pudieron cargar tus favoritos");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchFavorites();
    return () => { cancelled = true; };
  }, [userId]);

  const removeFavorite = async (pokemonId) => {
    try {
      await deleteFavoriteRequest(pokemonId);
      setFavorites(prev => prev.filter(pokemon => pokemon.id !== pokemonId));
    } catch (err) {
      console.error("Error al eliminar favorito:", err);
      setError("No se pudo eliminar el favorito");
    }
  };

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("es", { month: "long", year: "numeric" })
    : null;

  return (
    <div className={css.container}>
      <Header />

      <section className={css.banner}>
        <div className={css.profileCard}>
          <img src={profileUser} alt="Avatar" className={css.avatar} />
          <div className={css.userDetails}>
            <h1 className={css.username}>{user?.username}</h1>
            <p className={css.email}>{user?.email}</p>
            {memberSince && <p className={css.since}>Entrenador desde {memberSince}</p>}
          </div>
          <div className={css.stats}>
            <div className={css.stat}>
              <strong>{favorites.length}</strong>
              <span>Favoritos</span>
            </div>
          </div>
        </div>
      </section>

      <div className={css.userContent}>
        <aside className={css.userOptions}>
          <button className={`${css.menuItem} ${css.menuActive}`}>
            <FaStar /> <span>Mis favoritos</span>
          </button>
          <button className={css.menuItem} onClick={() => navigate('/pokedex')}>
            <FaFolder /> <span>Explorar Pokédex</span>
          </button>
          <button className={`${css.menuItem} ${css.menuDanger}`} onClick={handleLogout} disabled={loggingOut}>
            <FaSignOutAlt /> <span>{loggingOut ? "Cerrando..." : "Cerrar sesión"}</span>
          </button>
        </aside>

        <section className={css.favorites}>
          <div className={css.sectionHeader}>
            <h2>Mis favoritos</h2>
            {favorites.length > 0 && <span className={css.count}>{favorites.length}</span>}
          </div>

          {error && <p className={css.error}>{error}</p>}

          {loading ? (
            <PokeLoader text="Cargando favoritos..." />
          ) : favorites.length > 0 ? (
            <div className={css.listaPokemon}>
              {favorites.map((pokemon) => (
                <div key={pokemon.id} className={css.cardPoke}>
                  <div className={css.imageBox}>
                    <span className={css.idCard}>#{pokemon.id.toString().padStart(3, '0')}</span>
                    <img src={pokemon.image} alt={pokemon.name} className={css.imgPoke} />
                  </div>
                  <div className={css.cardInfo}>
                    <h3 className={css.nameCard}>{pokemon.name.replace(/-/g, " ")}</h3>
                    <button
                      className={css.removeFavoriteButton}
                      onClick={() => removeFavorite(pokemon.id)}
                    >
                      <FaTrashAlt /> Quitar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className={css.empty}>
              <FaHeart className={css.emptyIcon} />
              <p>Todavía no tienes Pokémon favoritos.</p>
              <button className={css.emptyButton} onClick={() => navigate('/pokedex')}>
                Ir a la Pokédex
              </button>
            </div>
          )}
        </section>
      </div>

      <Footer/>
    </div>
  );
};

export default UserPage;
