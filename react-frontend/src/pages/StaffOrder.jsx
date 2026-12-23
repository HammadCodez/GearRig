import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Title from "../components/Title.jsx";
import Navbar from "../components/Navbar.jsx";
import LoadingSpinner from "../components/LoadingSpinner.jsx";
import StatusPill from "../components/StatusPill.jsx";
import ReasonForm from "../components/ReasonForm.jsx";
import PackingChecklist from "../components/PackingChecklist.jsx";
import ReturnForm from "../components/ReturnForm.jsx";
import OrderRecord from "../components/OrderRecord.jsx";
import {
    approveOrder, cancelOrder, fetchStaffOrder, handOverOrder, packItem, recordReturn,
} from "../services/staffApi.js";
import { formatDay, formatMoment, personName } from "../utils/format.js";

export default function StaffOrder(shared) {
    const { orderId } = useParams();
    const [order, setOrder] = useState(null);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);
    const [cancelling, setCancelling] = useState(false);

    const load = useCallback(async () => {
        const res = await fetchStaffOrder(orderId);
        if (res.ok) setOrder(res.data.order);
        return res;
    }, [orderId]);

    useEffect(() => {
        let active = true;
        fetchStaffOrder(orderId).then((res) => {
            if (!active) return;
            if (res.ok) setOrder(res.data.order);
            else setError(res.data.error);
        });
        return () => { active = false; };
    }, [orderId]);

    async function run(action, successText) {
        setBusy(true);
        setError("");
        setMessage("");
        const res = await action();
        if (res.ok) {
            setOrder(res.data.order);
            setMessage(successText);
            setCancelling(false);
        } else {
            setError(res.data.error);
            // Someone else changed the order, so show its current state
            if (res.status === 409) await load();
        }
        setBusy(false);
    }

    const canCancel = order && ["PENDING", "APPROVED"].includes(order.status);
    const isOut = order && ["CONFIRMED", "PARTIALLY_RETURNED"].includes(order.status);

    return (
        <>
            <Title title={order ? `GearRig - ${order.order_number}` : "GearRig - Order"} />
            <Navbar {...shared} />
            <main className="staff-dashboard">
                <p><Link to="/staff/dashboard">Back to the queue</Link></p>
                {error && <p className="notice notice--error" role="alert">{error}</p>}
                <p className={message ? "notice notice--success" : "visually-hidden"} role="status">{message}</p>
                {!order && !error && <><p role="status">Loading order...</p><LoadingSpinner /></>}

                {order && (
                    <>
                        <header className="staff-dashboard__header">
                            <h1>{order.order_number}</h1>
                            <StatusPill status={order.status} />
                        </header>
                        {order.is_overdue && <p className="alert-label">Overdue since {formatDay(order.due_date)}</p>}
                        {order.is_uncollected && (
                            <p className="alert-label">Not collected by {formatMoment(order.collect_by)}. You may cancel it.</p>
                        )}

                        <dl className="facts">
                            <div><dt>Borrower</dt><dd>{personName(order.user)}</dd></div>
                            <div><dt>Email</dt><dd>{order.user?.email ?? "Unknown"}</dd></div>
                            {order.event && (
                                <div><dt>Event</dt><dd>{order.event.name}, {order.event.venue}, {formatDay(order.event.event_date)}</dd></div>
                            )}
                            <div><dt>Due back</dt><dd>{formatDay(order.due_date)}</dd></div>
                            {order.handed_over_at && (
                                <div><dt>Handed over</dt><dd>{formatMoment(order.handed_over_at)} by {personName(order.issue_staff)}</dd></div>
                            )}
                            {order.status_reason && <div><dt>Reason</dt><dd>{order.status_reason}</dd></div>}
                        </dl>

                        {order.status === "APPROVED" && (
                            <PackingChecklist order={order} busy={busy}
                                onPack={(itemId, values) => run(
                                    () => packItem(order._id, itemId, values),
                                    values.packed ? "Item packed." : "Item unpacked."
                                )}
                                onHandOver={() => run(() => handOverOrder(order._id), "Order handed over.")} />
                        )}
                        {isOut && (
                            <ReturnForm key={order.version} order={order} busy={busy}
                                onSubmit={(lines) => run(
                                    () => recordReturn(order._id, order.version, lines), "Return saved."
                                )} />
                        )}

                        {canCancel && !cancelling && (
                            <div className="btn-row">
                                {order.status === "PENDING" && (
                                    <button type="button" className="btn" disabled={busy}
                                        onClick={() => run(() => approveOrder(order._id), "Order approved. You can pack it now.")}>
                                        Approve
                                    </button>
                                )}
                                <button type="button" className="btn btn-danger" disabled={busy} onClick={() => setCancelling(true)}>
                                    Cancel order
                                </button>
                            </div>
                        )}
                        {canCancel && cancelling && (
                            <ReasonForm label="Reason for cancelling" submitLabel="Cancel order" busy={busy}
                                onClose={() => setCancelling(false)}
                                onSubmit={(reason) => run(
                                    () => cancelOrder(order._id, reason), "Order cancelled and stock restored."
                                )} />
                        )}

                        <OrderRecord order={order} />
                    </>
                )}
            </main>
        </>
    );
}
