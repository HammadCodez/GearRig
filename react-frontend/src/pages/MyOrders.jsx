import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Title from "../components/Title.jsx";
import Navbar from "../components/Navbar.jsx";
import FooterGrid from "../components/FooterGrid.jsx";
import LoadingSpinner from "../components/LoadingSpinner.jsx";
import OrderCard from "../components/OrderCard.jsx";
import OrderRecord from "../components/OrderRecord.jsx";
import { fetchMyOrders } from "../services/studentApi.js";
import { formatDay, formatMoment } from "../utils/format.js";

function nextStep(order) {
    switch (order.status) {
        case "PENDING": return "Waiting for depot staff to review your request.";
        case "APPROVED": return `Collect it from the depot by ${formatMoment(order.collect_by)}.`;
        case "CONFIRMED":
        case "PARTIALLY_RETURNED":
            return order.is_overdue
                ? "This equipment is late. Return it to the depot now."
                : `Return the equipment by ${formatDay(order.due_date)}.`;
        case "RETURNED": return "This order is closed. Nothing more to do.";
        default: return "This request is closed. The equipment was not lent.";
    }
}

export default function MyOrders(shared) {
    const [orders, setOrders] = useState(null);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        const res = await fetchMyOrders();
        if (res.ok) {
            setOrders(res.data.orders);
            setError("");
        } else {
            setError(res.data.error);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    return (
        <>
            <Title title="GearRig - My orders" />
            <Navbar {...shared} />
            <main className="staff-dashboard">
                <header className="staff-dashboard__header">
                    <h1>My orders</h1>
                    <button type="button" onClick={load}>Refresh</button>
                </header>
                {error && <p className="notice notice--error" role="alert">{error}</p>}
                {!orders && !error && <><p role="status">Loading your orders...</p><LoadingSpinner /></>}
                {orders?.length === 0 && (
                    <p className="empty-note">You have not requested anything yet. <Link to="/catalogue">Browse the catalogue</Link></p>
                )}
                {orders?.length > 0 && (
                    <>
                        <p>To cancel a request, ask at the depot counter.</p>
                        {orders.map((order) => (
                            <OrderCard key={order._id} order={order} forStudent>
                                <p className="next-step">{nextStep(order)}</p>
                                <details>
                                    <summary>Condition and history</summary>
                                    <OrderRecord order={order} />
                                </details>
                            </OrderCard>
                        ))}
                    </>
                )}
            </main>
            <FooterGrid hasLocation={false} />
        </>
    );
}
