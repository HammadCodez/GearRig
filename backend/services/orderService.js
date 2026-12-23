import { randomInt } from "node:crypto";
import mongoose from "mongoose";
import Product from "../models/Product.js";
import BorrowOrder from "../models/BorrowOrder.js";
import User from "../models/User.js";
import { ServiceError } from "./errors.js";
import { getOwnEvent } from "./eventService.js";


export class CheckoutError extends ServiceError {}

async function resolveUserObjectId(sessionUserId, sessionUserEmail) {
    if (sessionUserId && mongoose.Types.ObjectId.isValid(String(sessionUserId))) {
        const byId = await User.findById(sessionUserId).select("_id").lean();
        if (byId) return byId._id;
    }

    if (sessionUserId !== undefined && sessionUserId !== null) {
        const byCustomId = await User.findOne({ user_id: sessionUserId }).select("_id").lean();
        if (byCustomId) return byCustomId._id;
    }

    if (sessionUserEmail) {
        const byEmail = await User.findOne({ email: String(sessionUserEmail).toLowerCase() })
            .select("_id")
            .lean();
        if (byEmail) return byEmail._id;
    }

    return null;
}

function generateOrderNumber() {
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const rand = randomInt(100000, 1000000);
    return `ORD-${stamp}-${rand}`;
}

async function rollbackStock(deductedItems) {
    for (const item of deductedItems) {
        await Product.updateOne({ 
            _id: item.product 
        },{ 
            $inc: { amount_stock: item.qty_borrowed } 
        });
    }
}

function startOfTodayUtc(baseDate = new Date()) {
    return new Date(Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth(), baseDate.getUTCDate()));
}

function validateDueDate(returnDate, baseDate = new Date()){
    if (typeof returnDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(returnDate.trim())) {
        throw new CheckoutError(400, "Valid return date is required");
    }

    const parsedDueDate = new Date(`${returnDate.trim()}T23:59:59.999Z`);
    if (Number.isNaN(parsedDueDate.getTime())) {
        throw new CheckoutError(400, "Valid return date is required");
    }

    if (parsedDueDate < startOfTodayUtc(baseDate)) {
        throw new CheckoutError(400, "Return date cannot be in the past");
    }

    // Upper bound 4 months ahead
    const maxAllowedDate = new Date(
        Date.UTC(
            baseDate.getUTCFullYear(),
            baseDate.getUTCMonth() + 4,
            baseDate.getUTCDate(),
            23,
            59,
            59,
            999
        )
    );
    if (parsedDueDate > maxAllowedDate) {
        throw new CheckoutError(400, "Return date cannot be more than 4 months in the future");
    }

    return parsedDueDate;
}

export async function checkoutOrder({ sessionUserId, sessionUserEmail, items, returnDate, eventId }) {
    const userObjectId = await resolveUserObjectId(sessionUserId, sessionUserEmail);
    if (!userObjectId) {
        throw new CheckoutError(401, "Unauthorized");
    }

    if (!Array.isArray(items) || items.length === 0) {
        throw new CheckoutError(400, "Cart is empty");
    }

    if (typeof returnDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(returnDate.trim())) {
        throw new CheckoutError(400, "Valid return date is required");
    }

    const parsedDueDate = validateDueDate(returnDate);
    if (Number.isNaN(parsedDueDate.getTime())) {
        throw new CheckoutError(400, "Valid return date is required");
    }

    const event = await getOwnEvent(String(userObjectId), eventId);
    if (event.event_date < startOfTodayUtc()) {
        throw new CheckoutError(400, "This event has already taken place");
    }
    if (parsedDueDate < event.event_date) {
        throw new CheckoutError(400, "Return date cannot be before the event");
    }

    const requestedByProd = new Map();
    for (const entry of items) {
        if (!entry || typeof entry !== "object") continue;

        const prodId = Number(entry.prod_id ?? entry.prodId ?? entry.id ?? 0);
        const qty = Number(entry.quantity ?? 0);

        if (!Number.isInteger(prodId) || prodId <= 0 || !Number.isInteger(qty) || qty <= 0) {
            throw new CheckoutError(400, "Invalid item or quantity in cart");
        }

        requestedByProd.set(prodId, (requestedByProd.get(prodId) ?? 0) + qty);
    }

    if (requestedByProd.size === 0) {
        throw new CheckoutError(400, "No valid items to checkout");
    }

    const deductedItems = [];

    try {
        // 1. Pre-check all items so we fail early with 409 before deducting anything
        const productDocs = new Map();
        for (const [prodId, requestedQty] of requestedByProd.entries()) {
            const existingProduct = await Product.findOne({ prod_id: prodId, is_active: { $ne: false } })
                .select("_id prod_id name amount_stock")
                .lean();

            if (!existingProduct || requestedQty > Number(existingProduct.amount_stock ?? 0)) {
                throw new CheckoutError(409, "Requested amount exceeds available stock", {
                    stock_exceeded: true,
                });
            }
            productDocs.set(prodId, existingProduct);
        }

        // 2. Atomically deduct stock per item
        const orderItems = [];
        for (const [prodId, requestedQty] of requestedByProd.entries()) {
            const productDoc = productDocs.get(prodId);

            const updatedProduct = await Product.findOneAndUpdate({
                    _id: productDoc._id,
                    is_active: { $ne: false },
                    amount_stock: { $gte: requestedQty },
                },{
                  $inc: { amount_stock: -requestedQty },
                },{
                    returnDocument: 'after', 
                    runValidators: true,
                }
            );

            if (!updatedProduct) {
                throw new CheckoutError(409, "Requested amount exceeds available stock", {
                stock_exceeded: true,
                });
            }

            const itemEntry = {
                product: productDoc._id,
                prod_id: productDoc.prod_id,
                product_name: productDoc.name ?? `Product #${productDoc.prod_id}`,
                qty_borrowed: requestedQty,
                return_logs: [],
            };

            deductedItems.push(itemEntry);
            orderItems.push(itemEntry);
        }

        // 3. Create BorrowOrder
        const createdOrder = await BorrowOrder.create({
            order_number: generateOrderNumber(),
            status: "PENDING",
            order_date: new Date(),
            due_date: parsedDueDate,
            user: userObjectId,
            event: event._id,
            issue_staff: null,
            items: orderItems,
        });

        return {
            ok: true,
            order_id: createdOrder._id,
            order_number: createdOrder.order_number,
            issue_staff_id: null,
            status: createdOrder.status,
            message: "Order placed successfully",
        };
    } catch (err) {
        // Whatever went wrong, put back everything that was already deducted
        await rollbackStock(deductedItems);
        if (err instanceof CheckoutError) throw err;

        console.error("GearRig checkout error:", err);
        throw new CheckoutError(500, "Checkout failed");
    }
}