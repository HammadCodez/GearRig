
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { startTestApp } from "./helpers/testApp.js";

let testApp;
let mongoose;
let LOGIN_URL;
let CHECKOUT_URL;

const TEST_CREDENTIALS = {
  email: 'aa.bese24seecs@nust.edu.pk',
  password: 'Student1',
};

const TEST_PRODUCT = {
    name: 'Checkout Partition Test Item',
    description: 'Automated test product',
    amount_stock: 10,
};


/***
 * Checkout Partitions: 
 *      session cookie: valid (authenticated), missing/invalid (unauthenticated)
 *      csrf_token: valid, invalid
 *      user_id: valid authenticated, invalid doesnt exist, 
 *      product: exists, does not exist
 *      quantity: <= stock, > stock
 *      returnDate: 
 *          illegal past date, 4 months ahead
 *          legal range present upto 4 months into the future
 *      Products: 1, >1, none
 */

let sessionCookie = "";
let validUserId = null;
let testProdId = null;
let testProductObjectId = null;
let suiteStartDate = null;
let testEventId = null;

function formatUtcDate(date) {
    return date.toISOString().slice(0, 10);
}

function getPastReturnDate(daysAgo = 3) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() - daysAgo);
    return formatUtcDate(date);
}

function getValidReturnDate(daysAhead = 7) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + daysAhead);
    return formatUtcDate(date);
}

function getTooFarFutureReturnDate(monthsAhead = 4, extraDays = 5) {
    const date = new Date();
    date.setUTCMonth(date.getUTCMonth() + monthsAhead);
    date.setUTCDate(date.getUTCDate() + extraDays);
    return formatUtcDate(date);
}

async function parseJsonSafe(response) {
    const rawText = await response.text();
    try {
        return JSON.parse(rawText);
    } catch {
        throw new Error(`Expected JSON from ${response.url}, 
            got HTTP ${response.status}: ${rawText.slice(0, 200)}`);
    }
}

async function loginAndInitSession(email, password) {
    const response = await fetch(LOGIN_URL, {
        method: "POST",
        headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        },
        body: JSON.stringify({ email, password }),
    });

    const setCookie = response.headers.get("set-cookie") || "";
    if (setCookie) {
        sessionCookie = setCookie.split(";")[0];
    }

    const data = await parseJsonSafe(response);
    assert.equal(response.status, 200, `Initial login failed: ${JSON.stringify(data)}`);
    assert.equal(data.ok, true);
    assert.equal(data.authorized, true);
    assert.ok(sessionCookie.startsWith("gearrig_db="), "Missing gearrig_db cookie");

    validUserId = data.user.user_id;
}

function getProductCollection() {
    return mongoose.connection.collection("products");
}

function getBorrowOrderCollection() {
    return mongoose.connection.collection("borroworders");
}

async function seedTestProduct() {
    const col = getProductCollection();
    const latest = await col
        .find({}, { projection: { prod_id: 1 } })
        .sort({ prod_id: -1 })
        .limit(1)
        .toArray();

    testProdId = Number(latest[0]?.prod_id ?? 1000) + 1;

    const insertRes = await col.insertOne({
        prod_id: testProdId,
        name: TEST_PRODUCT.name,
        description: TEST_PRODUCT.description,
        amount_stock: TEST_PRODUCT.amount_stock,
    });

    testProductObjectId = insertRes.insertedId;
    assert.ok(testProductObjectId, "Failed to seed test product");
}

async function resetTestProductStock(stock = TEST_PRODUCT.amount_stock) {
    await getProductCollection().updateOne(
        { _id: testProductObjectId },
        { $set: { amount_stock: stock } }
    );
}

async function getTestProductFromDb() {
    return getProductCollection().findOne({ _id: testProductObjectId });
}

async function getOrderFromDb(orderId) {
    if (!orderId || !mongoose.Types.ObjectId.isValid(String(orderId))) {
        return null;
    }
    return getBorrowOrderCollection().findOne({
        _id: new mongoose.Types.ObjectId(String(orderId)),
    });
}

async function cleanupSuiteRecords() {
    if (testProductObjectId) {
        await getBorrowOrderCollection().deleteMany({
            "items.product": testProductObjectId,
            ...(suiteStartDate ? { order_date: { $gte: suiteStartDate } } : {}),
        });
        await getProductCollection().deleteOne({ _id: testProductObjectId });
    }
}

async function sendCheckoutRequest({
    cookie = sessionCookie,
    userId = validUserId,
    items = [],
    returnDate = getValidReturnDate(7),
} = {}) {
    const headers = {
        "Content-Type": "application/json",
        Accept: "application/json",
    };

    if (cookie) {
        headers.Cookie = cookie;
    }

    const response = await fetch(CHECKOUT_URL, {
        method: "POST",
        headers,
        body: JSON.stringify({
            userId,
            items,
            return_date: returnDate,
            event_id: testEventId,
        }),
    });

    const data = await parseJsonSafe(response);
    return { status: response.status, data };
}

// Happy path: valid session, existing product, qty <= stock, valid return_date
async function testCheckoutValidSessionExistingProductQtyInStockValidDate() {
    await resetTestProductStock(10);
    const validDate = getValidReturnDate(7);

    const { status, data } = await sendCheckoutRequest({
        cookie: sessionCookie,
        userId: validUserId,
        items: [{ prod_id: testProdId, quantity: 4 }],
        returnDate: validDate,
    });

    assert.equal(status, 200);
    assert.equal(data.ok, true);
    assert.equal(data.issue_staff_id, null);

    const prod = await getTestProductFromDb();
    assert.equal(prod.amount_stock, 6);

    const order = await getOrderFromDb(data.order_id);
    assert.ok(order);
    assert.equal(order.status, "PENDING");
    assert.equal(order.issue_staff, null);
    assert.equal(order.items.length, 1);
    assert.equal(order.items[0].prod_id, testProdId);
    assert.equal(order.items[0].qty_borrowed, 4);
}

