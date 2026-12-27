import logo from "../../../assets/logo.png";
import css from "./header.module.scss"
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from "../../../context/AuthContext";
import { hadSession } from "../../../api/sessionHint.js";
import { FaHome, FaStar, FaUserAlt, FaFolder } from 'react-icons/fa';


export default function Header() {

    const {user, loading} = useAuth();
    // Con el servidor despertando, no muestra "Inicia sesión" a quien seguramente ya la tiene
    const checking = loading && hadSession();
    const navigate = useNavigate();
    const { pathname } = useLocation();

    const options = [
        { label: "Inicio", path: "/", icon: FaHome },
        { label: "Pokédex", path: "/pokedex", icon: FaFolder },
        { label: "Favoritos", path: "/userPage", icon: FaStar },
    ];

    return(
            <nav className={css.navbarContainer}>
                <button className={css.brand} onClick={() => navigate('/')}>
                    <img src={logo} alt="Logo" className={css.logo}/>
                    <span className={css.brandText}>Pokédex Web</span>
                </button>
                <div className={css.nav}>
                    {options.map(({ label, path, icon: Icon }) => (
                        <button
                            key={label}
                            className={`${css.option} ${pathname === path ? css.active : ""}`}
                            onClick={() => navigate(path)}
                        >
                            <Icon className={css.icon} />
                            <span>{label}</span>
                        </button>
                    ))}
                    <button className={css.userButton} onClick={() => navigate(user || checking ? '/userPage' : '/login')}>
                        <FaUserAlt className={css.icon}/>
                        <span>{user ? user.username : checking ? "Conectando..." : "Inicia sesión"}</span>
                    </button>
                </div>
            </nav>
    )
}
