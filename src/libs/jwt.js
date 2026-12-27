import {TOKEN_SECRET} from '../config.js';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';


// El jwtid hace único cada token: cerrar una sesión no cierra otra abierta en el mismo segundo
export function createAccessToken(payload) {  
    return new Promise((resolve, reject) => {
        jwt.sign(payload, TOKEN_SECRET, {expiresIn: '1d', jwtid: randomUUID()}, (err, token) => {
            if(err) reject(err);
            resolve(token);
        }
    );
    });
}
