import { useCallback, useEffect, useState } from "react";
import Title from "../components/Title.jsx";
import Navbar from "../components/Navbar.jsx";
import LoadingSpinner from "../components/LoadingSpinner.jsx";
import AdjustStockForm from "../components/AdjustStockForm.jsx";
import { adjustStock, fetchAdjustments, fetchInventory } from "../services/staffApi.js";
import { formatMoment, personName, sentenceCase } from "../utils/format.js";

const COLUMNS = [
    ["total", "Owned"],
    ["available", "Available"],
    ["reserved", "Reserved"],
    ["on_loan", "On loan"],
    ["damaged", "Damaged"],
    ["missing", "Missing"],
];

export default function StaffStock({ isStaff, authUser }) {
    const [inventory, setInventory] = useState(null);
    const [adjustments, setAdjustments] = useState([]);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);
    const [selectedId, setSelectedId] = useState(null);

    const load = useCallback(async () => {
        const [stock, log] = await Promise.all([fetchInventory(), fetchAdjustments()]);
        if (stock.ok) setInventory(stock.data);
        if (log.ok) setAdjustments(log.data.adjustments);
        const failed = [stock, log].find((res) => !res.ok);
        if (failed) setError(failed.data.error);
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    async function handleAdjust(product, values) {
        setBusy(true);
        setError("");
        setMessage("");
        const res = await adjustStock(product.prod_id, values);
        await load();
        if (res.ok) {
            setMessage(`Stock corrected for ${product.name}.`);
            setSelectedId(null);
        } else {
            setError(res.data.error);
        }
        setBusy(false);
    }

    const selected = inventory?.rows.find((row) => row.prod_id === selectedId);

    return (
        <>
            <Title title="GearRig - Stock" />
            <Navbar isStaff={isStaff} authUser={authUser} />
            <main className="staff-dashboard">
                <header className="staff-dashboard__header">
                    <h1>Stock reconciliation</h1>
                    <button type="button" onClick={load}>Refresh</button>
                </header>

                {error && <p className="notice notice--error" role="alert">{error}</p>}
                <p className={message ? "notice notice--success" : "visually-hidden"} role="status">{message}</p>
                {!inventory && !error && <><p role="status">Loading stock...</p><LoadingSpinner /></>}

                {inventory && (
                    <>
                        <p className={`notice ${inventory.balanced ? "notice--success" : "notice--error"}`}>
                            {inventory.balanced
                                ? "Every unit is accounted for."
                                : "Some counts do not add up. Check the products marked below, count the shelf and correct the stock."}
                        </p>
                        <dl className="stat-row">
                            {COLUMNS.map(([key, label]) => (
                                <div key={key}><dt>{label}</dt><dd>{inventory.totals[key]}</dd></div>
                            ))}
                            <div><dt>Overdue</dt><dd>{inventory.totals.overdue}</dd></div>
                        </dl>

                        {selected && (
                            <AdjustStockForm key={selected.prod_id} product={selected} busy={busy}
                                onClose={() => setSelectedId(null)}
                                onSubmit={(values) => handleAdjust(selected, values)} />
                        )}

                        {inventory.rows.length === 0 ? <p className="empty-note">No equipment has been added yet.</p> : (
                            <table className="stock-table">
                                <caption className="visually-hidden">Units owned and where they are, per product</caption>
                                <thead>
                                    <tr>
                                        <th scope="col">Equipment</th>
                                        {COLUMNS.map(([key, label]) => <th key={key} scope="col">{label}</th>)}
                                        <th scope="col">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {inventory.rows.map((row) => (
                                        <tr key={row.prod_id}>
                                            <th scope="row">
                                                {row.name}
                                                {row.difference !== 0 && (
                                                    <span className="alert-label">
                                                        {Math.abs(row.difference)} {row.difference > 0 ? "unexplained" : "too many"}
                                                    </span>
                                                )}
                                            </th>
                                            {COLUMNS.map(([key, label]) => <td key={key} data-label={label}>{row[key]}</td>)}
                                            <td className="stock-table__actions">
                                                <button type="button" className="btn btn-small" onClick={() => setSelectedId(row.prod_id)}
                                                    aria-label={`Correct stock of ${row.name}`}>
                                                    Correct
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}

                        <section className="staff-panel" aria-labelledby="log-title">
                            <h2 id="log-title">Recent corrections</h2>
                            {adjustments.length === 0 && <p className="empty-note">No corrections yet.</p>}
                            <ul className="record-list">
                                {adjustments.map((entry) => (
                                    <li key={entry._id}>
                                        <strong>{entry.product_name}: {sentenceCase(entry.action)}, {entry.quantity}</strong>
                                        <span>{entry.note}</span>
                                        <span>{formatMoment(entry.at)}, by {personName(entry.staff)}</span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    </>
                )}
            </main>
        </>
    );
}
