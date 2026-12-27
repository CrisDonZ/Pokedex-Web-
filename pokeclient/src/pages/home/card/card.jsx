import css from "./card.module.scss";
import { useState } from "react";
import { FaHeart, FaRegHeart } from "react-icons/fa";
import { addFavoriteRequest, deleteFavoriteRequest } from "../../../api/auth";
import { useAuth } from "../../../context/AuthContext";

// Colores suaves de fondo según el color de la especie en la PokeAPI
const SPECIES_BG = {
    black: "#d6d6d6",
    blue: "#dbe8fb",
    brown: "#eedfd2",
    gray: "#e7e7ea",
    green: "#dcf3e3",
    pink: "#fbe1ec",
    purple: "#ece0f7",
    red: "#fde0dc",
    white: "#f3f4f6",
    yellow: "#fdf5cc",
};

export default function Card({ pokemon, isFavorite, onFavoriteChange }) {
    const { isAuthenticated } = useAuth();
    const [status, setStatus] = useState(null);
    const [saving, setSaving] = useState(false);

    const handleToggleFavorite = async () => {
        setSaving(true);
        try {
            if (isFavorite) await deleteFavoriteRequest(pokemon.id);
            else await addFavoriteRequest({ id: pokemon.id, name: pokemon.name, image: pokemon.image });
            onFavoriteChange?.(pokemon.id, !isFavorite);
            setStatus(null);
        } catch (error) {
            setStatus(error.response?.data?.message || "Error al actualizar favoritos");
        } finally {
            setSaving(false);
        }
    };

    const favLabel = isFavorite ? "Quitar de favoritos" : "Añadir a favoritos";

    return(
        <div className={css.cardPoke}>
            <div className={css.imageBox} style={{ background: SPECIES_BG[pokemon.color] || SPECIES_BG.gray }}>
                <span className={css.idCard}>#{pokemon.id.toString().padStart(3, "0")}</span>
                {/* Solo los usuarios con sesión pueden guardar favoritos */}
                {isAuthenticated && (
                    <button
                        onClick={handleToggleFavorite}
                        disabled={saving}
                        className={`${css.favButton} ${isFavorite ? css.favActive : ""}`}
                        aria-pressed={isFavorite}
                        title={favLabel}
                        aria-label={favLabel}
                    >
                        {isFavorite ? <FaHeart /> : <FaRegHeart />}
                    </button>
                )}
                <img src={pokemon.image} alt={pokemon.name} className={css.imgPoke} />
            </div>
            <div className={css.subCardPoke}>
                <strong className={css.nameCard}>{pokemon.name.replace(/-/g, " ")}</strong>
                <div className={css.cardType}>
                    {pokemon.types.map((type) => (
                        <span key={type} className={`color-${type} ${css.typeCard}`}>{type}</span>
                    ))}
                </div>
                {status && <p className={css.status}>{status}</p>}
            </div>
        </div>
    )
}
