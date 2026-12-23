import { Link } from "react-router-dom";
import StatusPill from "./StatusPill.jsx";
import { formatDay, personName } from "../utils/format.js";

export default function OrderCard({ order, compact = false, forStudent = false, children }) {
    return (
        <article className={`order-card ${compact ? "order-card--compact" : ""}`}>
            <div className="order-card__top">
                <strong>
                    {forStudent ? order.order_number
                        : <Link to={`/staff/order/${order._id}`}>{order.order_number}</Link>}
                </strong>
                <StatusPill status={order.status} />
            </div>

            {order.is_overdue && <p className="alert-label">Overdue</p>}
            {order.is_uncollected && <p className="alert-label">Not collected within 3 days</p>}

            <div className="order-card__meta">
                {!forStudent && <span>Borrower: {personName(order.user)}</span>}
                {order.event && <span>Event: {order.event.name}, {formatDay(order.event.event_date)}, {order.event.venue}</span>}
                <span>Due: {formatDay(order.due_date)}</span>
                {order.issue_staff && <span>Issued by: {personName(order.issue_staff)}</span>}
                {order.status_reason && <span>Reason: {order.status_reason}</span>}
            </div>

            {!compact && (
                <ul className="order-card__items">
                    {order.items.map((item) => (
                        <li key={item._id}>
                            {item.product_name} × {item.qty_borrowed}
                            {item.qty_outstanding > 0 && item.qty_outstanding < item.qty_borrowed
                                && ` (${item.qty_outstanding} still out)`}
                        </li>
                    ))}
                </ul>
            )}

            {children}
        </article>
    );
}
