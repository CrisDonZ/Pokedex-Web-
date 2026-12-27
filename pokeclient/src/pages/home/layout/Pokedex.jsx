import { useState, useEffect, useMemo, useRef } from "react";
import Header from "../header/header.jsx";
import { URL_POKEMON } from "../../../api/apiRest.js";
import { getFavoritesRequest } from "../../../api/auth.js";
import { useAuth } from "../../../context/AuthContext.jsx";
import Card from "../card/card.jsx";
import PokeLoader from "../../../components/PokeLoader.jsx";
import css from "./pokedex.module.scss";
import axios from "axios";
import * as FaIcons from "react-icons/fa";
import Footer from "../footer/footer.jsx";


const PAGE_SIZE = 20;
const MIN_LOADING_MS = 600;

// Extrae el número del Pokémon de su URL (".../pokemon/25/")
const getIdFromUrl = (url) => Number(url.split("/").filter(Boolean).pop());

// Ignora acentos, espacios, guiones y signos: "Mr. Mime" y "mr-mime" son lo mismo
const normalize = (text) => text.normalize("NFD").replace(/[^a-z0-9]/g, "");

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Espera a que la imagen esté en la caché del navegador (máx. 5 s para no bloquear la página)
const preloadImage = (src) => new Promise(resolve => {
    if (!src) return resolve();
    const img = new Image();
    img.onload = img.onerror = resolve;
    img.src = src;
    setTimeout(resolve, 5000);
});

// Descarga los datos que necesita una tarjeta: pokemon + especie (para el color)
const fetchDetails = async ({ name }) => {
    try {
        const { data } = await axios.get(`${URL_POKEMON}/${name}`);
        let color = null;
        try {
            const specie = await axios.get(data.species.url);
            color = specie.data.color?.name;
        } catch {
            // Sin especie solo perdemos el color de fondo
        }
        return {
            id: data.id,
            name: data.name,
            image: data.sprites?.other?.["official-artwork"]?.front_default || data.sprites?.front_default,
            types: data.types.map(t => t.type.name),
            color,
        };
    } catch (error) {
        console.error(`Error al cargar ${name}:`, error.message);
        return null;
    }
};

