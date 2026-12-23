import Product from "../models/Product.js";
import { ServiceError } from "./errors.js";
import { requirePositiveInt, requireText } from "./validation.js";

function parseTags(value, label) {
    if (!Array.isArray(value) || value.length > 10) {
        throw new ServiceError(400, `${label} must be a list of at most 10 names`);
    }
    return [...new Set(value.map((tag) => requireText(tag, label, { max: 30 })))];
}

function parseDetails(input) {
    return {
        name: requireText(input?.name, "Name", { min: 2, max: 80 }),
        description: requireText(input?.description, "Description", { min: 3, max: 300 }),
        categories: parseTags(input?.categories ?? [], "Categories"),
        colours: parseTags(input?.colours ?? [], "Colours"),
    };
}

// Retired equipment stays in the database for old orders, but borrowers cannot see it
export function listCatalogue() {
    return Product.find({ is_active: { $ne: false } }).sort({ prod_id: 1 }).lean();
}

export async function createProduct(input) {
    const details = parseDetails(input);
    const quantity = requirePositiveInt(input?.quantity, "Quantity");

    // Two staff may take the same next number. The unique index refuses one, which then retries.
    for (let attempt = 0; attempt < 5; attempt++) {
        const last = await Product.findOne().sort({ prod_id: -1 }).select("prod_id").lean();
        try {
            return await Product.create({
                ...details, prod_id: (last?.prod_id ?? 0) + 1, amount_stock: quantity, total_stock: quantity,
            });
        } catch (err) {
            if (err.code !== 11000) throw err;
        }
    }
    throw new ServiceError(409, "Another product was added at the same time. Please try again.");
}

export async function updateProduct(prodId, input) {
    const id = Number(prodId);
    if (!Number.isInteger(id) || id < 1) throw new ServiceError(400, "Invalid product ID");
    const changes = parseDetails(input);
    if (input.is_active !== undefined) {
        if (typeof input.is_active !== "boolean") {
            throw new ServiceError(400, "Active must be true or false");
        }
        changes.is_active = input.is_active;
    }
    const product = await Product.findOneAndUpdate(
        { prod_id: id }, { $set: changes }, { returnDocument: "after" }
    ).lean();
    if (!product) throw new ServiceError(404, "Product not found");
    return product;
}
