import BorrowOrder from "../models/BorrowOrder.js";
import Event from "../models/Event.js";
import { ServiceError } from "./errors.js";
import { requireObjectId, requireText } from "./validation.js";

const OPEN_STATUSES = ["PENDING", "APPROVED", "CONFIRMED", "PARTIALLY_RETURNED"];

function parseEventDate(value) {
    const date = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? new Date(`${value}T00:00:00.000Z`) : null;
    // The second check refuses days that do not exist, such as 31 February
    if (!date || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
        throw new ServiceError(400, "Valid event date is required");
    }

    const now = new Date();
    const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const latest = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 4, now.getUTCDate());
    if (date.getTime() < today) throw new ServiceError(400, "Event date cannot be in the past");
    if (date.getTime() > latest) {
        throw new ServiceError(400, "Event date cannot be more than 4 months in the future");
    }
    return date;
}

function parseEvent(input) {
    return {
        name: requireText(input?.name, "Event name", { min: 3, max: 100 }),
        venue: requireText(input?.venue, "Venue", { min: 2, max: 100 }),
        event_date: parseEventDate(input?.event_date),
    };
}

export function listEvents(userId) {
    return Event.find({ organiser: userId }).sort({ event_date: 1 }).lean();
}

export function createEvent(userId, input) {
    return Event.create({ ...parseEvent(input), organiser: userId });
}

// Someone else's event gives the same 404 as an unknown one, so IDs cannot be probed
export async function getOwnEvent(userId, eventId) {
    requireObjectId(eventId, "event ID");
    const event = await Event.findOne({ _id: eventId, organiser: userId }).lean();
    if (!event) throw new ServiceError(404, "Event not found");
    return event;
}

export async function updateEvent(userId, eventId, input) {
    await getOwnEvent(userId, eventId);
    const values = parseEvent(input);
    const conflict = await BorrowOrder.exists({
        event: eventId, status: { $in: OPEN_STATUSES }, due_date: { $lt: values.event_date },
    });
    if (conflict) {
        throw new ServiceError(409, "Equipment for this event is due back before the new date");
    }
    return Event.findOneAndUpdate(
        { _id: eventId, organiser: userId }, { $set: values }, { returnDocument: "after" }
    ).lean();
}

export async function deleteEvent(userId, eventId) {
    await getOwnEvent(userId, eventId);
    if (await BorrowOrder.exists({ event: eventId })) {
        throw new ServiceError(409, "This event has equipment requests, so it must stay on record");
    }
    await Event.deleteOne({ _id: eventId, organiser: userId });
}
