// Normaliza los errores del backend: zod devuelve un array, el resto { message }
export const parseErrors = (error, fallback) => {
    const data = error.response?.data;
    if (Array.isArray(data)) return data;
    if (data?.message) return [data.message];
    return [fallback];
};
