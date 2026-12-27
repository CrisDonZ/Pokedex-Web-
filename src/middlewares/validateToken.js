import { asyncHandler } from './error.middleware.js';
import { getSession } from '../libs/session.js';

export const authRequired = asyncHandler(async (req, res, next) => {
    const {token} = req.cookies;
    if(!token) 
        return res.status(401).json({message: "No token, autorización denegada"});

    const user = await getSession(token);
    if(!user) return res.status(401).json({message: "Invalid token"});
    req.user = user;
    next();
});
