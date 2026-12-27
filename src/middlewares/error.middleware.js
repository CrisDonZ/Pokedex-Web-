// Express 4 no captura los rechazos de handlers async: este envoltorio los pasa a errorHandler
export const asyncHandler = (handler) => (req, res, next) =>
    Promise.resolve(handler(req, res, next)).catch(next);

const validationMessage = (error) => {
    if (error.kind === "required") return `${error.path} is required`;
    if (error.name === "CastError") return `Invalid value for ${error.path}`;
    return error.message;
};

// Middleware de errores: debe ser el último en app.js
export const errorHandler = (err, req, res, next) => {
    if (res.headersSent) return next(err);

    // Datos inválidos según el modelo de Mongoose
    if (err.name === "ValidationError") {
        return res.status(400).json({ message: Object.values(err.errors).map(validationMessage).join(", ") });
    }
    if (err.name === "CastError") return res.status(400).json({ message: validationMessage(err) });

    // Peticiones mal formadas detectadas por Express o body-parser
    if (err.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid JSON" });
    if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ message: err.message });

    console.error(err);
    res.status(500).json({ message: "Internal server error" });
};
