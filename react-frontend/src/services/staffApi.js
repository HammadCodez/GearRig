import { apiRequest } from "./apiClient.js";

export function loginStaff(email, password) {
  return apiRequest("/staff/login", { method: "POST", body: { email, password } });
}

export function fetchStaffOrders() {
  return apiRequest("/staff/orders");
}

export function fetchStaffOrder(orderId) {
  return apiRequest(`/staff/orders/${orderId}`);
}

export function approveOrder(orderId) {
  return apiRequest(`/staff/orders/${orderId}/approve`, { method: "PATCH" });
}

export function cancelOrder(orderId, reason) {
  return apiRequest(`/staff/orders/${orderId}/cancel`, { method: "PATCH", body: { reason } });
}

export function packItem(orderId, itemId, { packed, condition, notes }) {
  return apiRequest(`/staff/orders/${orderId}/items/${itemId}/pack`, {
    method: "PATCH", body: { packed, condition, notes },
  });
}

export function handOverOrder(orderId) {
  return apiRequest(`/staff/orders/${orderId}/handover`, { method: "PATCH" });
}

export function recordReturn(orderId, version, lines) {
  return apiRequest(`/staff/orders/${orderId}/returns`, { method: "POST", body: { version, lines } });
}

export function fetchInventory() {
  return apiRequest("/staff/inventory");
}

export function fetchAdjustments() {
  return apiRequest("/staff/inventory/adjustments");
}

export function adjustStock(prodId, { action, quantity, note }) {
  return apiRequest(`/staff/inventory/${prodId}/adjustments`, {
    method: "POST", body: { action, quantity, note },
  });
}

export function rejectOrder(orderId, reason) {
  return apiRequest(`/staff/orders/${orderId}/reject`, { method: "PATCH", body: { reason } });
}

export function createProduct(product) {
  return apiRequest("/staff/products", { method: "POST", body: product });
}

export function updateProduct(prodId, product) {
  return apiRequest(`/staff/products/${prodId}`, { method: "PUT", body: product });
}
