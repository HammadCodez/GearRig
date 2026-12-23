import mongoose from "mongoose";

/*
 * Every unit the depot owns is in exactly one place:
 *   total_stock = amount_stock + reserved + on loan + damaged_stock + missing_stock
 * "Reserved" and "on loan" are not stored here. They are worked out from the open orders.
 */
const productSchema = new mongoose.Schema({
	prod_id: { type: Number, unique: true, index: true },
	name: { type: String, required: true, trim: true },
	description: { type: String, required: true, trim: true },
	// on the shelf and free to borrow
	amount_stock: { type: Number, required: true, min: 0, default: 0 },
	// everything the depot owns, a new product starts with all of it on the shelf
	total_stock: { type: Number, min: 0, default: function () { return this.amount_stock; } },
	damaged_stock: { type: Number, min: 0, default: 0 },
	missing_stock: { type: Number, min: 0, default: 0 },
	// false when staff retire it: hidden from borrowers, kept for old orders
	is_active: { type: Boolean, default: true },
	categories: [{ type: String, trim: true }],
	colours: [{ type: String, trim: true }],
}, {
    timestamps: true
});

export default mongoose.model("Product", productSchema);
