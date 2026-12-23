import { apiRequest } from "./apiClient.js";

export function postCheckout({ items, returnDate }) {
    return apiRequest("/checkout", {
        method: "POST",
        body: {
            items: items.map((item) => ({ prod_id: item.id, quantity: item.quantity })),
            return_date: returnDate,
        },
    });
}
