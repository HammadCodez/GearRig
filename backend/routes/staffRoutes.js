import { Router } from "express";
import BorrowOrder from "../models/BorrowOrder.js";
import { requireStaff } from "../middleware/auth.js";
import { loginLimiter } from "../middleware/rateLimit.js";
import { publicUser, startSession, verifyLogin } from "../services/authService.js";
import {
  approveOrder,
  cancelOrder,
  getOrder,
  handOverOrder,
  packItem,
  presentOrder,
  recordReturn,
  rejectOrder,
} from "../services/fulfilmentService.js";
import { adjustStock, getReconciliation, listAdjustments } from "../services/inventoryService.js";
import { createProduct, updateProduct } from "../services/productService.js";

const router = Router();

// Public staff login (mounted at /staff/login)
router.post("/login", loginLimiter, async (req, res) => {
  const user = await verifyLogin(req.body);
  if (user.role !== "staff") {
    return res.status(403).json({ ok: false, error: "Staff privileges required" });
  }
  await startSession(req, user);
  return res.status(200).json({ ok: true, authorized: true, isStaff: true, user: publicUser(user) });
});

// Everything below needs a staff session
router.use(requireStaff);

router.get("/orders", async (req, res) => {
  const found = await BorrowOrder.find({})
    .populate("user", "name email")
    .populate("event", "name venue event_date")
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
      cancelled: withStatus("CANCELLED", "REJECTED"),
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

router.patch("/orders/:orderId/reject", async (req, res) => {
  const order = await rejectOrder({
    orderId: req.params.orderId, staffId: req.session.userId, reason: req.body?.reason,
  });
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

// Equipment management
router.post("/products", async (req, res) => {
  res.status(201).json({ ok: true, product: await createProduct(req.body) });
});

router.put("/products/:prodId", async (req, res) => {
  res.json({ ok: true, product: await updateProduct(req.params.prodId, req.body) });
});

export default router;
