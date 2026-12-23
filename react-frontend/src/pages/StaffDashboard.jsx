import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Title from "../components/Title.jsx";
import Navbar from "../components/Navbar.jsx";
import LoadingSpinner from "../components/LoadingSpinner.jsx";
import OrderCard from "../components/OrderCard.jsx";
import ReasonForm from "../components/ReasonForm.jsx";
import { approveOrder, cancelOrder, fetchStaffOrders } from "../services/staffApi.js";

function Panel({ title, orders, emptyText, compact = false, renderActions }) {
  const Heading = compact ? "h3" : "h2";
  return (
    <section className={`staff-panel ${compact ? "staff-panel--compact" : ""}`}>
      <Heading>{title} ({orders.length})</Heading>
      <div className={`staff-panel__list ${compact ? "staff-panel__list--compact" : ""}`}>
        {orders.length === 0 && <p className="empty-note">{emptyText}</p>}
        {orders.map((order) => (
          <OrderCard key={order._id} order={order} compact={compact}>
            {renderActions?.(order)}
          </OrderCard>
        ))}
      </div>
    </section>
  );
}

export default function StaffDashboard({ isStaff, authUser }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    const res = await fetchStaffOrders();
    if (res.ok) {
      setData(res.data);
      setError("");
    } else {
      setError(res.data.error);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function runAction(order, action, successText) {
    setBusyId(order._id);
    setMessage("");
    const res = await action();
    setCancellingId(null);
    // Reload in both cases: after a conflict the list on screen is out of date
    await loadOrders();
    if (res.ok) setMessage(`${order.order_number} ${successText}`);
    else setError(`${order.order_number}: ${res.data.error}`);
    setBusyId(null);
  }

  function pendingActions(order) {
    const busy = busyId === order._id;
    if (cancellingId === order._id) {
      return (
        <ReasonForm label="Reason for cancelling" submitLabel="Cancel order" busy={busy}
          onClose={() => setCancellingId(null)}
          onSubmit={(reason) => runAction(order, () => cancelOrder(order._id, reason), "cancelled, stock restored.")} />
      );
    }
    return (
      <div className="btn-row">
        <button type="button" className="btn" disabled={busy}
          onClick={() => runAction(order, () => approveOrder(order._id), "approved and ready to pack.")}>
          Approve
        </button>
        <button type="button" className="btn btn-danger" disabled={busy}
          onClick={() => setCancellingId(order._id)}>
          Cancel
        </button>
      </div>
    );
  }

  const openLink = (text) => (order) => (
    <div className="btn-row">
      <Link className="btn" to={`/staff/order/${order._id}`}>{text}</Link>
    </div>
  );

  const panels = data?.panels;

  return (
    <>
      <Title title="GearRig - Staff dashboard" />
      <Navbar isStaff={isStaff} authUser={authUser} />
      <main className="staff-dashboard">
        <header className="staff-dashboard__header">
          <h1>Staff Borrow Queue</h1>
          <button type="button" onClick={loadOrders} disabled={loading}>Refresh</button>
        </header>

        {error && <p className="notice notice--error" role="alert">{error}</p>}
        <p className={message ? "notice notice--success" : "visually-hidden"} role="status">{message}</p>
        {loading && !data && <><p role="status">Loading orders...</p><LoadingSpinner /></>}

        {panels && (
          <>
            <div className="staff-panels-primary">
              <Panel title="Pending requests" orders={panels.pending}
                emptyText="No requests are waiting." renderActions={pendingActions} />
              <Panel title="To pack and hand over" orders={panels.approved}
                emptyText="Nothing to pack." renderActions={openLink("Pack order")} />
              <Panel title="Out on loan, by due date" orders={data.due_queue}
                emptyText="No equipment is out." renderActions={openLink("Record return")} />
            </div>

            <div className="staff-panels-archive">
              <Panel compact title="Closed" orders={panels.returned} emptyText="No closed orders yet." />
              <Panel compact title="Cancelled" orders={panels.cancelled} emptyText="No cancelled orders." />
            </div>
          </>
        )}
      </main>
    </>
  );
}
