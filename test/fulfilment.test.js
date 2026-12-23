import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { dateFromToday, startTestApp, USERS } from "./helpers/testApp.js";

/*
 * Partitions for approval, cancellation, packing, handover and returns
 *   caller: logged out, student, staff
 *   order ID: malformed, unknown, valid
 *   current status: allowed for the action, not allowed
 *   return quantity: below, equal to, above what is still out
 *   return condition: usable, damaged, missing, unknown
 *   repeated request: one after another, at the same time
 */

let t;
let staff;
let student;
let eventId;

before(async () => {
    t = await startTestApp("fulfilment");
    staff = await t.login(USERS.staff);
    student = await t.login(USERS.student);
    eventId = await t.createEvent(student);
});
after(() => t.stop());

beforeEach(async () => {
    await Promise.all([t.Product.deleteMany({}), t.BorrowOrder.deleteMany({})]);
    await t.Product.create([
        { prod_id: 1, name: "Spotlight", description: "Test light", amount_stock: 10 },
        { prod_id: 2, name: "Speaker", description: "Test speaker", amount_stock: 5 },
    ]);
});

const patch = (path, body, cookie = staff) => t.request("PATCH", `/staff/orders/${path}`, { cookie, body });
const post = (path, body, cookie = staff) => t.request("POST", `/staff/orders/${path}`, { cookie, body });
const stock = (prodId) => t.Product.findOne({ prod_id: prodId }).lean();

async function placeOrder(items = [{ prod_id: 1, quantity: 4 }, { prod_id: 2, quantity: 2 }]) {
    const { status, data } = await t.request("POST", "/checkout", {
        cookie: student, body: { items, return_date: dateFromToday(7), event_id: eventId },
    });
    assert.equal(status, 200, JSON.stringify(data));
    return data.order_id;
}

async function approvedOrder(items) {
    const id = await placeOrder(items);
    const { status, data } = await patch(`${id}/approve`);
    assert.equal(status, 200);
    return data.order;
}

async function handedOverOrder(items) {
    const order = await approvedOrder(items);
    for (const item of order.items) {
        const { status } = await patch(`${order._id}/items/${item._id}/pack`, { packed: true, condition: "GOOD" });
        assert.equal(status, 200);
    }
    const { status, data } = await patch(`${order._id}/handover`);
    assert.equal(status, 200, JSON.stringify(data));
    return data.order;
}

function returnBody(order, lines) {
    return {
        version: order.version,
        lines: lines.map(([index, quantity, condition = "GOOD", notes]) => ({
            item_id: order.items[index]._id, quantity, condition, notes,
        })),
    };
}

async function assertInventoryBalances() {
    const { data } = await t.request("GET", "/staff/inventory", { cookie: staff });
    assert.equal(data.balanced, true, JSON.stringify(data.rows));
    return data;
}

describe("access to staff order routes", () => {
    const id = "64b000000000000000000001";
    const routes = [
        ["GET", "/staff/orders"],
        ["GET", `/staff/orders/${id}`],
        ["PATCH", `/staff/orders/${id}/approve`],
        ["PATCH", `/staff/orders/${id}/reject`],
        ["PATCH", `/staff/orders/${id}/cancel`],
        ["PATCH", `/staff/orders/${id}/items/${id}/pack`],
        ["PATCH", `/staff/orders/${id}/handover`],
        ["POST", `/staff/orders/${id}/returns`],
        ["GET", "/staff/inventory"],
        ["GET", "/staff/inventory/adjustments"],
        ["POST", "/staff/inventory/1/adjustments"],
    ];
    for (const [method, path] of routes) {
        it(`${method} ${path.replaceAll(id, ":id")} gives 401 logged out and 403 to a student`, async () => {
            assert.equal((await t.request(method, path)).status, 401);
            assert.equal((await t.request(method, path, { cookie: student })).status, 403);
        });
    }

    it("gives 400 for a malformed order ID and 404 for an unknown one", async () => {
        assert.equal((await patch("not-an-id/approve")).status, 400);
        assert.equal((await patch("not-an-id/cancel", { reason: "Testing" })).status, 400);
        assert.equal((await patch("not-an-id/handover")).status, 400);
        assert.equal((await post("not-an-id/returns", { version: 0, lines: [] })).status, 400);
        assert.equal((await patch(`${id}/approve`)).status, 404);
        assert.equal((await patch(`${id}/handover`)).status, 404);
    });
});

