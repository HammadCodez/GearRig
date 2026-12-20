const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";
const STAFF_BASE = `${API_BASE}/staff`;

export async function loginStaff(email, password) {
  const res = await fetch(`${STAFF_BASE}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  return { ok: res.ok, status: res.status, data };
}

export async function fetchStaffOrders() {
  const res = await fetch(`${STAFF_BASE}/orders`, {
    credentials: "include",
  });
  const data = await res.json();
  return { ok: res.ok, status: res.status, data };
}

export async function confirmBorrowOrder(orderId) {
  const res = await fetch(`${STAFF_BASE}/orders/${orderId}/confirm`, {
    method: "PATCH",
    credentials: "include",
  });
  const data = await res.json();
  return { ok: res.ok, status: res.status, data };
}

export async function cancelBorrowOrder(orderId) {
  const res = await fetch(`${STAFF_BASE}/orders/${orderId}/cancel`, {
    method: "PATCH",
    credentials: "include",
  });
  const data = await res.json();
  return { ok: res.ok, status: res.status, data };
}