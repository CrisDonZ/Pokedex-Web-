import { Router } from "express";
import { register, login, logout, profile, verifyTokenRequest, addFavorite, getFavorites, deleteFavorite} from "../controllers/auth.controller.js";
import { authRequired } from "../middlewares/validateToken.js";
import { asyncHandler } from "../middlewares/error.middleware.js";
import { loginLimiter } from "../middlewares/loginLimiter.js";
import { validateSchema } from "../middlewares/validator.middleware.js";
import { registerSchema } from "../schemas/auth.schema.js";
import { loginSchema, resendSchema, verifyEmailSchema } from "../schemas/auth.schema.js";
import { getConfig, mailRequired, resendVerification, verifyEmail } from "../controllers/verification.controller.js";
import { captchaRequired } from "../middlewares/captcha.middleware.js";


const router = Router();

router.post('/register',validateSchema(registerSchema), asyncHandler(captchaRequired), asyncHandler(register))
router.get('/config', getConfig)
router.post('/verify-email', mailRequired, validateSchema(verifyEmailSchema), asyncHandler(verifyEmail))
router.post('/resend-verification', mailRequired, validateSchema(resendSchema), asyncHandler(captchaRequired), asyncHandler(resendVerification))
router.post('/login', validateSchema(loginSchema), loginLimiter, asyncHandler(login))
router.post('/logout', asyncHandler(logout))
router.get('/profile', authRequired, asyncHandler(profile))
router.get('/verify', asyncHandler(verifyTokenRequest));
router.post('/add-favorite', authRequired, asyncHandler(addFavorite));
router.get("/favorites", authRequired, asyncHandler(getFavorites));
router.delete('/favorites/:pokemonId', authRequired, asyncHandler(deleteFavorite));




export default router;