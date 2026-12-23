import mongoose from "mongoose";
import {returnLogSchema} from "./ReturnLog.js";

export const borrowItemSchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true,
    },
    prod_id: { type: Number, required: true },
    product_name: { type: String, required: true, trim: true },
    qty_borrowed: { type: Number, required: true, min: 1 },
    condition_out_rating: {
        type: String,
        enum: ["EXCELLENT", "GOOD", "FAIR", "DAMAGED", "BROKEN", null],
        default: null, // recorded by staff while packing
    },
    condition_out_notes: { type: String, trim: true, default: null },
    packed: { type: Boolean, default: false },
    return_logs: { type: [returnLogSchema], default: [] },
});

export default mongoose.model("BorrowItem", borrowItemSchema);