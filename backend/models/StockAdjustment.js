import mongoose from "mongoose";

// Audit record of every manual stock correction made by staff
const stockAdjustmentSchema = new mongoose.Schema({
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    product_name: { type: String, required: true },
    action: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    note: { type: String, required: true, trim: true },
    staff: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    at: { type: Date, required: true, default: Date.now, index: true },
});

export default mongoose.model("StockAdjustment", stockAdjustmentSchema);
