import { useEffect, useState, useCallback } from "react";
import Navbar from "../components/Navbar.jsx";
import {
  fetchStaffOrders,
  confirmBorrowOrder,
  cancelBorrowOrder,
} from "../services/staffApi.js";

function OrderCard({ order, onConfirm, onCancel, compact = false }) {
  const due = order.due_date ? new Date(order.due_date).toLocaleDateString() : "—";
  const borrower = order.user?.name || order.user?.email || "Unknown User";
  const confirmedBy = order.issue_staff?.name || order.issue_staff?.email || null;

  return (
    <div className={`order-card ${compact ? "order-card--compact" : ""}`}>
      <div className="order-card__top">
        <strong>{order.order_number}</strong>
        <span className={`status-pill status-${order.status.toLowerCase()}`}>
          {order.status.replace("_", " ")}
        </span>
      </div>

      <div className="order-card__meta">
        <span>Borrower: {borrower}</span>
        <span>Due: {due}</span>
        {confirmedBy && <span>Confirmed by: {confirmedBy}</span>}
      </div>

      {!compact && (
        <ul className="order-card__items">
          {(order.items || []).map((item) => (
            <li key={item._id || `${item.prod_id}-${item.product_name}`}>
              {item.product_name} × {item.qty_borrowed}
            </li>
          ))}
        </ul>
      )}

      {order.status === "PENDING" && (
        <div className="order-card__actions">
          <button type="button" onClick={() => onConfirm(order._id)}>
            Confirm
          </button>
          <button type="button" onClick={() => onCancel(order._id)}>
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}

export default function StaffDashboard({ isStaff, authUser }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetchStaffOrders();
      if (!res.ok) {
        setError(res.data?.error || "Failed to load orders");
        return;
      }
      setData(res.data);
    } catch (err) {
      setError(err.message || "Network error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function handleConfirm(orderId) {
    const res = await confirmBorrowOrder(orderId);
    if (res.ok) loadOrders();
  }

  async function handleCancel(orderId) {
    const res = await cancelBorrowOrder(orderId);
    if (res.ok) loadOrders();
  }

  const pending = data?.panels?.pending ?? [];
  const dueQueue = data?.due_queue ?? [];
  const returned = data?.panels?.returned ?? [];
  const cancelled = data?.panels?.cancelled ?? [];

  return (
    <>
      <Navbar isStaff={isStaff} authUser={authUser} />
      <main className="staff-dashboard">
        <header className="staff-dashboard__header">
          <h1>Staff Borrow Queue</h1>
          <button type="button" onClick={loadOrders}>
            Refresh
          </button>
        </header>

        {loading && <p>Loading orders...</p>}
        {error && <p className="error-msg">{error}</p>}

        {!loading && !error && (
          <>
            {/* Top horizontal 2-panel priority row: Pending + Nearest-Due Queue */}
            <section className="staff-panels-primary">
              <div className="staff-panel">
                <h2>Pending ({pending.length})</h2>
                <div className="staff-panel__list">
                  {pending.map((order) => (
                    <OrderCard
                      key={order._id}
                      order={order}
                      onConfirm={handleConfirm}
                      onCancel={handleCancel}
                    />
                  ))}
                </div>
              </div>

              <div className="staff-panel">
                <h2>Due-Date Queue — Confirmed & Partial ({dueQueue.length})</h2>
                <div className="staff-panel__list">
                  {dueQueue.map((order) => (
                    <OrderCard key={order._id} order={order} />
                  ))}
                </div>
              </div>
            </section>

            {/* Bottom compact horizontal row: Returned & Cancelled */}
            <section className="staff-panels-archive">
              <div className="staff-panel staff-panel--compact">
                <h3>Returned ({returned.length})</h3>
                <div className="staff-panel__list staff-panel__list--compact">
                  {returned.map((order) => (
                    <OrderCard key={order._id} order={order} compact />
                  ))}
                </div>
              </div>

              <div className="staff-panel staff-panel--compact">
                <h3>Cancelled ({cancelled.length})</h3>
                <div className="staff-panel__list staff-panel__list--compact">
                  {cancelled.map((order) => (
                    <OrderCard key={order._id} order={order} compact />
                  ))}
                </div>
              </div>
            </section>
          </>
        )}
      </main>
    </>
  );
}