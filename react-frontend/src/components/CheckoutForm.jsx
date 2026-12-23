import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import EventForm from "./EventForm.jsx";
import { createEvent, fetchEvents } from "../services/studentApi.js";
import { dayInput, formatDay } from "../utils/format.js";

export default function CheckoutForm({ authUser, cartEmpty, handleSubmitCheckout }) {
    const [events, setEvents] = useState(null);
    const [eventId, setEventId] = useState("");
    const [returnDate, setReturnDate] = useState("");
    const [addingEvent, setAddingEvent] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [feedback, setFeedback] = useState(null);

    const loadEvents = useCallback(async () => {
        const res = await fetchEvents();
        if (res.ok) {
            // past events cannot receive new equipment
            setEvents(res.data.events.filter((event) => event.event_date.slice(0, 10) >= dayInput()));
        } else {
            setFeedback({ type: "error", message: res.data.error });
        }
    }, []);

    useEffect(() => {
        if (authUser) loadEvents();
    }, [authUser, loadEvents]);

    async function saveEvent(form) {
        setSubmitting(true);
        const res = await createEvent(form);
        if (res.ok) {
            await loadEvents();
            setEventId(res.data.event._id);
            setAddingEvent(false);
            setFeedback(null);
        } else {
            setFeedback({ type: "error", message: res.data.error });
        }
        setSubmitting(false);
    }

    async function onSubmitForm(e) {
        e.preventDefault();
        setSubmitting(true);
        setFeedback(null);
        const { ok, data } = await handleSubmitCheckout({ eventId, returnDate });
        if (ok) {
            setFeedback({ type: "success", message: `Request ${data.order_number} sent. Staff will review it.` });
            setEventId("");
            setReturnDate("");
        } else {
            setFeedback({ type: "error", message: data.error });
        }
        setSubmitting(false);
    }

    if (!authUser) {
        return (
            <div className="checkout-wrapper">
                <p>Sign in to request this equipment. Your cart is kept.</p>
                <Link className="btn btn-block" to="/login">Sign in</Link>
            </div>
        );
    }

    const chosen = events?.find((event) => event._id === eventId);

    return (
        <div className="checkout-wrapper">
            {feedback?.type === "error" && <p className="notice notice--error" role="alert">{feedback.message}</p>}
            <div role="status">
                {feedback?.type === "success" && (
                    <p className="notice notice--success">{feedback.message} <Link to="/my-orders">View my orders</Link></p>
                )}
            </div>

            {addingEvent ? (
                <EventForm busy={submitting} onSubmit={saveEvent} onClose={() => setAddingEvent(false)} />
            ) : (
                <form className="checkout-form" id="checkout-form" onSubmit={onSubmitForm}>
                    <div className="form-group">
                        <label htmlFor="checkout-event">Event</label>
                        <select id="checkout-event" required value={eventId} disabled={!events}
                            onChange={(e) => setEventId(e.target.value)}>
                            <option value="">{events?.length === 0 ? "No upcoming events yet" : "Choose an event"}</option>
                            {events?.map((event) => (
                                <option key={event._id} value={event._id}>{event.name}, {formatDay(event.event_date)}</option>
                            ))}
                        </select>
                        <button type="button" className="btn btn-outline" onClick={() => setAddingEvent(true)}>
                            Add a new event
                        </button>
                    </div>

                    <div className="form-group">
                        <label htmlFor="return-date">Return Date</label>
                        <input type="date" id="return-date" required
                            min={chosen?.event_date.slice(0, 10) ?? dayInput()} max={dayInput(0, 4)}
                            value={returnDate} onChange={(e) => setReturnDate(e.target.value)} />
                    </div>

                    <button type="submit" className="btn btn-block" disabled={submitting || cartEmpty}>
                        {submitting ? "Sending..." : "Request equipment"}
                    </button>
                </form>
            )}
        </div>
    );
}
