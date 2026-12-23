import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { startTestApp } from "./helpers/testApp.js";

let testApp;
let LOGIN_URL;

before(async () => {
	testApp = await startTestApp("login");
	LOGIN_URL = `${testApp.baseUrl}/user/login`;
});
after(() => testApp.stop());

const VALID_EMAIL = "aa.bese24seecs@nust.edu.pk";
const VALID_PASSWORD = "Student1";
const INVALID_PASSWORD = "Student99";
const UNREGISTERED_EMAIL = "random.bese24seecs@nust.edu.pk";
const NONINSTITUTIONAL_EMAIL = "outsider@gmail.com";

/**
 * login Partition strategy:
 * email: 
 * 		incorrect (non registered, non university), 
 * 		correct *registered, institutional)
 * 		empty 
 * password: incorrect, correct, empty 
 */

// happy path emial, password correct
async function testLoginEmailCorrectPasswordCorrect() {
	const { status, headers, data } = await sendLoginRequest(
		VALID_EMAIL,
		VALID_PASSWORD
 	);

	assert.equal(status, 200);
	assert.equal(data.ok, true);
	assert.equal(data.authorized, true);
	assert.ok(data.user);
	assert.equal(data.user.email, VALID_EMAIL);
	assert.ok(data.user.user_id);
	assert.equal(data.csrf_token, undefined);

	const setCookie = headers.get("set-cookie") ?? "";
	assert.match(setCookie, /gearrig_db=/);
}

// email correct password incorrect
async function testLoginEmailCorrectPasswordIncorrect() {
	const { status, data } = await sendLoginRequest(
		VALID_EMAIL,
		INVALID_PASSWORD
	);

	assert.equal(status, 401);
	assert.equal(data.ok, false);
	assert.equal(data.error, "Invalid email or password");
}

// email incorrect non-Institutional, password correct
async function testLoginEmailIncorrectNoninstitutePasswordCorrect() {
	const { status, data } = await sendLoginRequest(
		NONINSTITUTIONAL_EMAIL,
		VALID_PASSWORD
	);

	assert.equal(status, 401);
	assert.equal(data.ok, false);
	assert.equal(data.error, "Invalid email or password");
}

// email incorrect unregistered,4 password correct
async function testLoginEmailIncorrectUnregisteredPasswordCorrect() {
	const { status, data } = await sendLoginRequest(
		UNREGISTERED_EMAIL,
		VALID_PASSWORD
	);

	assert.equal(status, 401);
	assert.equal(data.ok, false);
	assert.equal(data.error, "Invalid email or password");
}

// Email empty, password correct
async function testLoginEmailEmptyPasswordCorrect() {
  const { status, data } = await sendLoginRequest("", VALID_PASSWORD);

  assert.equal(status, 400);
  assert.equal(data.ok, false);
  assert.equal(data.error, "Email and password are required");
}

// Email correct, password empty
async function testLoginEmailCorrectPasswordEmpty() {
  const { status, data } = await sendLoginRequest(VALID_EMAIL, "");

  assert.equal(status, 400);
  assert.equal(data.ok, false);
  assert.equal(data.error, "Email and password are required");
}

// Email empty, password empty
async function testLoginEmailEmptyPasswordEmpty() {
  const { status, data } = await sendLoginRequest("", "");

  assert.equal(status, 400);
  assert.equal(data.ok, false);
  assert.equal(data.error, "Email and password are required");
}

describe("POST /login partition tests", () => {
  it("passes when email is correct and password is correct", testLoginEmailCorrectPasswordCorrect);
  it("fails with 401 when email is correct and password is incorrect", testLoginEmailCorrectPasswordIncorrect);
  it("fails with 401 when email is incorrect and password is correct", testLoginEmailIncorrectNoninstitutePasswordCorrect);
  it("fails with 401 when email is incorrect and password is correct", testLoginEmailIncorrectUnregisteredPasswordCorrect);
  it("fails with 400 when email is empty and password is correct", testLoginEmailEmptyPasswordCorrect);
  it("fails with 400 when email is correct and password is empty", testLoginEmailCorrectPasswordEmpty);
  it("fails with 400 when email is empty and password is empty", testLoginEmailEmptyPasswordEmpty);
});


async function sendLoginRequest(email, password) {
	const response = await fetch(LOGIN_URL, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Accept: "application/json",
		},
		body: JSON.stringify({ email, password }),
    });

    const data = await response.json();
    return {
      	status: response.status,
		headers: response.headers,
		data,
    };
}