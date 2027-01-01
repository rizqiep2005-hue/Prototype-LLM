import { rateLimit } from "express-rate-limit";

export const chatLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 15,
    standardHeaders : true,
    legacyHeaders: false,
    message: {
        error : "Terlalu banyak permintaan. Coba sebentar lagi"
    },
})