import User from "../models/users.model.js";
import bcrypt from "bcryptjs";
import {createAccessToken} from "../libs/jwt.js";
import { getSession, revokeSession } from "../libs/session.js";
import { cookieOptions, mailEnabled } from "../config.js";
import { DAY_MS, secondsUntilSend, sendVerification, setRegistrantCookie } from "../libs/verification.js";

/*Controladores para un sistema de autenticación básico.*/
// Registro con verificación de correo: crea la cuenta sin abrir sesión.
// Una cuenta sin verificar no reserva el correo: un registro nuevo la sustituye. Tampoco reserva el
// nombre de usuario pasadas 24 h. Solo puede activarla quien hizo el último registro (ver setRegistrantCookie).
const registerPending = async (req, res) => {
    const {email, password} = req.body;
    const username = req.body.username.trim();
    const duplicated = field => res.status(400).json([`A user with this ${field} already exists`]);

    // Una sola cuenta por correo aunque cambien las mayúsculas, también con registros simultáneos.
    // Se pide aquí para no depender de que el índice ya exista al arrancar; si existe, no hace nada.
    // Es "sparse": las cuentas anteriores, sin emailKey, quedan fuera y no pueden impedir que se cree.
    await User.collection.createIndex({ emailKey: 1 }, { unique: true, sparse: true });

    // Esta búsqueda sí incluye las cuentas anteriores
    const sameEmail = await User.find({ email }).collation({ locale: "en", strength: 2 });
    if(sameEmail.some(user => user.emailVerified !== false)) return duplicated("email");
    const pending = sameEmail[0];

    const sameUsername = await User.findOne({ username });
    if(sameUsername && !sameUsername._id.equals(pending?._id)) {
        const { deletedCount } = await User.deleteOne({
            _id: sameUsername._id,
            emailVerified: false,
            updatedAt: { $lt: new Date(Date.now() - DAY_MS) },
        });
        if(!deletedCount) return duplicated("username");
    }

    const account = { username, email, emailKey: email.toLowerCase(), password: await bcrypt.hash(password, 10) };
    // El filtro evita cambiar la contraseña de una cuenta que se acabe de verificar
    const user = pending
        ? await User.findOneAndUpdate({ _id: pending._id, emailVerified: false }, account, { new: true, runValidators: true })
        : await User.create({ ...account, emailVerified: false });
    if(!user) return duplicated("email");

    // La cuenta ya existe: si el envío falla, se puede pedir otro código
    const emailStatus = await sendVerification(user._id).catch(error => {
        console.error("Verification email failed:", error.name);
        return "failed";
    });
    setRegistrantCookie(res, user);
    return res.status(201).json({ verificationRequired: true, email: user.email, emailStatus, retryAfter: await secondsUntilSend(user._id) });
};

// Registro de usuario
export const register = async (req, res) =>{
    const {username, email, password} = req.body;
    try{
        if(mailEnabled) return await registerPending(req, res);

        const userFound = await User.findOne({ $or: [{ email }, { username }] })
        if(userFound) {
            const field = userFound.email === email ? "email" : "username";
            return res.status(400).json([`A user with this ${field} already exists`]);
        }
        
        const passwordHash = await bcrypt.hash(password, 10);
        const newUser = new User({
            username, 
            email, 
            password: passwordHash,
        });
            
        
        const userSaved = await newUser.save();
        const token = await createAccessToken({id: userSaved._id});

        res.cookie("token", token, cookieOptions);
        res.json({
            id: userSaved._id,
            username: userSaved.username,
            email: userSaved.email,
            createdAt: userSaved.createdAt,
            updatedAt: userSaved.updatedAt,
        });
    }catch(error){
        if(error.name === "ValidationError") throw error; // 400 en errorHandler
        // Choque con el índice único: otro registro se adelantó o solo difería en espacios
        if(error.code === 11000) {
            const field = error.keyPattern.username ? "username" : "email"; // email o emailKey
            return res.status(400).json([`A user with this ${field} already exists`]);
        }
        console.error(error);
        return res.status(500).json(["Error registering user"]);
    }

};

