import BorrowOrder from "../models/BorrowOrder.js";
import Product from "../models/Product.js";
import StockAdjustment from "../models/StockAdjustment.js";
import { ServiceError } from "./errors.js";
import { outstandingQty } from "./fulfilmentService.js";
import { requirePositiveInt, requireText } from "./validation.js";

/*
 * Each manual correction moves units between counts. `take` is the count that must hold
 * enough units, `give` the count that receives them, `total` the change in units owned.
 */
export const ADJUSTMENTS = {
    ADD: { give: "amount_stock", total: 1 },
    REMOVE: { take: "amount_stock", total: -1 },
    MARK_DAMAGED: { take: "amount_stock", give: "damaged_stock" },
    REPAIRED: { take: "damaged_stock", give: "amount_stock" },
    FOUND: { take: "missing_stock", give: "amount_stock" },
    WRITE_OFF_DAMAGED: { take: "damaged_stock", total: -1 },
    WRITE_OFF_MISSING: { take: "missing_stock", total: -1 },
};

const OPEN_STATUSES = ["PENDING", "APPROVED", "CONFIRMED", "PARTIALLY_RETURNED"];

/*
 * Compares the units owned with the units that can be explained.
 * `difference` is 0 when every unit is accounted for.
 */
export async function getReconciliation() {
    const [products, openOrders] = await Promise.all([
        Product.find().sort({ name: 1 }).lean(),
        BorrowOrder.find({ status: { $in: OPEN_STATUSES } })
            .select("status due_date items").lean(),
    ]);

    const usage = new Map();
    const now = new Date();
    for (const order of openOrders) {
        const inDepot = ["PENDING", "APPROVED"].includes(order.status);
        for (const item of order.items) {
            const key = String(item.product);
            const entry = usage.get(key) ?? { reserved: 0, on_loan: 0, overdue: 0 };
            if (inDepot) {
                entry.reserved += item.qty_borrowed;
            } else {
                const left = outstandingQty(item);
                entry.on_loan += left;
                if (order.due_date < now) entry.overdue += left;
            }
            usage.set(key, entry);
        }
    }

    const rows = products.map((product) => {
        const used = usage.get(String(product._id)) ?? { reserved: 0, on_loan: 0, overdue: 0 };
        const row = {
            prod_id: product.prod_id,
            name: product.name,
            description: product.description,
            categories: product.categories ?? [],
            colours: product.colours ?? [],
            is_active: product.is_active !== false,
            total: product.total_stock ?? 0,
            available: product.amount_stock,
            ...used,
            damaged: product.damaged_stock ?? 0,
            missing: product.missing_stock ?? 0,
        };
        const explained = row.available + row.reserved + row.on_loan + row.damaged + row.missing;
        return { ...row, difference: row.total - explained };
    });

    const totals = { total: 0, available: 0, reserved: 0, on_loan: 0, overdue: 0, damaged: 0, missing: 0 };
    for (const row of rows) {
        for (const key of Object.keys(totals)) totals[key] += row[key];
    }
    return { rows, totals, balanced: rows.every((row) => row.difference === 0) };
}

export async function adjustStock({ prodId, staffId, action, quantity, note }) {
    const id = Number(prodId);
    if (!Number.isInteger(id) || id < 1) throw new ServiceError(400, "Invalid product ID");
    if (typeof action !== "string" || !Object.hasOwn(ADJUSTMENTS, action)) {
        throw new ServiceError(400, `Action must be one of: ${Object.keys(ADJUSTMENTS).join(", ")}`);
    }
    const qty = requirePositiveInt(quantity, "Quantity");
    const cleanNote = requireText(note, "Note", { min: 3, max: 300 });

    const { take, give, total = 0 } = ADJUSTMENTS[action];
    const filter = { prod_id: id };
    const change = {};
    if (take) {
        filter[take] = { $gte: qty };
        change[take] = -qty;
    }
    if (give) change[give] = qty;
    if (total) change.total_stock = total * qty;

    const product = await Product.findOneAndUpdate(filter, { $inc: change }, { returnDocument: "after" }).lean();
    if (!product) {
        if (!(await Product.exists({ prod_id: id }))) throw new ServiceError(404, "Product not found");
        throw new ServiceError(409, "There are not enough units for this change");
    }

    await StockAdjustment.create({
        product: product._id, product_name: product.name, action, quantity: qty, note: cleanNote, staff: staffId,
    });
    return product;
}

export function listAdjustments() {
    return StockAdjustment.find().sort({ at: -1 }).limit(50).populate("staff", "name email").lean();
}