describe("cancelling an order", () => {
    it("restores stock once, even when the request is sent several times at once", async () => {
        const id = await placeOrder();
        assert.equal((await stock(1)).amount_stock, 6);

        const results = await Promise.all(
            Array.from({ length: 5 }, () => patch(`${id}/cancel`, { reason: "Student asked" }))
        );
        assert.deepEqual(results.map((r) => r.status).sort(), [200, 409, 409, 409, 409]);
        assert.equal((await stock(1)).amount_stock, 10);
        assert.equal((await stock(2)).amount_stock, 5);
        await assertInventoryBalances();
    });

    it("needs a reason, and stores it with the staff member", async () => {
        const id = await placeOrder();
        assert.equal((await patch(`${id}/cancel`, {})).status, 400);
        assert.equal((await stock(1)).amount_stock, 6);

        const { data } = await patch(`${id}/cancel`, { reason: "Not collected" });
        assert.equal(data.order.status, "CANCELLED");
        assert.equal(data.order.status_reason, "Not collected");
        assert.equal(data.order.history.at(-1).by.email, USERS.staff);
    });

    it("is refused after handover, because the equipment has left the depot", async () => {
        const order = await handedOverOrder();
        assert.equal((await patch(`${order._id}/cancel`, { reason: "Too late" })).status, 409);
        assert.equal((await stock(1)).amount_stock, 6);
    });
});

describe("rejecting a request", () => {
    it("restores stock once and stores the reason", async () => {
        const id = await placeOrder();
        assert.equal((await patch(`${id}/reject`, { reason: " " })).status, 400);
        // reject and cancel race: only one may put the stock back
        const results = await Promise.all([
            patch(`${id}/reject`, { reason: "Clashes with exams" }),
            patch(`${id}/cancel`, { reason: "Student asked" }),
        ]);
        assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
        assert.equal((await stock(1)).amount_stock, 10);
        await assertInventoryBalances();
    });

    it("is refused once the order is approved", async () => {
        const order = await approvedOrder();
        assert.equal((await patch(`${order._id}/reject`, { reason: "Changed mind" })).status, 409);
        assert.equal((await stock(1)).amount_stock, 6);
    });
});

describe("packing and handover", () => {
    it("refuses to pack or hand over an order that is not approved", async () => {
        const id = await placeOrder();
        const { data } = await t.request("GET", `/staff/orders/${id}`, { cookie: staff });
        const itemId = data.order.items[0]._id;
        assert.equal((await patch(`${id}/items/${itemId}/pack`, { packed: true, condition: "GOOD" })).status, 409);
        assert.equal((await patch(`${id}/handover`)).status, 409);
    });

    it("refuses handover while any item is unpacked", async () => {
        const order = await approvedOrder();
        await patch(`${order._id}/items/${order.items[0]._id}/pack`, { packed: true, condition: "GOOD" });
        const { status, data } = await patch(`${order._id}/handover`);
        assert.equal(status, 409);
        assert.match(data.error, /pack every item/i);
    });

    it("records condition when packed and clears it when unpacked", async () => {
        const order = await approvedOrder();
        const path = `${order._id}/items/${order.items[0]._id}/pack`;
        let { data } = await patch(path, { packed: true, condition: "EXCELLENT", notes: "New bulb" });
        assert.equal(data.order.items[0].condition_out_rating, "EXCELLENT");
        assert.equal(data.order.items[0].condition_out_notes, "New bulb");
        assert.equal(data.order.items[1].packed, false);
        ({ data } = await patch(path, { packed: false }));
        assert.equal(data.order.items[0].packed, false);
        assert.equal(data.order.items[0].condition_out_rating, null);
    });

    it("rejects a damaged condition, a non-boolean flag and an unknown item", async () => {
        const order = await approvedOrder();
        const path = `${order._id}/items/${order.items[0]._id}/pack`;
        assert.equal((await patch(path, { packed: true, condition: "DAMAGED" })).status, 400);
        assert.equal((await patch(path, { packed: "yes", condition: "GOOD" })).status, 400);
        const unknown = `${order._id}/items/64b000000000000000000001/pack`;
        assert.equal((await patch(unknown, { packed: true, condition: "GOOD" })).status, 404);
    });

    it("hands over once and records who issued it", async () => {
        const order = await handedOverOrder();
        assert.equal(order.status, "CONFIRMED");
        assert.equal(order.issue_staff.email, USERS.staff);
        assert.ok(order.handed_over_at);
        assert.equal((await patch(`${order._id}/handover`)).status, 409);
    });
});

