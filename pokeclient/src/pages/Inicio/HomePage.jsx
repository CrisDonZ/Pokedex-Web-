import css from "./homePage.module.scss";
import Header from "../home/header/header.jsx";
import { useNavigate } from "react-router-dom";
import CarouselDemo from "../../components/carousel.jsx";
import NewsCarousel from "../../components/NewsCarousel.jsx";
import Footer from "../home/footer/footer.jsx";

function HomePage() {
    const navigate = useNavigate();

    return (
        <div className="w-full min-h-screen">
            <Header />
            <div className={css.containerImages}>
                <CarouselDemo/>
                <div className={css.heroText}>
                    <h1>¡Encuentra tu pokemon favorito!</h1>
                    <p>Explora más de 1.300 Pokémon, consulta sus tipos y guarda tus favoritos.</p>
                    <button className={css.heroButton} onClick={() => navigate('/pokedex')}>
                        Abrir la Pokédex
                    </button>
                </div>
            </div>

            <section className={css.newsSection}>
                <div className={css.newsHeader}>
                    <span className={css.kicker}>Lo último</span>
                    <h2 className={css.title}>Noticias</h2>
                </div>
                <NewsCarousel />
            </section>

            <Footer/>
        </div>
    );
}

export default HomePage;
