import mongoose from "mongoose";
import {borrowItemSchema} from "./BorrowItem.js";

/*
 * PENDING -> APPROVED -> CONFIRMED (handed over) -> PARTIALLY_RETURNED -> RETURNED
 * PENDING -> REJECTED when staff refuse the request.
 * CANCELLED can only follow PENDING or APPROVED, while the equipment is still in the depot.
 */
export const ORDER_STATUSES = [
    "PENDING", "APPROVED", "CONFIRMED", "PARTIALLY_RETURNED", "RETURNED", "CANCELLED", "REJECTED",
];

// Audit trail: who did what, and when
const historySchema = new mongoose.Schema({
    action: { type: String, required: true },
    by: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    at: { type: Date, required: true, default: Date.now },
    note: { type: String, trim: true, default: null },
}, { _id: false });

export const borrowOrderSchema = new mongoose.Schema({
    order_number: { type: String, required: true, unique: true, index: true },
    status: {
        type: String,
        enum: ORDER_STATUSES,
        required: true,
        default: "PENDING",
    },
    order_date: { type: Date, required: true, default: Date.now },
    due_date: { type: Date, required: true },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    // Always set by checkout. Orders made before events existed have none.
    event: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Event",
        default: null,
        index: true,
    },
    issue_staff: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
    },
    approved_at: { type: Date, default: null },
    handed_over_at: { type: Date, default: null },
    status_reason: { type: String, trim: true, default: null },
    history: { type: [historySchema], default: [] },
    items: {
        type: [borrowItemSchema],
        validate: [(v) => Array.isArray(v) && v.length > 0, "Order must have at least one item"],
    },
});

export default mongoose.model("BorrowOrder", borrowOrderSchema);