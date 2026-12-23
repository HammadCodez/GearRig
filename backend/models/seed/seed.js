import "dotenv/config";
import mongoose from "mongoose";
import Product from "../Product.js";
import User from "../User.js";
import BorrowOrder from "../BorrowOrder.js";

import PRODUCTS from "./seedProducts.json" with { type: "json" };
import USERS from "./seedUsers.json" with { type: "json" };

/*
 * Safe to run again: stock counts are only set when a product is first created, so
 * running the seed while equipment is on loan does not bring those units back.
 */
async function seedProducts() {
	for (const { amount_stock, ...details } of PRODUCTS) {
		await Product.updateOne(
			{ prod_id: details.prod_id },
			{
				$set: details,
				$setOnInsert: { amount_stock, total_stock: amount_stock, damaged_stock: 0, missing_stock: 0 },
			},
			{ upsert: true, setDefaultsOnInsert: false }
		);
	}
}

// Products saved before total_stock existed own what is on the shelf plus what is in open orders
async function fillMissingTotals() {
	const products = await Product.find({ total_stock: { $exists: false } }).lean();
	for (const product of products) {
		const orders = await BorrowOrder.find({
			"items.product": product._id,
			status: { $in: ["PENDING", "APPROVED", "CONFIRMED", "PARTIALLY_RETURNED"] },
		}).lean();
		const inOrders = orders
			.flatMap((order) => order.items)
			.filter((item) => String(item.product) === String(product._id))
			.reduce((sum, item) => sum + item.qty_borrowed
				- item.return_logs.reduce((returned, log) => returned + log.qty_returned, 0), 0);
		await Product.updateOne(
			{ _id: product._id },
			{ $set: { total_stock: product.amount_stock + inOrders, damaged_stock: 0, missing_stock: 0 } }
		);
	}
}

async function runSeed() {
	await mongoose.connect(process.env.MONGODB_URI);

	await seedProducts();
	await fillMissingTotals();

	for (const user of USERS) {
		await User.updateOne({ email: user.email }, { $set: user }, { upsert: true });
	}

	console.log("Seeded GearRig MongoDB collections successfully.");
	await mongoose.disconnect();
}

runSeed().catch((err) => {
	console.error("Seed error:", err);
	process.exit(1);
});
