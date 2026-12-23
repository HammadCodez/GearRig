import { Router } from "express";
import bcrypt from "bcryptjs";
import BorrowOrder from "../models/BorrowOrder.js";
import User from "../models/User.js";
import { requireStaff } from "../middleware/auth.js";
import {
  approveOrder,
  cancelOrder,
  getOrder,
  handOverOrder,
  packItem,
  presentOrder,
  recordReturn,
} from "../services/fulfilmentService.js";
import { adjustStock, getReconciliation, listAdjustments } from "../services/inventoryService.js";

const router = Router();

function normalizeRole(role) {
  return typeof role === "string" ? role.trim().toLowerCase() : "";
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

// Everything below needs a staff session
router.use(requireStaff);

router.get("/orders", async (req, res) => {
  const found = await BorrowOrder.find({})
    .populate("user", "name email")
    .populate("issue_staff", "name email")
    .sort({ due_date: 1, order_date: -1 })
    .lean();
  const orders = found.map((order) => presentOrder(order));
  const withStatus = (...statuses) => orders.filter((order) => statuses.includes(order.status));

  return res.status(200).json({
    ok: true,
    // nearest due date first
    due_queue: withStatus("CONFIRMED", "PARTIALLY_RETURNED"),
    panels: {
      // longest waiting first
      pending: withStatus("PENDING").sort((a, b) => a.order_date - b.order_date),
      approved: withStatus("APPROVED").sort((a, b) => a.approved_at - b.approved_at),
      confirmed: withStatus("CONFIRMED"),
      partially_returned: withStatus("PARTIALLY_RETURNED"),
      returned: withStatus("RETURNED"),
      cancelled: withStatus("CANCELLED"),
    },
  });
});

router.get("/orders/:orderId", async (req, res) => {
  res.json({ ok: true, order: await getOrder(req.params.orderId) });
});

router.patch("/orders/:orderId/approve", async (req, res) => {
  const order = await approveOrder({ orderId: req.params.orderId, staffId: req.session.userId });
  res.json({ ok: true, order });
});

router.patch("/orders/:orderId/cancel", async (req, res) => {
  const order = await cancelOrder({
    orderId: req.params.orderId, staffId: req.session.userId, reason: req.body?.reason,
  });
  res.json({ ok: true, order });
});

router.patch("/orders/:orderId/items/:itemId/pack", async (req, res) => {
  const { packed, condition, notes } = req.body ?? {};
  const order = await packItem({
    orderId: req.params.orderId, itemId: req.params.itemId, packed, condition, notes,
  });
  res.json({ ok: true, order });
});

router.patch("/orders/:orderId/handover", async (req, res) => {
  const order = await handOverOrder({ orderId: req.params.orderId, staffId: req.session.userId });
  res.json({ ok: true, order });
});

router.post("/orders/:orderId/returns", async (req, res) => {
  const { version, lines } = req.body ?? {};
  const order = await recordReturn({
    orderId: req.params.orderId, staffId: req.session.userId, version, lines,
  });
  res.status(201).json({ ok: true, order });
});

// Inventory reconciliation and manual corrections
router.get("/inventory", async (req, res) => {
  res.json({ ok: true, ...(await getReconciliation()) });
});

router.get("/inventory/adjustments", async (req, res) => {
  res.json({ ok: true, adjustments: await listAdjustments() });
});

router.post("/inventory/:prodId/adjustments", async (req, res) => {
  const { action, quantity, note } = req.body ?? {};
  const product = await adjustStock({
    prodId: req.params.prodId, staffId: req.session.userId, action, quantity, note,
  });
  res.status(201).json({ ok: true, product });
});

export default router;
