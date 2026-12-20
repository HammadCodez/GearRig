import { loginStaff } from "./staffApi.js";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

export async function loginUser(email, password) {
  const res = await fetch(`${API_BASE}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  return { ok: res.ok, status: res.status, data };
}

export async function submitLogin(email, password, mode = "user") {
  if (mode === "staff") {
    return loginStaff(email, password);
  }

  const attempt = await loginUser(email, password);
  if (attempt.data?.code === "STAFF_PORTAL_REQUIRED") {
    // Re-authenticate against the dedicated staff endpoint using the server's reroute signal
    return loginStaff(email, password);
  }
  return attempt;
}