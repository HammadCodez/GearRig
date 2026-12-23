import { apiRequest } from "./apiClient.js";

export async function fetchProducts() {
    const { ok, data } = await apiRequest("/product");
    if (!ok) throw new Error(data.error);
    return data.data;
}
