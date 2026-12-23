import { useCallback, useEffect, useState } from "react";
import Title from "../components/Title.jsx";
import Navbar from "../components/Navbar.jsx";
import FooterGrid from "../components/FooterGrid.jsx";
import LoadingSpinner from "../components/LoadingSpinner.jsx";
import EventForm from "../components/EventForm.jsx";
import { createEvent, deleteEvent, fetchEvents, updateEvent } from "../services/studentApi.js";
import { formatDay } from "../utils/format.js";

export default function Events(shared) {
    const [events, setEvents] = useState(null);
    const [editing, setEditing] = useState(null); // null, "new" or an event
    const [deletingId, setDeletingId] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const load = useCallback(async () => {
        const res = await fetchEvents();
        if (res.ok) setEvents(res.data.events);
        else setError(res.data.error);
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    async function run(action, successText) {
        setBusy(true);
        setError("");
        setMessage("");
        const res = await action();
        if (res.ok) {
            setMessage(successText);
            setEditing(null);
            await load();
        } else {
            setError(res.data.error);
        }
        setDeletingId(null);
        setBusy(false);
    }

    function save(form) {
        return editing === "new"
            ? run(() => createEvent(form), "Event created. You can now request equipment for it.")
            : run(() => updateEvent(editing._id, form), "Event updated.");
    }

    return (
        <>
            <Title title="GearRig - My events" />
            <Navbar {...shared} />
            <main className="staff-dashboard">
                <header className="staff-dashboard__header">
                    <h1>My events</h1>
                    <button type="button" onClick={() => setEditing("new")}>New event</button>
                </header>
                {error && <p className="notice notice--error" role="alert">{error}</p>}
                <p className={message ? "notice notice--success" : "visually-hidden"} role="status">{message}</p>

                {editing && (
                    <EventForm key={editing._id ?? "new"} event={editing === "new" ? null : editing} busy={busy}
                        onSubmit={save} onClose={() => setEditing(null)} />
                )}

                {!events && !error && <><p role="status">Loading events...</p><LoadingSpinner /></>}
                {events?.length === 0 && !editing && (
                    <p className="empty-note">No events yet. Create one, then request equipment for it from the cart.</p>
                )}
                {events?.length > 0 && (
                    <ul className="card-grid">
                        {events.map((event) => (
                            <li key={event._id} className="order-card">
                                <h2>{event.name}</h2>
                                <div className="order-card__meta">
                                    <span>{formatDay(event.event_date)}</span>
                                    <span>{event.venue}</span>
                                </div>
                                {deletingId === event._id ? (
                                    <div className="btn-row">
                                        <button type="button" className="btn btn-danger" disabled={busy}
                                            onClick={() => run(() => deleteEvent(event._id), "Event deleted.")}>
                                            Confirm delete
                                        </button>
                                        <button type="button" className="btn btn-outline" onClick={() => setDeletingId(null)}>Keep</button>
                                    </div>
                                ) : (
                                    <div className="btn-row">
                                        <button type="button" className="btn btn-outline" aria-label={`Edit ${event.name}`}
                                            onClick={() => setEditing(event)}>Edit</button>
                                        <button type="button" className="btn btn-danger" aria-label={`Delete ${event.name}`}
                                            onClick={() => setDeletingId(event._id)}>Delete</button>
                                    </div>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </main>
            <FooterGrid hasLocation={false} />
        </>
    );
}
