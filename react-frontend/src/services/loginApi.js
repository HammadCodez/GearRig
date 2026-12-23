const API_BASE = "http://localhost:5000";

export async function verifyAuth({ email, password }) {
  const response = await fetch(`${API_BASE}/user/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify({ email, password }),
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok || payload.ok === false) {
    throw new Error(
      payload.error || payload.message || "Invalid university email or password."
    );
  }

  return payload;
}