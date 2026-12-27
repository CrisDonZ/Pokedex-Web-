import axios from "./axios";


export const registerRequest = user => axios.post(`/register`, user);

export const loginRequest = user => axios.post(`/login`, user);

export const configRequest = () => axios.get(`/config`);

export const verifyEmailRequest = data => axios.post(`/verify-email`, data);

export const resendVerificationRequest = data => axios.post(`/resend-verification`, data);

export const verifyTokenRequest = () => axios.get(`/verify`);

export const logoutRequest = () => axios.post(`/logout`);

export const getFavoritesRequest = () => axios.get(`/favorites`);

export const addFavoriteRequest = pokemon => axios.post(`/add-favorite`, { pokemon });

export const deleteFavoriteRequest = pokemonId => axios.delete(`/favorites/${pokemonId}`);
