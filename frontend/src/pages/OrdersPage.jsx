import React, { useEffect, useState } from "react";
import { Eye, RefreshCw, XCircle, Truck } from "lucide-react";
import { api } from "../api";
import { Modal } from "../components/Modal";
import { ORDER_STATUSES, StatusBadge } from "../components/StatusBadge";

const PIPELINE = [
  "PLACED",
  "CONFIRMED",
  "PACKED",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

export function OrdersPage({ notify }) {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [trackingInfo, setTrackingInfo] = useState(null);
  const [newStatus, setNewStatus] = useState("");
  const [remarks, setRemarks] = useState("");
  const [updating, setUpdating] = useState(false);

  const loadOrders = async (filter = statusFilter) => {
    setLoading(true);
    try {
      const data =
        filter === "ALL"
          ? await api.getOrders()
          : await api.getOrdersByStatus(filter);
      setOrders(data);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders("ALL");
  }, []);

  const handleFilter = (st) => {
    setStatusFilter(st);
    loadOrders(st);
  };

  const openOrderDetail = async (order) => {
    try {
      const [detail, track] = await Promise.all([
        api.getOrder(order.id),
        api.getOrderStatus(order.id),
      ]);
      setSelectedOrder(detail);
      setTrackingInfo(track);
      setNewStatus(detail.status);
      setRemarks("");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setUpdating(true);
    try {
      await api.updateOrderStatus(selectedOrder.id, {
        status: newStatus,
        remarks: remarks || `Status updated to ${newStatus}`,
      });
      notify(`Order #${selectedOrder.id} updated to ${newStatus}`, "success");
      await openOrderDetail(selectedOrder);
      await loadOrders(statusFilter);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setUpdating(false);
    }
  };

  const handleCancel = async (order) => {
    if (!window.confirm(`Cancel Order #${order.id}? Inventory stock will be restored.`)) {
      return;
    }
    try {
      await api.cancelOrder(order.id);
      notify(`Order #${order.id} cancelled and stock restored`, "success");
      if (selectedOrder?.id === order.id) {
        await openOrderDetail(order);
      }
      await loadOrders(statusFilter);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const activeStepIdx = selectedOrder
    ? PIPELINE.indexOf(selectedOrder.status)
    : -1;

  return (
    <div>
      <div className="toolbar">
        <div className="pill-tabs">
          <button
            className={`pill-tab ${statusFilter === "ALL" ? "active" : ""}`}
            onClick={() => handleFilter("ALL")}
          >
            All Orders
          </button>
          {ORDER_STATUSES.map((st) => (
            <button
              key={st}
              className={`pill-tab ${statusFilter === st ? "active" : ""}`}
              onClick={() => handleFilter(st)}
            >
              {st.replaceAll("_", " ")}
            </button>
          ))}
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => loadOrders(statusFilter)}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Status</th>
                <th>Placed At</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="empty-state">Loading orders...</td>
                </tr>
              ) : !orders.length ? (
                <tr>
                  <td colSpan={7} className="empty-state">No orders found for this filter.</td>
                </tr>
              ) : (
                orders.map((ord) => (
                  <tr key={ord.id}>
                    <td><strong>#{ord.id}</strong></td>
                    <td>
                      <strong>{ord.customer_name}</strong>
                      <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                        {ord.customer_email}
                      </div>
                    </td>
                    <td>{ord.items?.length || 0} line(s)</td>
                    <td><strong>₹{Number(ord.total_amount).toFixed(2)}</strong></td>
                    <td><StatusBadge status={ord.status} /></td>
                    <td>{new Date(ord.created_at).toLocaleString()}</td>
                    <td>
                      <div className="toolbar-group">
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => openOrderDetail(ord)}
                        >
                          <Eye size={14} /> Track / Manage
                        </button>
                        {ord.status !== "DELIVERED" && ord.status !== "CANCELLED" && (
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleCancel(ord)}
                          >
                            <XCircle size={14} /> Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedOrder && (
        <Modal
          title={`Order #${selectedOrder.id} — Details & Live Tracking`}
          onClose={() => setSelectedOrder(null)}
          large
          footer={
            <button className="btn btn-secondary" onClick={() => setSelectedOrder(null)}>
              Close
            </button>
          }
        >
          <div className="form-grid" style={{ marginBottom: 16 }}>
            <div><strong>Customer:</strong> {selectedOrder.customer_name} ({selectedOrder.customer_phone})</div>
            <div><strong>Total Amount:</strong> ₹{Number(selectedOrder.total_amount).toFixed(2)}</div>
            <div className="form-field full">
              <strong>Shipping Address:</strong> {selectedOrder.shipping_address || "—"}
            </div>
            {selectedOrder.notes && (
              <div className="form-field full">
                <strong>Notes:</strong> {selectedOrder.notes}
              </div>
            )}
          </div>

          {selectedOrder.status === "CANCELLED" ? (
            <div
              style={{
                background: "var(--danger-soft)",
                color: "var(--danger)",
                padding: "12px 14px",
                borderRadius: 10,
                fontWeight: 600,
                marginBottom: 16,
              }}
            >
              This order has been CANCELLED and inventory stock was restored.
            </div>
          ) : (
            <div className="stepper">
              {PIPELINE.map((step, idx) => {
                const cls =
                  idx < activeStepIdx
                    ? "done"
                    : idx === activeStepIdx
                    ? "current"
                    : "";
                return (
                  <div key={step} className={`step-node ${cls}`}>
                    <div className="step-dot">{idx + 1}</div>
                    <div className="step-label">{step.replaceAll("_", " ")}</div>
                  </div>
                );
              })}
            </div>
          )}

          {selectedOrder.status !== "CANCELLED" && (
            <form
              onSubmit={handleStatusUpdate}
              style={{
                display: "flex",
                gap: 10,
                flexWrap: "wrap",
                alignItems: "center",
                background: "var(--surface-muted)",
                padding: 12,
                borderRadius: 10,
                marginBottom: 18,
              }}
            >
              <Truck size={16} />
              <select
                className="select"
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
              >
                {ORDER_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <input
                className="input"
                style={{ flex: 1, minWidth: 180 }}
                placeholder="Tracking remarks (optional)..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
              />
              <button className="btn btn-primary btn-sm" type="submit" disabled={updating}>
                {updating ? "Updating..." : "Update Status"}
              </button>
            </form>
          )}

          <h4 style={{ marginBottom: 8 }}>Order Items</h4>
          <div className="table-wrap" style={{ marginBottom: 18 }}>
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Unit Price</th>
                  <th>Qty</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {selectedOrder.items?.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.product_name}</strong></td>
                    <td>₹{Number(item.price).toFixed(2)}</td>
                    <td>{item.quantity}</td>
                    <td>₹{Number(item.subtotal).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h4 style={{ marginBottom: 8 }}>Tracking Timeline</h4>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Remarks</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {!trackingInfo?.history?.length ? (
                  <tr>
                    <td colSpan={3} className="empty-state">No status updates recorded.</td>
                  </tr>
                ) : (
                  trackingInfo.history.map((h) => (
                    <tr key={h.id}>
                      <td><StatusBadge status={h.status} /></td>
                      <td>{h.remarks || "—"}</td>
                      <td>{new Date(h.updated_at).toLocaleString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Modal>
      )}
    </div>
  );
}
