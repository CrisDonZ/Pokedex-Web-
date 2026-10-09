import css from "./pokeLoader.module.scss";

export default function PokeLoader({ text = "Cargando...", fullScreen = false }) {
    return (
        <div className={fullScreen ? css.fullScreen : css.wrapper} role="status" aria-live="polite">
            <div className={css.pokeball}>
                <div className={css.button} />
            </div>
            <p className={css.text}>{text}</p>
        </div>
    );
}