export const login = async (req, res) => {
    

    try{
        const {email, password} = req.body;
        const userFound = await User.findOne({email});
        

        if(!userFound) return res.status(400).json({message: "Usuario no encontrado"});

        const isMatch = await bcrypt.compare(password, userFound.password);

        if(!isMatch) return res.status(400).json({message: "Incorrect password"});

        if(mailEnabled && userFound.emailVerified === false) {
            setRegistrantCookie(res, userFound);
            return res.status(403).json({code: "EMAIL_NOT_VERIFIED", retryAfter: await secondsUntilSend(userFound._id), message: "Tu correo está sin verificar. Escribe el código que te enviamos o pide uno nuevo"});
        }

        const token = await createAccessToken({id: userFound._id});


        res.cookie("token", token, cookieOptions);
        res.json({
            id: userFound._id,
            username: userFound.username,
            email: userFound.email,
            createdAt: userFound.createdAt,
        });

    }
    catch(error){
        console.error(error);
        return res.status(500).json({message: "Error logging in"});
    }

}

export const logout = async (req, res) => {
    res.cookie('token', "", { ...cookieOptions, expires: new Date(0) })

    try {
        await revokeSession(req.cookies.token);
    } catch (error) {
        // El navegador pierde la cookie igualmente, pero el token sigue valiendo hasta caducar
        console.error(error);
        return res.status(500).json({code: "SESSION_NOT_REVOKED", message: "Has salido en este navegador, pero no se pudo anular la sesión en el servidor. Caducará sola en menos de 24 horas"});
    }

    return res.sendStatus(200);   
};

export const profile = async (req, res) => {

    //Busca el usuario por el id
    const userFound = await User.findById(req.user.id)

    // Si no encuentra el usuario, devuelve un mensaje de error y cuando si lo encuentra, devuelve los datos del usuario
    if(!userFound) {
        return res.status(400).json({message: "User not found"});
    }
    return res.json({
        id: userFound._id,
        username: userFound.username,
        email: userFound.email,
        createdAt: userFound.createdAt,
        updatedAt: userFound.updatedAt
    });
};

export const verifyTokenRequest = async (req, res) => {
    const {token} = req.cookies

    if(!token) return res.sendStatus(401);

    const user = await getSession(token);
    if(!user) return res.sendStatus(401);

    const userFound = await User.findById(user.id)
    if(!userFound) return res.status(401).json({message: "User not found"});

    // Los tokens sin jti son anteriores a la cookie httpOnly: se reenvía el mismo, ya protegido
    if(!user.jti) res.cookie("token", token, cookieOptions);

    return res.json({
        id: userFound._id,
        username: userFound.username,
        email: userFound.email,
        createdAt: userFound.createdAt,
    });
};

export const addFavorite = async (req, res) => {
  try {
    const { pokemon } = req.body;
    if (!pokemon?.id || !pokemon?.name) return res.status(400).json({ message: 'Datos del Pokémon inválidos' });

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'Usuario no encontrado' });

    if (user.favorites.filter(p => p !== null).find(p => p.id === pokemon.id)) {
        return res.status(400).json({ message: 'El Pokémon ya está en favoritos' });
    }
    

    user.favorites.push(pokemon);
    await user.save();

    return res.json({ message: 'Pokémon añadido a favoritos', favorites: user.favorites });
  } catch (error) {
    if (error.name === "ValidationError") throw error; // 400 en errorHandler
    console.error(error);
    return res.status(500).json({ message: 'Error al añadir favorito' });
  }
};

export const getFavorites = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) return res.status(404).json({ message: "Usuario no encontrado" });

    res.json(user.favorites);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al obtener favoritos" });
  }
};

export const deleteFavorite = async (req, res) => {
  try {
    const { pokemonId } = req.params;
    
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'Usuario no encontrado' });

    user.favorites = user.favorites.filter(pokemon => pokemon.id !== parseInt(pokemonId));
    await user.save();

    return res.json({ message: 'Pokémon eliminado de favoritos', favorites: user.favorites });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error al eliminar favorito' });
  }
};