export default function Pokedex(){
    const { user } = useAuth();
    const userId = user?.id;
    const [globalPokemon, setGlobalPokemon] = useState([]);
    const [cards, setCards] = useState([]);
    const [loadingCards, setLoadingCards] = useState(true);
    const [xpage, setXPage] = useState(1);
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [error, setError] = useState(null);
    const [favoriteIds, setFavoriteIds] = useState(new Set());
    const cache = useRef(new Map());
    const gridTop = useRef(null);

    // Se descarga la lista completa (solo nombre + URL) una vez; la paginación se hace en cliente
    useEffect(() => {
        const getGlobalPokemon = async () => {
            try {
                const first = await axios.get(`${URL_POKEMON}?limit=1`);
                const res = await axios.get(`${URL_POKEMON}?offset=0&limit=${first.data.count}`);
                setGlobalPokemon(res.data.results);
            } catch (err) {
                console.error(err);
                setError("No se pudo conectar con la PokeAPI");
                setLoadingCards(false);
            }
        };
        getGlobalPokemon();
    }, []);

    useEffect(() => {
        let cancelled = false;
        setFavoriteIds(new Set());
        if (!userId) return;
        getFavoritesRequest()
            .then(res => {
                if (!cancelled) setFavoriteIds(new Set(res.data.filter(Boolean).map(f => f.id)));
            })
            .catch(() => {});
        return () => { cancelled = true; };
    }, [userId]);

    // Espera 300 ms tras dejar de escribir antes de buscar
    useEffect(() => {
        const timer = setTimeout(() => {
            setSearch(searchInput.trim().toLowerCase());
            setXPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const filtered = useMemo(() => {
        if (!search) return globalPokemon;
        const number = search.replace(/^#?0*/, "");
        // "#25" busca solo por número
        const name = search.startsWith("#") ? "" : normalize(search);
        return globalPokemon.filter(pokemon =>
            (name && normalize(pokemon.name).includes(name)) || String(getIdFromUrl(pokemon.url)) === number);
    }, [globalPokemon, search]);

    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const pagePokemon = useMemo(
        () => filtered.slice((xpage - 1) * PAGE_SIZE, xpage * PAGE_SIZE),
        [filtered, xpage]
    );

    // Carga datos e imágenes de toda la página antes de mostrar las tarjetas
    useEffect(() => {
        if (!globalPokemon.length) return;
        let cancelled = false;

        const loadPage = async () => {
            setLoadingCards(true);
            const start = Date.now();
            const details = await Promise.all(pagePokemon.map(async (p) => {
                if (!cache.current.has(p.name)) cache.current.set(p.name, await fetchDetails(p));
                return cache.current.get(p.name);
            }));
            const valid = details.filter(Boolean);
            await Promise.all(valid.map(d => preloadImage(d.image)));
            await sleep(Math.max(0, MIN_LOADING_MS - (Date.now() - start)));
            if (cancelled) return;
            setCards(valid);
            setLoadingCards(false);
        };
        loadPage();
        return () => { cancelled = true; };
    }, [pagePokemon, globalPokemon.length]);

    const goToPage = (page) => {
        if (page < 1 || page > totalPages) return;
        setXPage(page);
        gridTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const handleFavoriteChange = (id, isFavorite) => setFavoriteIds(prev => {
        const next = new Set(prev);
        if (isFavorite) next.add(id);
        else next.delete(id);
        return next;
    });

    const resultsLabel = search
        ? `${filtered.length} resultado${filtered.length === 1 ? "" : "s"} para "${search}"`
        : "Todos los Pokémon";

    return(
        <div className="w-full min-h-screen">
            <Header/>
            <section className={css.searchSec}>
                <div className={css.searchContent}>
                    <h1 className={css.heroTitle}>Pokédex</h1>
                    <p className={css.heroSubtitle}>
                        Busca entre {globalPokemon.length || "todos los"} Pokémon por nombre o número
                    </p>
                    <div className={css.searchInput}>
                        <FaIcons.FaSearch className={css.searchIcon} />
                        <input
                            type="search"
                            value={searchInput}
                            onChange={e => setSearchInput(e.target.value)}
                            placeholder="Ej. pikachu o 25"
                            className={css.inputSearch}
                        />
                    </div>
                </div>
            </section>

            <div ref={gridTop} className={css.resultsBar}>{resultsLabel}</div>

            {error && <p className={css.message}>{error}</p>}

            {loadingCards ? (
                <PokeLoader text="Cargando Pokémon..." />
            ) : cards.length === 0 && !error ? (
                <p className={css.message}>No se encontraron Pokémon.</p>
            ) : (
                <div className={css.cardGrid}>
                    {cards.map((pokemon) => (
                        <Card
                            key={pokemon.id}
                            pokemon={pokemon}
                            isFavorite={favoriteIds.has(pokemon.id)}
                            onFavoriteChange={handleFavoriteChange}
                        />
                    ))}
                </div>
            )}

            {!error && filtered.length > 0 && (
                <section className={css.section_pagination}>
                    <button className={css.pageButton} disabled={xpage <= 1 || loadingCards} onClick={() => goToPage(xpage - 1)}>
                        <FaIcons.FaAngleLeft/> Anterior
                    </button>
                    <span className={css.pageInfo}>Página <strong>{xpage}</strong> de {totalPages}</span>
                    <button className={css.pageButton} disabled={xpage >= totalPages || loadingCards} onClick={() => goToPage(xpage + 1)}>
                        Siguiente <FaIcons.FaAngleRight/>
                    </button>
                </section>
            )}

            <Footer/>
        </div>
    );
}
