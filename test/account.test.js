import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { PASSWORD, startTestApp, USERS } from "./helpers/testApp.js";

/*
 * Partitions for accounts and sessions
 *   registration email: new, already used, outside the university, look-alike domain
 *   password: too short, valid, too long
 *   session: none, active, ended
 */

let t;
before(async () => { t = await startTestApp("account"); });
after(() => t.stop());

const register = (extra) => t.request("POST", "/user/register", {
    body: { name: "Test Student", email: "new.student@nust.edu.pk", password: "LongEnough1", ...extra },
});

describe("registration", () => {
    it("creates a logged-in student, even if the request asks for staff", async () => {
        const { status, data, headers } = await register({ role: "staff", isStaff: true });
        assert.equal(status, 201);
        assert.equal(data.user.role, "student");
        assert.equal(JSON.stringify(data).includes("password"), false);
        const cookie = headers.get("set-cookie").split(";")[0];
        assert.equal((await t.request("GET", "/staff/orders", { cookie })).status, 403);
    });

    it("refuses a used email with 409", async () => {
        assert.equal((await register({ email: USERS.student.toUpperCase() })).status, 409);
    });

    it("rejects invalid input with 400", async () => {
        const cases = [
            { email: "someone@gmail.com" }, { email: "a@nust.edu.pk.evil.com" }, { email: "@nust.edu.pk" },
            { email: { $gt: "" } }, { password: "short" }, { password: "x".repeat(73) }, { name: "" },
        ];
        for (const extra of cases) assert.equal((await register(extra)).status, 400, JSON.stringify(extra));
    });
});

describe("sessions", () => {
    it("GET /user/me returns the user, and null when logged out", async () => {
        assert.equal((await t.request("GET", "/user/me")).data.user, null);
        for (const email of [USERS.student, USERS.staff]) {
            const { data } = await t.request("GET", "/user/me", { cookie: await t.login(email) });
            assert.equal(data.user.email, email);
            assert.equal(data.user.password_hash, undefined);
        }
    });

    it("logout ends the session on the server", async () => {
        const cookie = await t.login(USERS.staff);
        assert.equal((await t.request("GET", "/staff/orders", { cookie })).status, 200);
        assert.equal((await t.request("POST", "/user/logout", { cookie })).status, 200);
        assert.equal((await t.request("GET", "/staff/orders", { cookie })).status, 401);
    });

    it("uses an HttpOnly, SameSite cookie", async () => {
        const { headers } = await t.request("POST", "/user/login", { body: { email: USERS.student, password: PASSWORD } });
        assert.match(headers.get("set-cookie"), /HttpOnly/i);
        assert.match(headers.get("set-cookie"), /SameSite=Lax/i);
    });

    it("keeps the student and staff login pages separate", async () => {
        const staffAtStudent = await t.request("POST", "/user/login", { body: { email: USERS.staff, password: PASSWORD } });
        assert.equal(staffAtStudent.status, 403);
        assert.equal(staffAtStudent.data.code, "STAFF_PORTAL_REQUIRED");
        const studentAtStaff = await t.request("POST", "/staff/login", { body: { email: USERS.student, password: PASSWORD } });
        assert.equal(studentAtStaff.status, 403);
    });
});

describe("protection", () => {
    it("blocks password guessing with 429, for that account only", async () => {
        const guess = () => t.request("POST", "/user/login", { body: { email: "victim@nust.edu.pk", password: "wrong-one" } });
        for (let i = 0; i < 10; i++) assert.equal((await guess()).status, 401);
        assert.equal((await guess()).status, 429);
        await t.login(USERS.student);
    });

    it("sends security headers and allows only the known website", async () => {
        const { headers } = await t.request("GET", "/product");
        assert.equal(headers.get("x-content-type-options"), "nosniff");
        assert.equal(headers.get("x-powered-by"), null);
        const response = await fetch(`${t.baseUrl}/product`, { headers: { Origin: "https://evil.example" } });
        assert.notEqual(response.headers.get("access-control-allow-origin"), "https://evil.example");
    });

    it("answers unknown paths and broken JSON with JSON errors", async () => {
        assert.equal((await t.request("GET", "/nothing-here")).status, 404);
        const response = await fetch(`${t.baseUrl}/user/login`, {
            method: "POST", headers: { "Content-Type": "application/json" }, body: "{broken",
        });
        assert.equal(response.status, 400);
        assert.equal((await response.json()).ok, false);
    });
});
