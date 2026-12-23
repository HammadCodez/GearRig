import { useState } from "react";

// `from` is the count the units are taken from, which limits the quantity
const ACTIONS = [
    { value: "ADD", label: "Add new units" },
    { value: "REMOVE", label: "Remove units from the shelf", from: "available" },
    { value: "MARK_DAMAGED", label: "Mark shelf units as damaged", from: "available" },
    { value: "REPAIRED", label: "Damaged units repaired", from: "damaged" },
    { value: "WRITE_OFF_DAMAGED", label: "Write off damaged units", from: "damaged" },
    { value: "FOUND", label: "Missing units found", from: "missing" },
    { value: "WRITE_OFF_MISSING", label: "Write off missing units", from: "missing" },
];

export default function AdjustStockForm({ product, busy, onSubmit, onClose }) {
    const options = ACTIONS.filter((option) => !option.from || product[option.from] > 0);
    const [action, setAction] = useState("ADD");
    const [quantity, setQuantity] = useState("1");
    const [note, setNote] = useState("");
    const selected = ACTIONS.find((option) => option.value === action);

    function handleSubmit(e) {
        e.preventDefault();
        onSubmit({ action, quantity: Number(quantity), note: note.trim() });
    }

    return (
        <form className="staff-panel" onSubmit={handleSubmit} aria-labelledby="adjust-title">
            <h2 id="adjust-title">Correct stock: {product.name}</h2>
            <div className="work-row">
                <div className="field">
                    <label htmlFor="adjust-action">What happened</label>
                    <select id="adjust-action" autoFocus value={action} onChange={(e) => setAction(e.target.value)}>
                        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                </div>
                <div className="field">
                    <label htmlFor="adjust-qty">Quantity</label>
                    <input id="adjust-qty" type="number" min="1" step="1" required
                        max={selected.from ? product[selected.from] : 10000}
                        value={quantity} onChange={(e) => setQuantity(e.target.value)} />
                </div>
                <div className="field field--wide">
                    <label htmlFor="adjust-note">Note for the record</label>
                    <input id="adjust-note" type="text" required minLength={3} maxLength={300}
                        value={note} onChange={(e) => setNote(e.target.value)} />
                </div>
            </div>
            <div className="btn-row">
                <button type="submit" className="btn" disabled={busy}>{busy ? "Saving..." : "Save correction"}</button>
                <button type="button" className="btn btn-outline" disabled={busy} onClick={onClose}>Close</button>
            </div>
        </form>
    );
}
