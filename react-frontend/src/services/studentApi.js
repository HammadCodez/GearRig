import { apiRequest } from "./apiClient.js";

export function fetchMyOrders() {
    return apiRequest("/user/orders");
}

export function fetchEvents() {
    return apiRequest("/event");
}

export function createEvent(event) {
    return apiRequest("/event", { method: "POST", body: event });
}

export function updateEvent(eventId, event) {
    return apiRequest(`/event/${eventId}`, { method: "PUT", body: event });
}

export function deleteEvent(eventId) {
    return apiRequest(`/event/${eventId}`, { method: "DELETE" });
}
