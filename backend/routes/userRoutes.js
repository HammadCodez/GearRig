import express from "express";
import BorrowOrder from "../models/BorrowOrder.js";
import User from "../models/User.js";
import { SESSION_COOKIE } from "../config/session.js";
import { requireStudent } from "../middleware/auth.js";
import { loginLimiter, registerLimiter } from "../middleware/rateLimit.js";
import { endSession, publicUser, registerStudent, startSession, verifyLogin } from "../services/authService.js";
import { presentOrder } from "../services/fulfilmentService.js";

const router = express.Router();

function sendAuthorized(res, status, user) {
    res.status(status).json({
        ok: true, authorized: true, isStaff: user.role === "staff", user: publicUser(user),
    });
}

router.post("/login", loginLimiter, async (req, res) => {
    const user = await verifyLogin(req.body);
    if (user.role === "staff") {
        return res.status(403).json({
            ok: false,
            code: "STAFF_PORTAL_REQUIRED",
            error: "Staff accounts must sign in through the staff portal",
            redirectTo: "/staff/login",
        });
    }
    await startSession(req, user);
    return sendAuthorized(res, 200, user);
});

router.post("/register", registerLimiter, async (req, res) => {
    const user = await registerStudent(req.body);
    await startSession(req, user);
    sendAuthorized(res, 201, user);
});

// Tells the website who is logged in after a page refresh. Works for students and staff.
router.get("/me", async (req, res) => {
    const user = req.session?.userId ? await User.findById(req.session.userId).lean() : null;
    res.json({ ok: true, user: user ? publicUser(user) : null });
});

router.post("/logout", async (req, res) => {
    await endSession(req);
    res.clearCookie(SESSION_COOKIE);
    res.json({ ok: true });
});

// The student's own orders, without details about individual staff members
router.get("/orders", requireStudent, async (req, res) => {
    const orders = await BorrowOrder.find({ user: req.session.userId })
        .select("-issue_staff -history.by -items.return_logs.receive_staff")
        .populate("event", "name venue event_date")
        .sort({ order_date: -1 })
        .lean();
    res.json({ ok: true, orders: orders.map((order) => presentOrder(order)) });
});

export default router;