describe("returns", () => {
    it("goes from a partial to a full return with the right stock", async () => {
        let order = await handedOverOrder();
        let res = await post(`${order._id}/returns`, returnBody(order, [[0, 3]]));
        assert.equal(res.status, 201);
        assert.equal(res.data.order.status, "PARTIALLY_RETURNED");
        assert.equal(res.data.order.items[0].qty_outstanding, 1);
        assert.equal((await stock(1)).amount_stock, 9);
        await assertInventoryBalances();

        order = res.data.order;
        res = await post(`${order._id}/returns`, returnBody(order, [[0, 1], [1, 2]]));
        assert.equal(res.data.order.status, "RETURNED");
        assert.equal((await stock(1)).amount_stock, 10);
        assert.equal((await stock(2)).amount_stock, 5);
        await assertInventoryBalances();

        order = res.data.order;
        assert.equal((await post(`${order._id}/returns`, returnBody(order, [[0, 1]]))).status, 409);
    });

    it("refuses more than is still out and changes nothing", async () => {
        const order = await handedOverOrder();
        const over = await post(`${order._id}/returns`, returnBody(order, [[1, 2], [0, 5]]));
        assert.equal(over.status, 409);
        // two lines for one item that only go over the limit together
        const split = await post(`${order._id}/returns`, returnBody(order, [[0, 3], [0, 2]]));
        assert.equal(split.status, 409);
        assert.equal((await stock(1)).amount_stock, 6);
        assert.equal((await stock(2)).amount_stock, 3);
        const saved = await t.BorrowOrder.findById(order._id).lean();
        assert.equal(saved.status, "CONFIRMED");
        assert.equal(saved.items[1].return_logs.length, 0);
    });

    it("applies a double click only once", async () => {
        const order = await handedOverOrder();
        const body = returnBody(order, [[0, 1]]);
        const results = await Promise.all([1, 2, 3].map(() => post(`${order._id}/returns`, body)));
        assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409]);
        assert.equal((await post(`${order._id}/returns`, body)).status, 409);
        assert.equal((await stock(1)).amount_stock, 7);
    });

    it("keeps damaged and missing units out of the available stock", async () => {
        const order = await handedOverOrder();
        const { data } = await post(`${order._id}/returns`, returnBody(order, [
            [0, 1, "GOOD"], [0, 2, "BROKEN", "Cracked lens"], [0, 1, "MISSING", "Lost at venue"], [1, 2],
        ]));
        assert.equal(data.order.status, "RETURNED");
        const product = await stock(1);
        assert.equal(product.amount_stock, 7);
        assert.equal(product.damaged_stock, 2);
        assert.equal(product.missing_stock, 1);
        assert.equal(product.total_stock, 10);
        await assertInventoryBalances();
    });

    it("validates quantity, condition, notes, version and lines", async () => {
        const order = await handedOverOrder();
        const send = (body) => post(`${order._id}/returns`, body);
        assert.equal((await send(returnBody(order, [[0, 0]]))).status, 400);
        assert.equal((await send(returnBody(order, [[0, 1.5]]))).status, 400);
        assert.equal((await send(returnBody(order, [[0, 1, "PERFECT"]]))).status, 400);
        assert.equal((await send(returnBody(order, [[0, 1, "DAMAGED"]]))).status, 400);
        assert.equal((await send({ ...returnBody(order, [[0, 1]]), version: undefined })).status, 400);
        assert.equal((await send({ version: order.version, lines: [] })).status, 400);
        assert.equal((await stock(1)).amount_stock, 6);
    });

    it("refuses a return before handover", async () => {
        const order = await approvedOrder();
        assert.equal((await post(`${order._id}/returns`, returnBody(order, [[0, 1]]))).status, 409);
    });
});

describe("calculated labels", () => {
    it("marks handed-over orders past their due date as overdue", async () => {
        const order = await handedOverOrder();
        assert.equal(order.is_overdue, false);
        await t.BorrowOrder.updateOne({ _id: order._id }, { due_date: new Date(Date.now() - 1000) });
        const { data } = await t.request("GET", "/staff/orders", { cookie: staff });
        assert.equal(data.due_queue[0].is_overdue, true);
        assert.equal((await assertInventoryBalances()).totals.overdue, 6);
    });

    it("marks approved orders not collected within 3 days", async () => {
        const order = await approvedOrder();
        assert.equal(order.is_uncollected, false);
        const fourDaysAgo = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000);
        await t.BorrowOrder.updateOne({ _id: order._id }, { approved_at: fourDaysAgo });
        const { data } = await t.request("GET", `/staff/orders/${order._id}`, { cookie: staff });
        assert.equal(data.order.is_uncollected, true);
    });
});
