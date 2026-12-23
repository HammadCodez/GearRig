import { apiRequest } from "./apiClient.js";
import { loginStaff } from "./staffApi.js";

export function loginUser(email, password) {
  return apiRequest("/user/login", { method: "POST", body: { email, password } });
}

export function registerUser({ name, email, password }) {
  return apiRequest("/user/register", { method: "POST", body: { name, email, password } });
}

export function fetchCurrentUser() {
  return apiRequest("/user/me");
}

export function logoutUser() {
  return apiRequest("/user/logout", { method: "POST" });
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
