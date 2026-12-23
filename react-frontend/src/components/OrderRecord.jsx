import { formatMoment, personName, sentenceCase, statusLabel } from "../utils/format.js";

// Read-only record of an order: condition out, every return, and who did what
export default function OrderRecord({ order }) {
    return (
        <>
            <section className="staff-panel" aria-labelledby="items-title">
                <h2 id="items-title">Items and condition</h2>
                <ul className="record-list">
                    {order.items.map((item) => (
                        <li key={item._id}>
                            <strong>{item.product_name} × {item.qty_borrowed}</strong>
                            <span>
                                Went out: {item.condition_out_rating ? sentenceCase(item.condition_out_rating) : "not recorded yet"}
                                {item.condition_out_notes && ` (${item.condition_out_notes})`}
                            </span>
                            {item.return_logs.map((log) => (
                                <span key={log._id}>
                                    {log.condition_in_rating === "MISSING" ? "Reported missing" : "Came back"}: {log.qty_returned}
                                    {log.condition_in_rating !== "MISSING" && `, ${log.condition_in_rating.toLowerCase()}`}
                                    {log.condition_in_notes && ` (${log.condition_in_notes})`}
                                    {`, ${formatMoment(log.return_date)}`}
                                    {log.receive_staff?.email && `, ${personName(log.receive_staff)}`}
                                </span>
                            ))}
                            {item.qty_outstanding > 0 && <span>Still out: {item.qty_outstanding}</span>}
                        </li>
                    ))}
                </ul>
            </section>

            <section className="staff-panel" aria-labelledby="history-title">
                <h2 id="history-title">History</h2>
                <ol className="record-list">
                    <li><strong>Requested</strong><span>{formatMoment(order.order_date)}</span></li>
                    {order.history.map((entry) => (
                        <li key={`${entry.action}-${entry.at}`}>
                            <strong>{statusLabel(entry.action)}</strong>
                            <span>{formatMoment(entry.at)}{entry.by?.email && `, by ${personName(entry.by)}`}</span>
                            {entry.note && <span>{entry.note}</span>}
                        </li>
                    ))}
                </ol>
            </section>
        </>
    );
}
