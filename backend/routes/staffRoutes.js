import { Router } from "express";
import bcrypt from "bcryptjs";
import BorrowOrder from "../models/BorrowOrder.js";
import User from "../models/User.js";

const router = Router();

function normalizeRole(role) {
  return typeof role === "string" ? role.trim().toLowerCase() : "";
}

function requireStaff(req, res, next) {
  const userId = req.session?.userId;
  const role = normalizeRole(req.session?.role);

  if (!userId) {
    return res.status(401).json({ ok: false, error: "Not authenticated" });
  }
  if (role !== "staff") {
    return res.status(403).json({ ok: false, error: "Staff access required" });
  }
  return next();
}

// Public staff login (mounted at /staff/login)
router.post("/login", async (req, res) => {
  try {
    const email =
      typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
    const password =
      typeof req.body?.password === "string" ? req.body.password : "";

    if (!email || !password) {
      return res.status(400).json({
        ok: false,
        error: "Email and password are required",
      });
    }

    const user = await User.findOne({ email })
      .select("_id user_id email password_hash role")
      .lean();

    const storedHash = user?.password_hash ?? "";
    const isValidPassword =
      Boolean(user) &&
      typeof storedHash === "string" &&
      storedHash.length > 0 &&
      (await bcrypt.compare(password, storedHash));

    if (!isValidPassword) {
      return res.status(401).json({
        ok: false,
        error: "Invalid email or password",
      });
    }

    const normalizedRole = normalizeRole(user.role);
    const isStaff = normalizedRole === "staff";

    if (!isStaff) {
      return res.status(403).json({
        ok: false,
        error: "Staff privileges required",
      });
    }

    const resolvedUserId = user.user_id ?? user._id.toString();

    req.session.regenerate((err) => {
      if (err) {
        console.error("Session regenerate error:", err);
        return res.status(500).json({
          ok: false,
          error: "Authentication failed",
        });
      }

      req.session.userId = resolvedUserId;
      req.session.userEmail = user.email;
      req.session.role = normalizedRole;
      req.session.isStaff = true;

      req.session.save((saveErr) => {
        if (saveErr) {
          console.error("Session save error:", saveErr);
          return res.status(500).json({
            ok: false,
            error: "Authentication failed",
          });
        }

        return res.status(200).json({
          ok: true,
          authorized: true,
          isStaff: true,
          user: {
            user_id: resolvedUserId,
            email: user.email,
            role: normalizedRole,
            isStaff: true,
          },
        });
      });
    });
  } catch (err) {
    console.error("GearRig staff login error:", err);
    return res.status(500).json({
      ok: false,
      error: "Authentication failed",
    });
  }
});

// Protected staff order routes
router.get("/orders", requireStaff, async (req, res) => {
  try {
    const orders = await BorrowOrder.find({})
      .populate("user", "name email student_id role")
      .populate("issue_staff", "name email role")
      .populate("items.return_logs.receive_staff", "name email role")
      .sort({ due_date: 1, order_date: -1 })
      .lean();

    const pending = [];
    const confirmed = [];
    const partiallyReturned = [];
    const returned = [];
    const cancelled = [];

    for (const order of orders) {
      switch (order.status) {
        case "PENDING":
          pending.push(order);
          break;
        case "CONFIRMED":
          confirmed.push(order);
          break;
        case "PARTIALLY_RETURNED":
          partiallyReturned.push(order);
          break;
        case "RETURNED":
          returned.push(order);
          break;
        case "CANCELLED":
          cancelled.push(order);
          break;
        default:
          break;
      }
    }

    const dueQueue = [...confirmed, ...partiallyReturned].sort(
      (a, b) => new Date(a.due_date) - new Date(b.due_date)
    );

    pending.sort((a, b) => new Date(b.order_date) - new Date(a.order_date));

    return res.status(200).json({
      ok: true,
      due_queue: dueQueue,
      panels: {
        pending,
        confirmed,
        partially_returned: partiallyReturned,
        returned,
        cancelled,
      },
    });
  } catch (err) {
    console.error("Staff orders fetch error:", err);
    return res.status(500).json({ ok: false, error: "Failed to load staff orders" });
  }
});

router.patch("/orders/:orderId/confirm", requireStaff, async (req, res) => {
  try {
    const updated = await BorrowOrder.findOneAndUpdate(
      { _id: req.params.orderId, status: "PENDING" },
      {
        $set: {
          status: "CONFIRMED",
          issue_staff: req.session.userId,
        },
      },
      { new: true }
    )
      .populate("user", "name email student_id role")
      .populate("issue_staff", "name email role")
      .lean();

    if (!updated) {
      return res
        .status(404)
        .json({ ok: false, error: "Pending order not found or already processed" });
    }

    return res.status(200).json({ ok: true, order: updated });
  } catch (err) {
    console.error("Confirm order error:", err);
    return res.status(500).json({ ok: false, error: "Failed to confirm order" });
  }
});

router.patch("/orders/:orderId/cancel", requireStaff, async (req, res) => {
  try {
    const updated = await BorrowOrder.findOneAndUpdate(
      {
        _id: req.params.orderId,
        status: { $in: ["PENDING", "CONFIRMED"] },
      },
      { $set: { status: "CANCELLED" } },
      { new: true }
    )
      .populate("user", "name email student_id role")
      .populate("issue_staff", "name email role")
      .lean();

    if (!updated) {
      return res
        .status(404)
        .json({ ok: false, error: "Order cannot be cancelled in its current state" });
    }

    return res.status(200).json({ ok: true, order: updated });
  } catch (err) {
    console.error("Cancel order error:", err);
    return res.status(500).json({ ok: false, error: "Failed to cancel order" });
  }
});

export default router;