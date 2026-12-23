/*
 * Starts the real Express app on a free port with its own temporary database.
 * Each test file uses a different database, so files can run at the same time and never
 * touch the development data. Only MongoDB has to be running.
 */
import assert from "node:assert/strict";

const MONGO_SERVER = process.env.TEST_MONGODB_SERVER || "mongodb://127.0.0.1:27017";

export const PASSWORD = "Student1";
export const USERS = {
    student: "aa.bese24seecs@nust.edu.pk",
    otherStudent: "bb.bese26seecs@nust.edu.pk",
    staff: "tariq.depot@nust.edu.pk",
};

export async function startTestApp(name) {
    const dbName = `gearrig_test_${name}_${process.pid}`;
    // Must be set before the app is imported, because the app reads them on import
    process.env.MONGODB_URI = `${MONGO_SERVER}/${dbName}`;
    process.env.NODE_ENV = "test";
    process.env.SESSION_SECRET = "test-only-secret";

    const { default: app } = await import("../../backend/app.js");
    const { connectDB } = await import("../../backend/config/db.js");
    const { default: mongoose } = await import("../../backend/node_modules/mongoose/index.js");
    const { default: bcrypt } = await import("../../backend/node_modules/bcryptjs/index.js");
    const { default: User } = await import("../../backend/models/User.js");
    const { default: Product } = await import("../../backend/models/Product.js");
    const { default: BorrowOrder } = await import("../../backend/models/BorrowOrder.js");

    await connectDB();
    await Promise.all([User.init(), Product.init(), BorrowOrder.init()]);

    const password_hash = await bcrypt.hash(PASSWORD, 4);
    await User.create(Object.entries(USERS).map(([key, email]) => ({
        email, password_hash, role: key === "staff" ? "staff" : "student",
    })));

    const server = await new Promise((resolve) => {
        const listening = app.listen(0, "127.0.0.1", () => resolve(listening));
    });
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    async function request(method, path, { cookie, body } = {}) {
        const response = await fetch(`${baseUrl}${path}`, {
            method,
            headers: {
                ...(body === undefined ? {} : { "Content-Type": "application/json" }),
                ...(cookie ? { Cookie: cookie } : {}),
            },
            body: body === undefined ? undefined : JSON.stringify(body),
        });
        const data = await response.json();
        return { status: response.status, headers: response.headers, data };
    }

    async function login(email, path = email === USERS.staff ? "/staff/login" : "/user/login") {
        const { status, headers } = await request("POST", path, { body: { email, password: PASSWORD } });
        assert.equal(status, 200, `login failed for ${email}`);
        return headers.get("set-cookie").split(";")[0];
    }

    async function createEvent(cookie, daysAhead = 1) {
        const { status, data } = await request("POST", "/event", {
            cookie, body: { name: "Spring Gala", venue: "Main Hall", event_date: dateFromToday(daysAhead) },
        });
        assert.equal(status, 201, JSON.stringify(data));
        return data.event._id;
    }

    async function stop() {
        server.closeAllConnections();
        await new Promise((resolve) => server.close(resolve));
        assert.equal(mongoose.connection.name, dbName);
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    }

    return { baseUrl, request, login, createEvent, stop, mongoose, User, Product, BorrowOrder };
}

export function dateFromToday(days) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}
