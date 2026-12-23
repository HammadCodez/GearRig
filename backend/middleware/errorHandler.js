import { ServiceError } from "../services/errors.js";

export function notFound(req, res) {
    res.status(404).json({ ok: false, error: "Not found" });
}

// Express recognises an error handler by its four arguments
export function errorHandler(err, req, res, next) {
    if (res.headersSent) return next(err);

    if (err instanceof ServiceError) {
        return res.status(err.status).json({ ...err.extra, ok: false, error: err.message });
    }
    // Raised by express.json() for malformed or oversized bodies
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ ok: false, error: "Request body is not valid JSON" });
    }
    if (err.type === "entity.too.large") {
        return res.status(413).json({ ok: false, error: "Request body is too large" });
    }

    console.error(`${req.method} ${req.path} failed:`, err);
    return res.status(500).json({ ok: false, error: "Something went wrong. Please try again." });
}
