import rateLimit, { ipKeyGenerator } from "express-rate-limit";

const tooMany = (req, res) => res.status(429).json({
    ok: false, error: "Too many attempts. Please wait a few minutes and try again.",
});

/*
 * Slows down password guessing. Only failed logins count, and they are counted per address
 * and email together, because a whole campus can share one public IP address.
 */
export const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
        const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
        return `${ipKeyGenerator(req.ip)}|${email}`;
    },
    handler: tooMany,
});

export const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    handler: tooMany,
});
