import { useState } from "react";
import { dayInput } from "../utils/format.js";

export default function EventForm({ event = null, busy, onSubmit, onClose }) {
    const [form, setForm] = useState({
        name: event?.name ?? "",
        venue: event?.venue ?? "",
        event_date: event?.event_date?.slice(0, 10) ?? "",
    });
    const update = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

    function handleSubmit(e) {
        e.preventDefault();
        onSubmit(form);
    }

    return (
        <form className="staff-panel" onSubmit={handleSubmit} aria-labelledby="event-form-title">
            <h2 id="event-form-title">{event ? `Edit ${event.name}` : "New event"}</h2>
            <div className="work-row">
                <div className="field field--wide">
                    <label htmlFor="event-name">Event name</label>
                    <input id="event-name" name="name" required minLength={3} maxLength={100} value={form.name} onChange={update} />
                </div>
                <div className="field field--wide">
                    <label htmlFor="event-venue">Venue</label>
                    <input id="event-venue" name="venue" required minLength={2} maxLength={100} value={form.venue} onChange={update} />
                </div>
                <div className="field">
                    <label htmlFor="event-date">Date</label>
                    <input id="event-date" name="event_date" type="date" required min={dayInput()} max={dayInput(0, 4)}
                        value={form.event_date} onChange={update} />
                </div>
            </div>
            <div className="btn-row">
                <button type="submit" className="btn" disabled={busy}>{busy ? "Saving..." : "Save event"}</button>
                {onClose && <button type="button" className="btn btn-outline" disabled={busy} onClick={onClose}>Close</button>}
            </div>
        </form>
    );
}
