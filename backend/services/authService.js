import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { ServiceError } from "./errors.js";
import { requireText } from "./validation.js";

const BCRYPT_ROUNDS = 10;
// Compared when the email is unknown, so the answer takes as long as for a real account
const DUMMY_HASH = bcrypt.hashSync("no-such-account", BCRYPT_ROUNDS);

function cleanEmail(value) {
    return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function publicUser(user) {
    return {
        user_id: String(user._id),
        name: user.name ?? null,
        email: user.email,
        role: user.role,
        isStaff: user.role === "staff",
    };
}

export async function verifyLogin(body) {
    const email = cleanEmail(body?.email);
    const password = typeof body?.password === "string" ? body.password : "";
    if (!email || !password) throw new ServiceError(400, "Email and password are required");

    const user = await User.findOne({ email }).lean();
    const matches = await bcrypt.compare(password, user?.password_hash || DUMMY_HASH);
    if (!user || !matches) throw new ServiceError(401, "Invalid email or password");
    return user;
}

// Registration always creates a student. Staff accounts are never created through the website.
export async function registerStudent(body) {
    const name = requireText(body?.name, "Name", { min: 2, max: 80 });
    const email = cleanEmail(body?.email);
    if (!/^[a-z0-9._+-]+@nust\.edu\.pk$/.test(email) || email.length > 100) {
        throw new ServiceError(400, "Use your @nust.edu.pk email address");
    }
    const password = typeof body?.password === "string" ? body.password : "";
    // bcrypt ignores everything after 72 bytes
    if (password.length < 8 || Buffer.byteLength(password) > 72) {
        throw new ServiceError(400, "Password must be 8 to 72 characters");
    }

    try {
        return await User.create({
            name, email, role: "student", password_hash: await bcrypt.hash(password, BCRYPT_ROUNDS),
        });
    } catch (err) {
        if (err.code === 11000) throw new ServiceError(409, "An account with this email already exists");
        throw err;
    }
}

const callSession = (session, method) => new Promise((resolve, reject) => {
    session[method]((err) => (err ? reject(err) : resolve()));
});

// A new session ID at login stops an attacker from reusing one they planted earlier (session fixation)
export async function startSession(req, user) {
    await callSession(req.session, "regenerate");
    req.session.userId = String(user._id);
    req.session.userEmail = user.email;
    req.session.role = user.role;
    req.session.isStaff = user.role === "staff";
    await callSession(req.session, "save");
}

export function endSession(req) {
    return callSession(req.session, "destroy");
}
