import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { dateFromToday, startTestApp, USERS } from "./helpers/testApp.js";

/*
 * Partitions for events, event-linked checkout and the student's order list
 *   caller: logged out, staff, owner, another student
 *   event date: past, today, in range, more than 4 months ahead, not a real day
 *   due date: before the event, on or after it
 */

let t;
let student;
let other;
let staff;

before(async () => {
    t = await startTestApp("events");
    [student, other, staff] = await Promise.all(
        [USERS.student, USERS.otherStudent, USERS.staff].map((email) => t.login(email))
    );
});
after(() => t.stop());

beforeEach(async () => {
    await Promise.all([t.Product.deleteMany({}), t.BorrowOrder.deleteMany({})]);
    await t.Product.create({ prod_id: 1, name: "Spotlight", description: "Test light", amount_stock: 10 });
});

const valid = (extra = {}) => ({ name: "Music Night", venue: "Auditorium", event_date: dateFromToday(5), ...extra });
const checkout = (cookie, body = {}) => t.request("POST", "/checkout", {
    cookie, body: { items: [{ prod_id: 1, quantity: 2 }], return_date: dateFromToday(7), ...body },
});

describe("events", () => {
    it("are for logged-in students only", async () => {
        for (const [method, path] of [["GET", "/event"], ["POST", "/event"], ["PUT", "/event/x"], ["DELETE", "/event/x"]]) {
            assert.equal((await t.request(method, path)).status, 401);
            assert.equal((await t.request(method, path, { cookie: staff })).status, 403);
        }
    });

    it("validate name, venue and date", async () => {
        const send = async (extra) => (await t.request("POST", "/event", { cookie: student, body: valid(extra) })).status;
        assert.equal(await send({ event_date: dateFromToday(0) }), 201);
        assert.equal(await send({ name: "" }), 400);
        assert.equal(await send({ venue: { $gt: "" } }), 400);
        assert.equal(await send({ event_date: dateFromToday(-1) }), 400);
        assert.equal(await send({ event_date: dateFromToday(200) }), 400);
        assert.equal(await send({ event_date: `${new Date().getUTCFullYear() + 1}-02-31` }), 400);
    });

    it("belong to the session user and are hidden from other students", async () => {
        const id = await t.createEvent(student);
        const mine = await t.request("GET", "/event", { cookie: student });
        assert.ok(mine.data.events.some((event) => event._id === id));
        const theirs = await t.request("GET", "/event", { cookie: other });
        assert.ok(!theirs.data.events.some((event) => event._id === id));
        assert.equal((await t.request("PUT", `/event/${id}`, { cookie: other, body: valid() })).status, 404);
        assert.equal((await t.request("DELETE", `/event/${id}`, { cookie: other })).status, 404);
    });

    it("can be edited and deleted by the owner", async () => {
        const id = await t.createEvent(student);
        const edited = await t.request("PUT", `/event/${id}`, { cookie: student, body: valid({ venue: "Lawn" }) });
        assert.equal(edited.data.event.venue, "Lawn");
        assert.equal((await t.request("DELETE", `/event/${id}`, { cookie: student })).status, 200);
        assert.equal((await t.request("DELETE", `/event/${id}`, { cookie: student })).status, 404);
        assert.equal((await t.request("DELETE", "/event/bad-id", { cookie: student })).status, 400);
    });

    it("cannot be deleted, or moved past the due date, while equipment is requested", async () => {
        const id = await t.createEvent(student, 2);
        assert.equal((await checkout(student, { event_id: id })).status, 200);
        assert.equal((await t.request("DELETE", `/event/${id}`, { cookie: student })).status, 409);
        const move = (days) => t.request("PUT", `/event/${id}`, { cookie: student, body: valid({ event_date: dateFromToday(days) }) });
        assert.equal((await move(20)).status, 409);
        assert.equal((await move(7)).status, 200);
    });
});

describe("event-linked checkout", () => {
    it("needs one of the student's own events", async () => {
        const id = await t.createEvent(student);
        assert.equal((await checkout(student)).status, 400);
        assert.equal((await checkout(other, { event_id: id })).status, 404);
        assert.equal((await checkout(student, { event_id: { $ne: null } })).status, 400);
        assert.equal((await t.Product.findOne({ prod_id: 1 })).amount_stock, 10);
        assert.equal((await checkout(student, { event_id: id })).status, 200);
    });

    it("refuses a return date before the event", async () => {
        const event_id = await t.createEvent(student, 5);
        assert.equal((await checkout(student, { event_id, return_date: dateFromToday(4) })).status, 400);
        assert.equal((await checkout(student, { event_id, return_date: dateFromToday(5) })).status, 200);
    });

    it("is refused to staff", async () => {
        assert.equal((await checkout(staff, {})).status, 403);
    });

    it("never sells the last units twice", async () => {
        const event_id = await t.createEvent(student);
        const items = [{ prod_id: 1, quantity: 6 }];
        const results = await Promise.all([1, 2, 3].map(() => checkout(student, { event_id, items })));
        assert.deepEqual(results.map((r) => r.status).sort(), [200, 409, 409]);
        assert.equal((await t.Product.findOne({ prod_id: 1 })).amount_stock, 4);
    });
});

describe("GET /user/orders", () => {
    it("shows students only their own orders, without staff details", async () => {
        const event_id = await t.createEvent(student);
        const { data } = await checkout(student, { event_id });
        await t.request("PATCH", `/staff/orders/${data.order_id}/reject`, { cookie: staff, body: { reason: "Too late" } });

        const mine = await t.request("GET", "/user/orders", { cookie: student });
        assert.equal(mine.data.orders.length, 1);
        assert.equal(mine.data.orders[0].event.name, "Spring Gala");
        assert.equal(mine.data.orders[0].status_reason, "Too late");
        assert.equal(mine.data.orders[0].history[0].by, undefined);
        assert.equal((await t.request("GET", "/user/orders", { cookie: other })).data.orders.length, 0);
        assert.equal((await t.request("GET", "/user/orders")).status, 401);
        assert.equal((await t.request("GET", "/user/orders", { cookie: staff })).status, 403);
    });
});
