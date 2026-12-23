import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { dateFromToday, startTestApp, USERS } from "./helpers/testApp.js";

/*
 * Partitions for equipment management
 *   caller: logged out, student, staff
 *   fields: valid, missing, wrong type
 *   product: active, retired, unknown
 */

let t;
let staff;
let student;

before(async () => {
    t = await startTestApp("products");
    [staff, student] = await Promise.all([t.login(USERS.staff), t.login(USERS.student)]);
});
after(() => t.stop());
beforeEach(() => t.Product.deleteMany({}));

const input = (extra = {}) => ({
    name: "Fog Machine", description: "400W with remote", categories: ["Staging"], colours: ["Black"], quantity: 3, ...extra,
});
const create = (extra) => t.request("POST", "/staff/products", { cookie: staff, body: input(extra) });
const update = (id, extra) => t.request("PUT", `/staff/products/${id}`, { cookie: staff, body: input(extra) });

describe("equipment management", () => {
    it("is for staff only", async () => {
        for (const [method, path] of [["POST", "/staff/products"], ["PUT", "/staff/products/1"]]) {
            assert.equal((await t.request(method, path, { body: input() })).status, 401);
            assert.equal((await t.request(method, path, { cookie: student, body: input() })).status, 403);
        }
    });

    it("adds equipment that borrowers can see, with every unit on the shelf", async () => {
        const { status, data } = await create();
        assert.equal(status, 201);
        assert.equal(data.product.total_stock, 3);
        const list = await t.request("GET", "/product");
        assert.equal(list.data.count, 1);
        assert.equal(list.data.data[0].amount_stock, 3);
    });

    it("gives different numbers to products added at the same time", async () => {
        const results = await Promise.all([create(), create(), create()]);
        assert.deepEqual(results.map((r) => r.status), [201, 201, 201]);
        assert.equal(new Set(results.map((r) => r.data.product.prod_id)).size, 3);
    });

    it("edits details but never the stock counts", async () => {
        const { data } = await create();
        const res = await update(data.product.prod_id, { name: "Haze Machine", amount_stock: 999, total_stock: 999 });
        assert.equal(res.data.product.name, "Haze Machine");
        assert.equal(res.data.product.amount_stock, 3);
        assert.equal(res.data.product.total_stock, 3);
    });

    it("hides retired equipment and refuses to lend it", async () => {
        const { data } = await create();
        const id = data.product.prod_id;
        await update(id, { is_active: false });
        assert.equal((await t.request("GET", "/product")).data.count, 0);
        const { status } = await t.request("POST", "/checkout", {
            cookie: student,
            body: { items: [{ prod_id: id, quantity: 1 }], return_date: dateFromToday(3), event_id: await t.createEvent(student) },
        });
        assert.equal(status, 409);
        await update(id, { is_active: true });
        assert.equal((await t.request("GET", "/product")).data.count, 1);
    });

    it("rejects invalid input", async () => {
        const cases = [{ name: "" }, { description: 5 }, { quantity: 0 }, { quantity: 2.5 }, { categories: "Staging" }, { colours: [1] }];
        for (const extra of cases) assert.equal((await create(extra)).status, 400, JSON.stringify(extra));
        assert.equal((await update(1, { is_active: "no" })).status, 400);
        assert.equal((await update("abc")).status, 400);
        assert.equal((await update(12345)).status, 404);
    });
});
