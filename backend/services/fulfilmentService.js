import BorrowOrder from "../models/BorrowOrder.js";
import Product from "../models/Product.js";
import { DAMAGED_CONDITIONS, RETURN_CONDITIONS, USABLE_CONDITIONS } from "../models/ReturnLog.js";
import { ServiceError } from "./errors.js";
import { optionalText, requireObjectId, requirePositiveInt, requireText } from "./validation.js";

// An approved order that nobody collects within this time may be cancelled by staff
const COLLECTION_DAYS = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

export function outstandingQty(item) {
    const settled = (item.return_logs ?? []).reduce((sum, log) => sum + log.qty_returned, 0);
    return item.qty_borrowed - settled;
}

// Adds values that depend on the current time or on other fields, so they are never stored
export function presentOrder(order, now = new Date()) {
    const isOut = ["CONFIRMED", "PARTIALLY_RETURNED"].includes(order.status);
    const collectBy = order.status === "APPROVED" && order.approved_at
        ? new Date(new Date(order.approved_at).getTime() + COLLECTION_DAYS * DAY_MS)
        : null;

    return {
        ...order,
        version: order.__v ?? 0,
        is_overdue: isOut && new Date(order.due_date) < now,
        collect_by: collectBy,
        is_uncollected: collectBy !== null && collectBy < now,
        items: order.items.map((item) => ({
            ...item,
            qty_outstanding: isOut ? outstandingQty(item) : 0,
        })),
    };
}

export async function getOrder(orderId) {
    requireObjectId(orderId, "order ID");
    const order = await BorrowOrder.findById(orderId)
        .populate("user", "name email")
        .populate("event", "name venue event_date")
        .populate("issue_staff", "name email")
        .populate("history.by", "name email role")
        .populate("items.return_logs.receive_staff", "name email")
        .lean();
    if (!order) throw new ServiceError(404, "Order not found");
    return presentOrder(order);
}

/*
 * Moves an order to a new status. The allowed current statuses are part of the update
 * filter, so when two requests race only one of them matches and the other gets a 409.
 */
export async function changeStatus({ orderId, staffId, from, to, note = null, set = {}, filter = {} }) {
    requireObjectId(orderId, "order ID");
    const updated = await BorrowOrder.findOneAndUpdate(
        { _id: orderId, status: { $in: from }, ...filter },
        {
            $set: { status: to, ...set },
            $push: { history: { action: to, by: staffId, at: new Date(), note } },
            $inc: { __v: 1 },
        },
        { returnDocument: "after" }
    ).lean();

    if (updated) return updated;

    const existing = await BorrowOrder.findById(orderId).select("status").lean();
    if (!existing) throw new ServiceError(404, "Order not found");
    if (from.includes(existing.status)) return null; // the extra filter did not match
    throw new ServiceError(409, `Not allowed: this order is already ${existing.status.toLowerCase().replace("_", " ")}`);
}

async function applyStockChanges(order, changes) {
    try {
        await Product.bulkWrite(changes);
    } catch (err) {
        // The order was already updated. The reconciliation page will show the difference.
        console.error(`Stock update failed for order ${order.order_number}:`, err);
        throw err;
    }
}

export async function approveOrder({ orderId, staffId }) {
    await changeStatus({
        orderId, staffId, from: ["PENDING"], to: "APPROVED", set: { approved_at: new Date() },
    });
    return getOrder(orderId);
}

// Ends an order whose equipment is still in the depot, and puts its stock back once
export async function releaseOrder({ orderId, staffId, from, to, reason }) {
    const note = requireText(reason, "Reason", { min: 3, max: 300 });
    const order = await changeStatus({
        orderId, staffId, from, to, note, set: { status_reason: note },
    });
    await applyStockChanges(order, order.items.map((item) => ({
        updateOne: {
            filter: { _id: item.product },
            update: { $inc: { amount_stock: item.qty_borrowed } },
        },
    })));
    return getOrder(orderId);
}

export function rejectOrder({ orderId, staffId, reason }) {
    return releaseOrder({ orderId, staffId, reason, from: ["PENDING"], to: "REJECTED" });
}

export function cancelOrder({ orderId, staffId, reason }) {
    return releaseOrder({ orderId, staffId, reason, from: ["PENDING", "APPROVED"], to: "CANCELLED" });
}

