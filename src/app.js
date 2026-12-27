import express from "express";
import morgan from "morgan";
import authRoutes from "./routes/auth.routes.js";
import cookieParser from "cookie-parser";
import taskRoutes from "./routes/task.routes.js";
import userRoutes from "./routes/user.routes.js";
import cors from "cors";
import { CORS_ORIGIN } from "./config.js";
import { errorHandler } from "./middlewares/error.middleware.js";

const app = express();

app.use(cors({
    origin: CORS_ORIGIN,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

app.use(morgan("dev"));
app.use(express.json());
app.use(cookieParser());

// Ruta raíz
app.get("/", (req, res) => {
    res.json({ 
        message: "✅ Pokedex API está funcionando!",
        timestamp: new Date().toISOString()
    });
});

// Las respuestas dependen de la sesión: ningún navegador ni proxy debe guardarlas
app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

// Rutas API
app.use("/api", authRoutes);
app.use("/api", taskRoutes);
app.use("/api", userRoutes);

app.use(errorHandler);

export default app;
