import express from "express";
import { requireStudent } from "../middleware/auth.js";
import { createEvent, deleteEvent, listEvents, updateEvent } from "../services/eventService.js";

const router = express.Router();

// Students only see and change their own events
router.use(requireStudent);

router.get("/", async (req, res) => {
    res.json({ ok: true, events: await listEvents(req.session.userId) });
});

router.post("/", async (req, res) => {
    res.status(201).json({ ok: true, event: await createEvent(req.session.userId, req.body) });
});

router.put("/:eventId", async (req, res) => {
    res.json({ ok: true, event: await updateEvent(req.session.userId, req.params.eventId, req.body) });
});

router.delete("/:eventId", async (req, res) => {
    await deleteEvent(req.session.userId, req.params.eventId);
    res.json({ ok: true });
});

export default router;
