import express from "express";
import { requireStudent } from "../middleware/auth.js";
import { checkoutOrder } from "../services/orderService.js";

const router = express.Router();

router.post("/", requireStudent, async (req, res) => {
    const { items, return_date, event_id } = req.body ?? {};
    const result = await checkoutOrder({
        sessionUserId: req.session.userId,
        sessionUserEmail: req.session.userEmail,
        items,
        returnDate: return_date,
        eventId: event_id,
    });
    res.status(200).json(result);
});

export default router;
