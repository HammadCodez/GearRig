import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { dateFromToday, startTestApp, USERS } from "./helpers/testApp.js";

/*
 * Partitions for reconciliation and manual stock corrections
 *   action: every known action, unknown, a name inherited from Object
 *   quantity: valid, zero, more than the source count holds
 *   note: present, missing
 *   product: known, unknown, malformed ID
 */

let t;
let staff;
let student;

before(async () => {
    t = await startTestApp("inventory");
    staff = await t.login(USERS.staff);
    student = await t.login(USERS.student);
});
after(() => t.stop());

beforeEach(async () => {
    await Promise.all([t.Product.deleteMany({}), t.BorrowOrder.deleteMany({})]);
    await t.Product.create({
        prod_id: 1, name: "Microphone", description: "Test mic",
        amount_stock: 10, total_stock: 15, damaged_stock: 3, missing_stock: 2,
    });
});

const adjust = (body, prodId = 1) =>
    t.request("POST", `/staff/inventory/${prodId}/adjustments`, { cookie: staff, body: { note: "Stock count", ...body } });

async function inventoryRow() {
    const { status, data } = await t.request("GET", "/staff/inventory", { cookie: staff });
    assert.equal(status, 200);
    return { ...data.rows[0], balanced: data.balanced };
}

describe("reconciliation", () => {
    it("counts pending orders as reserved", async () => {
        const event_id = await t.createEvent(student);
        await t.request("POST", "/checkout", {
            cookie: student, body: { items: [{ prod_id: 1, quantity: 4 }], return_date: dateFromToday(3), event_id },
        });
        const row = await inventoryRow();
        assert.equal(row.available, 6);
        assert.equal(row.reserved, 4);
        assert.equal(row.on_loan, 0);
        assert.equal(row.balanced, true);
    });

    it("reports a difference when the numbers do not add up", async () => {
        await t.Product.updateOne({ prod_id: 1 }, { $inc: { amount_stock: -1 } });
        const row = await inventoryRow();
        assert.equal(row.difference, 1);
        assert.equal(row.balanced, false);
    });
});

describe("stock corrections", () => {
    // action, quantity, expected [total, available, damaged, missing]
    const cases = [
        ["ADD", 5, [20, 15, 3, 2]],
        ["REMOVE", 4, [11, 6, 3, 2]],
        ["MARK_DAMAGED", 2, [15, 8, 5, 2]],
        ["REPAIRED", 3, [15, 13, 0, 2]],
        ["FOUND", 1, [15, 11, 3, 1]],
        ["WRITE_OFF_DAMAGED", 2, [13, 10, 1, 2]],
        ["WRITE_OFF_MISSING", 2, [13, 10, 3, 0]],
    ];
    for (const [action, quantity, expected] of cases) {
        it(`${action} moves the units and keeps the total balanced`, async () => {
            assert.equal((await adjust({ action, quantity })).status, 201);
            const row = await inventoryRow();
            assert.deepEqual([row.total, row.available, row.damaged, row.missing], expected);
            assert.equal(row.balanced, true);
        });
    }

    it("gives 409 when there are not enough units, and changes nothing", async () => {
        for (const [action, quantity] of [["REMOVE", 11], ["REPAIRED", 4], ["FOUND", 3]]) {
            assert.equal((await adjust({ action, quantity })).status, 409);
        }
        const row = await inventoryRow();
        assert.deepEqual([row.total, row.available, row.damaged, row.missing], [15, 10, 3, 2]);
    });

    it("cannot repair the same unit twice when requests arrive together", async () => {
        const results = await Promise.all([1, 2, 3].map(() => adjust({ action: "REPAIRED", quantity: 3 })));
        assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409]);
        assert.equal((await inventoryRow()).available, 13);
    });

    it("rejects invalid input", async () => {
        assert.equal((await adjust({ action: "STEAL", quantity: 1 })).status, 400);
        assert.equal((await adjust({ action: "constructor", quantity: 1 })).status, 400);
        assert.equal((await adjust({ action: "ADD", quantity: 0 })).status, 400);
        assert.equal((await adjust({ action: "ADD", quantity: "5" })).status, 400);
        assert.equal((await adjust({ action: "ADD", quantity: 1, note: "" })).status, 400);
        assert.equal((await adjust({ action: "ADD", quantity: 1 }, "abc")).status, 400);
        assert.equal((await adjust({ action: "ADD", quantity: 1 }, 999)).status, 404);
    });

    it("keeps an audit record with the staff member", async () => {
        await adjust({ action: "FOUND", quantity: 1, note: "Behind the stage" });
        const { data } = await t.request("GET", "/staff/inventory/adjustments", { cookie: staff });
        assert.equal(data.adjustments[0].action, "FOUND");
        assert.equal(data.adjustments[0].note, "Behind the stage");
        assert.equal(data.adjustments[0].staff.email, USERS.staff);
    });
});