export async function packItem({ orderId, itemId, packed, condition, notes }) {
    requireObjectId(orderId, "order ID");
    requireObjectId(itemId, "item ID");
    if (typeof packed !== "boolean") throw new ServiceError(400, "Packed must be true or false");
    if (packed && !USABLE_CONDITIONS.includes(condition)) {
        throw new ServiceError(400, `Condition must be one of: ${USABLE_CONDITIONS.join(", ")}`);
    }
    const cleanNotes = optionalText(notes, "Notes", 300);

    const updated = await BorrowOrder.findOneAndUpdate(
        { _id: orderId, status: "APPROVED", "items._id": itemId },
        {
            $set: {
                "items.$.packed": packed,
                "items.$.condition_out_rating": packed ? condition : null,
                "items.$.condition_out_notes": packed ? cleanNotes : null,
            },
            $inc: { __v: 1 },
        }
    ).lean();

    if (!updated) {
        const order = await getOrder(orderId);
        if (!order.items.some((item) => String(item._id) === itemId)) {
            throw new ServiceError(404, "Item not found in this order");
        }
        throw new ServiceError(409, "Only an approved order can be packed");
    }
    return getOrder(orderId);
}

export async function handOverOrder({ orderId, staffId }) {
    const updated = await changeStatus({
        orderId,
        staffId,
        from: ["APPROVED"],
        to: "CONFIRMED",
        set: { issue_staff: staffId, handed_over_at: new Date() },
        // no item may be left unpacked
        filter: { items: { $not: { $elemMatch: { packed: { $ne: true } } } } },
    });
    if (!updated) throw new ServiceError(409, "Pack every item before handing the order over");
    return getOrder(orderId);
}

function parseReturnLines(lines) {
    if (!Array.isArray(lines) || lines.length === 0 || lines.length > 100) {
        throw new ServiceError(400, "Enter at least one returned item");
    }
    return lines.map((line) => {
        const condition = line?.condition;
        if (!RETURN_CONDITIONS.includes(condition)) {
            throw new ServiceError(400, `Condition must be one of: ${RETURN_CONDITIONS.join(", ")}`);
        }
        const notes = optionalText(line.notes, "Notes", 300);
        if (!USABLE_CONDITIONS.includes(condition) && !notes) {
            throw new ServiceError(400, "Add a note for damaged, broken or missing items");
        }
        return {
            itemId: requireObjectId(line.item_id, "item ID"),
            qty: requirePositiveInt(line.quantity, "Quantity"),
            condition,
            notes,
        };
    });
}

function stockFieldFor(condition) {
    if (condition === "MISSING") return "missing_stock";
    return DAMAGED_CONDITIONS.includes(condition) ? "damaged_stock" : "amount_stock";
}

/*
 * Records one return batch. `version` is the order version the staff member was looking at.
 * It is part of the update filter (optimistic locking), so a double click or a second
 * staff member working from an old screen gets a 409 instead of returning items twice.
 */
export async function recordReturn({ orderId, staffId, version, lines }) {
    requireObjectId(orderId, "order ID");
    if (!Number.isInteger(version) || version < 0) {
        throw new ServiceError(400, "Order version is required");
    }
    const parsed = parseReturnLines(lines);

    const order = await BorrowOrder.findById(orderId).lean();
    if (!order) throw new ServiceError(404, "Order not found");
    if (!["CONFIRMED", "PARTIALLY_RETURNED"].includes(order.status)) {
        throw new ServiceError(409, "Only equipment that was handed over can be returned");
    }

    const now = new Date();
    const items = order.items.map((item) => ({ ...item, return_logs: [...item.return_logs] }));
    for (const line of parsed) {
        const item = items.find((entry) => String(entry._id) === line.itemId);
        if (!item) throw new ServiceError(404, "Item not found in this order");
        const left = outstandingQty(item);
        if (line.qty > left) {
            throw new ServiceError(409, `Only ${left} of ${item.product_name} still out`);
        }
        item.return_logs.push({
            qty_returned: line.qty,
            return_date: now,
            condition_in_rating: line.condition,
            condition_in_notes: line.notes,
            receive_staff: staffId,
        });
        line.product = item.product;
        line.name = item.product_name;
    }

    const status = items.every((item) => outstandingQty(item) === 0) ? "RETURNED" : "PARTIALLY_RETURNED";
    const note = parsed.map((line) => `${line.qty} x ${line.name} (${line.condition.toLowerCase()})`).join(", ");

    const updated = await BorrowOrder.findOneAndUpdate(
        { _id: orderId, __v: version, status: order.status },
        {
            $set: { status, items },
            $push: { history: { action: status, by: staffId, at: now, note } },
            $inc: { __v: 1 },
        },
        { runValidators: true }
    );
    if (!updated) {
        throw new ServiceError(409, "This order was changed by someone else. Refresh and try again.");
    }

    await applyStockChanges(order, parsed.map((line) => ({
        updateOne: {
            filter: { _id: line.product },
            update: { $inc: { [stockFieldFor(line.condition)]: line.qty } },
        },
    })));
    return getOrder(orderId);
}
