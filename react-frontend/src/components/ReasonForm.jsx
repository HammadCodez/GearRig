import { useId, useState } from "react";

// Asks for a reason before an action that cannot be undone
export default function ReasonForm({ label, submitLabel, busy, onSubmit, onClose }) {
    const id = useId();
    const [reason, setReason] = useState("");

    function handleSubmit(e) {
        e.preventDefault();
        onSubmit(reason.trim());
    }

    return (
        <form className="reason-form" onSubmit={handleSubmit}>
            <label htmlFor={id}>{label}</label>
            <input id={id} type="text" required minLength={3} maxLength={300} autoFocus
                value={reason} onChange={(e) => setReason(e.target.value)} />
            <div className="btn-row">
                <button type="submit" className="btn btn-danger" disabled={busy}>{submitLabel}</button>
                <button type="button" className="btn btn-outline" disabled={busy} onClick={onClose}>Keep order</button>
            </div>
        </form>
    );
}
