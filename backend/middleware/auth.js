// Access control. The identity always comes from the server session, never the request body.

function normalizeRole(role) {
    return typeof role === "string" ? role.trim().toLowerCase() : "";
}

function requireRole(role, message) {
    return (req, res, next) => {
        if (!req.session?.userId) {
            return res.status(401).json({ ok: false, error: "Not authenticated" });
        }
        if (normalizeRole(req.session.role) !== role) {
            return res.status(403).json({ ok: false, error: message });
        }
        return next();
    };
}

export const requireStaff = requireRole("staff", "Staff access required");
export const requireStudent = requireRole("student", "Student access required");