// Illegal past return_date
async function testCheckoutPastReturnDateRejected() {
    await resetTestProductStock(10);

    const { status, data } = await sendCheckoutRequest({
        cookie: sessionCookie,
        userId: validUserId,
        items: [{ prod_id: testProdId, quantity: 2 }],
        returnDate: getPastReturnDate(3),
    });

    assert.equal(status, 400);
    assert.equal(data.ok, false);

    const prod = await getTestProductFromDb();
    assert.equal(prod.amount_stock, 10);
}

// Illegal future return_date: 4+ months in the future
async function testCheckoutFourPlusMonthsFutureReturnDateRejected() {
    await resetTestProductStock(10);

    const { status, data } = await sendCheckoutRequest({
        cookie: sessionCookie,
        userId: validUserId,
        items: [{ prod_id: testProdId, quantity: 2 }],
        returnDate: getTooFarFutureReturnDate(4, 5),
    });

    assert.equal(status, 400);
    assert.equal(data.ok, false);

    const prod = await getTestProductFromDb();
    assert.equal(prod.amount_stock, 10);
}

// Existing product, quantity > stock, valid return_date
async function testCheckoutExistingProductQtyExceedsStock() {
    await resetTestProductStock(10);

    const { status, data } = await sendCheckoutRequest({
        cookie: sessionCookie,
        userId: validUserId,
        items: [{ prod_id: testProdId, quantity: 11 }],
        returnDate: getValidReturnDate(7),
    });

    assert.equal(status, 409);
    assert.equal(data.ok, false);

    const prod = await getTestProductFromDb();
    assert.equal(prod.amount_stock, 10);
}

// Non-existent product, quantity <= stock, valid return_date
async function testCheckoutNonExistentProductQtyInStock() {
    await resetTestProductStock(10);

    const { status, data } = await sendCheckoutRequest({
        cookie: sessionCookie,
        userId: validUserId,
        items: [{ prod_id: 999999, quantity: 1 }],
        returnDate: getValidReturnDate(7),
    });

    assert.ok([400, 404, 409, 500].includes(status));
    assert.equal(data.ok, false);

    const prod = await getTestProductFromDb();
    assert.equal(prod.amount_stock, 10);
}

// Unauthenticated session (no cookie)
async function testCheckoutUnauthenticatedRejected() {
    await resetTestProductStock(10);

    const { status, data } = await sendCheckoutRequest({
        cookie: "",
        userId: validUserId,
        items: [{ prod_id: testProdId, quantity: 2 }],
        returnDate: getValidReturnDate(7),
    });

    assert.equal(status, 401);
    assert.equal(data.ok, false);

    const prod = await getTestProductFromDb();
    assert.equal(prod.amount_stock, 10);
}

// Merged partition: existing + non-existent product combined, quantity > stock
async function testCheckoutMergedExistingAndNonExistentProductQtyExceedsStock() {
    await resetTestProductStock(10);

    const { status, data } = await sendCheckoutRequest({
        cookie: sessionCookie,
        userId: validUserId,
        items: [
            { prod_id: testProdId, quantity: 20 },
            { prod_id: 999999, quantity: 5 },
        ],
        returnDate: getValidReturnDate(7),
    });

    assert.ok([400, 404, 409, 500].includes(status));
    assert.equal(data.ok, false);

    const prod = await getTestProductFromDb();
    assert.equal(prod.amount_stock, 10);
}


// valid session, no product
async function testCheckoutValidSessionNoproductValidReturnDate() {
    await resetTestProductStock(10);

    const { status, data } = await sendCheckoutRequest({
        cookie: sessionCookie,
        userId: validUserId,
        items: [],
        returnDate: getValidReturnDate(7),
    });

    assert.ok([400, 404, 409, 500].includes(status));
    assert.equal(data.ok, false);

    const prod = await getTestProductFromDb();
    assert.equal(prod.amount_stock, 10);
}


describe("POST /checkout partition tests", () => {
  before(async () => {
        suiteStartDate = new Date();
        testApp = await startTestApp("checkout");
        mongoose = testApp.mongoose;
        LOGIN_URL = `${testApp.baseUrl}/user/login`;
        CHECKOUT_URL = `${testApp.baseUrl}/checkout`;
        await loginAndInitSession(TEST_CREDENTIALS.email, TEST_CREDENTIALS.password);
        await seedTestProduct();
        testEventId = await testApp.createEvent(sessionCookie);
    });

    after(async () => {
        await cleanupSuiteRecords();
        await testApp.stop();
    });

  it("passes when session, product, stock, and return_date are valid",
    testCheckoutValidSessionExistingProductQtyInStockValidDate);

  it("fails with 400 when return_date is in the past",
    testCheckoutPastReturnDateRejected);

  it("fails with 400 when return_date is 4+ months in the future",
    testCheckoutFourPlusMonthsFutureReturnDateRejected);

  it("fails with 409 when quantity exceeds stock",
    testCheckoutExistingProductQtyExceedsStock);

  it("fails when product does not exist",
    testCheckoutNonExistentProductQtyInStock);

  it("fails with 401 when session cookie is missing",
    testCheckoutUnauthenticatedRejected);

  it("fails when combining existing (> stock) and non-existent products",
    testCheckoutMergedExistingAndNonExistentProductQtyExceedsStock);

    it("fails when no products in checkout request",
    testCheckoutValidSessionNoproductValidReturnDate);

});