import { useState } from "react";
import { sentenceCase } from "../utils/format.js";

const CONDITIONS = ["EXCELLENT", "GOOD", "FAIR", "DAMAGED", "BROKEN", "MISSING"];
const NEEDS_NOTE = ["DAMAGED", "BROKEN", "MISSING"];

// The parent gives this form a new key after each saved return, which resets the inputs
export default function ReturnForm({ order, busy, onSubmit }) {
    const openItems = order.items.filter((item) => item.qty_outstanding > 0);
    const [lines, setLines] = useState(() => Object.fromEntries(
        openItems.map((item) => [item._id, { quantity: "0", condition: "GOOD", notes: "" }])
    ));
    const [error, setError] = useState("");

    function update(itemId, field, value) {
        setLines((prev) => ({ ...prev, [itemId]: { ...prev[itemId], [field]: value } }));
    }

    function handleSubmit(e) {
        e.preventDefault();
        const filled = openItems
            .map((item) => ({ item_id: item._id, ...lines[item._id], quantity: Number(lines[item._id].quantity) }))
            .filter((line) => line.quantity > 0);
        if (filled.length === 0) {
            setError("Enter a quantity for at least one item.");
            return;
        }
        setError("");
        onSubmit(filled);
    }

    return (
        <section className="staff-panel" aria-labelledby="return-title">
            <h2 id="return-title">Record a return</h2>
            <p>
                Leave 0 for items that are not back yet. If units of one item come back in different
                conditions, save one condition first and then the next.
            </p>
            <form onSubmit={handleSubmit}>
                <ul className="work-list">
                    {openItems.map((item) => {
                        const line = lines[item._id];
                        const noteNeeded = Number(line.quantity) > 0 && NEEDS_NOTE.includes(line.condition);
                        return (
                            <li key={item._id} className="work-row">
                                <h3>{item.product_name}: {item.qty_outstanding} of {item.qty_borrowed} still out</h3>
                                <div className="field">
                                    <label htmlFor={`qty-${item._id}`}>Quantity</label>
                                    <input id={`qty-${item._id}`} type="number" min="0" max={item.qty_outstanding} step="1" required
                                        value={line.quantity} onChange={(e) => update(item._id, "quantity", e.target.value)} />
                                </div>
                                <div className="field">
                                    <label htmlFor={`in-${item._id}`}>Condition</label>
                                    <select id={`in-${item._id}`} value={line.condition}
                                        onChange={(e) => update(item._id, "condition", e.target.value)}>
                                        {CONDITIONS.map((value) => <option key={value} value={value}>{sentenceCase(value)}</option>)}
                                    </select>
                                </div>
                                <div className="field field--wide">
                                    <label htmlFor={`rnote-${item._id}`}>Notes {noteNeeded ? "(required)" : "(optional)"}</label>
                                    <input id={`rnote-${item._id}`} type="text" maxLength={300} required={noteNeeded}
                                        value={line.notes} onChange={(e) => update(item._id, "notes", e.target.value)} />
                                </div>
                            </li>
                        );
                    })}
                </ul>
                {error && <p className="notice notice--error" role="alert">{error}</p>}
                <div className="btn-row">
                    <button type="submit" className="btn" disabled={busy}>{busy ? "Saving..." : "Save return"}</button>
                </div>
            </form>
        </section>
    );
}
