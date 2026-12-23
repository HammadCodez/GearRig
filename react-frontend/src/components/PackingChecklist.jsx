import { useState } from "react";
import { sentenceCase } from "../utils/format.js";

const CONDITIONS = ["EXCELLENT", "GOOD", "FAIR"];

function PackingRow({ item, busy, onPack }) {
    const [condition, setCondition] = useState(item.condition_out_rating ?? "GOOD");
    const [notes, setNotes] = useState(item.condition_out_notes ?? "");
    const locked = busy || item.packed;

    return (
        <li className={`work-row ${item.packed ? "work-row--done" : ""}`}>
            <h3>{item.product_name} × {item.qty_borrowed}</h3>
            <div className="field">
                <label htmlFor={`cond-${item._id}`}>Condition going out</label>
                <select id={`cond-${item._id}`} value={condition} disabled={locked}
                    onChange={(e) => setCondition(e.target.value)}>
                    {CONDITIONS.map((value) => <option key={value} value={value}>{sentenceCase(value)}</option>)}
                </select>
            </div>
            <div className="field field--wide">
                <label htmlFor={`note-${item._id}`}>Notes (optional)</label>
                <input id={`note-${item._id}`} type="text" maxLength={300} value={notes} disabled={locked}
                    onChange={(e) => setNotes(e.target.value)} />
            </div>
            <label className="check">
                <input type="checkbox" checked={item.packed} disabled={busy}
                    onChange={(e) => onPack(item._id, { packed: e.target.checked, condition, notes })} />
                Packed
            </label>
        </li>
    );
}

export default function PackingChecklist({ order, busy, onPack, onHandOver }) {
    const packedCount = order.items.filter((item) => item.packed).length;
    const allPacked = packedCount === order.items.length;

    return (
        <section className="staff-panel" aria-labelledby="packing-title">
            <h2 id="packing-title">Packing checklist</h2>
            <p>Inspect each item, choose its condition, then tick it off. {packedCount} of {order.items.length} packed.</p>
            <ul className="work-list">
                {order.items.map((item) => <PackingRow key={item._id} item={item} busy={busy} onPack={onPack} />)}
            </ul>
            <div className="btn-row">
                <button type="button" className="btn" disabled={busy || !allPacked} onClick={onHandOver}>
                    Hand over to borrower
                </button>
            </div>
            {!allPacked && <p className="empty-note">Handover opens when every item is packed.</p>}
        </section>
    );
}
