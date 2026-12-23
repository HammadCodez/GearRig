const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

/*
 * Every request goes through here, so all screens get the same result:
 * { ok, status, data } on any answer, and data.error always holds a readable message on failure.
 */
export async function apiRequest(path, { method = "GET", body } = {}) {
    let response;
    try {
        response = await fetch(`${API_BASE}${path}`, {
            method,
            credentials: "include",
            headers: body === undefined ? {} : { "Content-Type": "application/json" },
            body: body === undefined ? undefined : JSON.stringify(body),
        });
    } catch {
        return {
            ok: false,
            status: 0,
            data: { error: "Cannot reach the server. Check your connection and try again." },
        };
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok && !data.error) {
        data.error = data.message || `Request failed (${response.status})`;
    }
    return { ok: response.ok, status: response.status, data };
}
