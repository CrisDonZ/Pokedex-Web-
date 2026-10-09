import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Navigation, Pagination } from "swiper/modules";
import css from "./newsCarousel.module.scss";

// Fotos de Unsplash (licencia gratuita, sin atribución obligatoria)
import cardsPokeball from "../assets/news/cards-pokeball.jpg";
import pokeball from "../assets/news/pokeball.jpg";
import figurines from "../assets/news/figurines.jpg";
import figurine from "../assets/news/figurine.jpg";
import pokeballsGrass from "../assets/news/pokeballs-grass.jpg";
import cardsCollection from "../assets/news/cards-collection.jpg";
import cardsPile from "../assets/news/cards-pile.jpg";
import consoleImg from "../assets/news/console.jpg";

const NEWS = [
    { image: cardsCollection, tag: "Coleccionismo", title: "Cómo organizar tu colección de cartas", text: "Consejos para clasificar, proteger y presumir tus cartas favoritas." },
    { image: figurines, tag: "Comunidad", title: "Los fans comparten sus figuras", text: "Un recorrido por las colecciones más creativas de la comunidad." },
    { image: pokeball, tag: "Guía", title: "Elige la Poké Ball adecuada", text: "Repasamos qué tipo de ball conviene usar en cada situación." },
    { image: consoleImg, tag: "Videojuegos", title: "Prepárate para tu próxima aventura", text: "Lo que necesitas saber antes de empezar una nueva partida." },
    { image: pokeballsGrass, tag: "Exploración", title: "Rutas para encontrar Pokémon raros", text: "Hábitats y horarios donde aparecen las especies más difíciles." },
    { image: cardsPokeball, tag: "Torneos", title: "Arma un mazo competitivo", text: "Estrategias básicas para tus primeros torneos de cartas." },
    { image: figurine, tag: "Curiosidades", title: "Datos que quizá no conocías", text: "Pequeñas historias detrás de algunos Pokémon icónicos." },
    { image: cardsPile, tag: "Mercado", title: "Las cartas más buscadas", text: "Qué hace valiosa a una carta y cómo identificar una rareza." },
];

export default function NewsCarousel() {
    return (
        <div className={css.wrapper}>
            <Swiper
                modules={[Autoplay, Navigation, Pagination]}
                spaceBetween={24}
                slidesPerView={1}
                breakpoints={{
                    700: { slidesPerView: 2 },
                    1100: { slidesPerView: 3 },
                }}
                loop
                navigation
                pagination={{ clickable: true }}
                autoplay={{ delay: 4500, disableOnInteraction: false, pauseOnMouseEnter: true }}
                className={css.swiper}
            >
                {NEWS.map((item) => (
                    <SwiperSlide key={item.title}>
                        <article className={css.card}>
                            <div className={css.imageBox}>
                                <img src={item.image} alt={item.title} loading="lazy" />
                                <span className={css.tag}>{item.tag}</span>
                            </div>
                            <div className={css.body}>
                                <h3>{item.title}</h3>
                                <p>{item.text}</p>
                            </div>
                        </article>
                    </SwiperSlide>
                ))}
            </Swiper>
        </div>
    );
}
