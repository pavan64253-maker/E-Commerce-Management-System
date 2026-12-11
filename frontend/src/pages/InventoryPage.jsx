import React, { useEffect, useState } from "react";
import { AlertTriangle, RefreshCw, Pencil } from "lucide-react";
import { api } from "../api";
import { Modal } from "../components/Modal";

export function InventoryPage({ notify }) {
  const [items, setItems] = useState([]);
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [quantity, setQuantity] = useState("");
  const [threshold, setThreshold] = useState("");
  const [saving, setSaving] = useState(false);

  const loadInventory = async (onlyLow = lowStockOnly) => {
    setLoading(true);
    try {
      const data = onlyLow ? await api.getLowStock() : await api.getInventory();
      setItems(data);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInventory(false);
  }, []);

  const toggleMode = (onlyLow) => {
    setLowStockOnly(onlyLow);
    loadInventory(onlyLow);
  };

  const openEdit = (inv) => {
    setEditing(inv);
    setQuantity(String(inv.quantity));
    setThreshold(String(inv.low_stock_threshold));
  };

  const quickAdjust = async (inv, delta) => {
    try {
      await api.updateStock(inv.product_id, { adjustment: delta });
      notify(`Updated stock for "${inv.product_name}"`, "success");
      await loadInventory(lowStockOnly);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateStock(editing.product_id, {
        quantity: Number(quantity),
        low_stock_threshold: Number(threshold),
      });
      notify(`Stock updated for "${editing.product_name}"`, "success");
      setEditing(null);
      await loadInventory(lowStockOnly);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="toolbar">
        <div className="pill-tabs">
          <button
            className={`pill-tab ${!lowStockOnly ? "active" : ""}`}
            onClick={() => toggleMode(false)}
          >
            Complete Inventory
          </button>
          <button
            className={`pill-tab ${lowStockOnly ? "active" : ""}`}
            onClick={() => toggleMode(true)}
          >
            <AlertTriangle size={13} style={{ marginRight: 4, verticalAlign: "text-bottom" }} />
            Low Stock Alerts
          </button>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => loadInventory(lowStockOnly)}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Product ID</th>
                <th>Product</th>
                <th>Category</th>
                <th>SKU</th>
                <th>Quantity</th>
                <th>Threshold</th>
                <th>Status</th>
                <th>Quick Adjust</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="empty-state">Loading inventory...</td>
                </tr>
              ) : !items.length ? (
                <tr>
                  <td colSpan={8} className="empty-state">
                    {lowStockOnly ? "No low-stock products right now!" : "No inventory items found."}
                  </td>
                </tr>
              ) : (
                items.map((inv) => (
                  <tr key={inv.id}>
                    <td>#{inv.product_id}</td>
                    <td><strong>{inv.product_name}</strong></td>
                    <td>{inv.category_name}</td>
                    <td>{inv.sku || "—"}</td>
                    <td><strong>{inv.quantity}</strong></td>
                    <td>{inv.low_stock_threshold}</td>
                    <td>
                      <span
                        className={`badge ${
                          inv.quantity === 0
                            ? "badge-danger"
                            : inv.is_low_stock
                            ? "badge-warning"
                            : "badge-success"
                        }`}
                      >
                        {inv.quantity === 0
                          ? "Out of Stock"
                          : inv.is_low_stock
                          ? "Low Stock"
                          : "Healthy"}
                      </span>
                    </td>
                    <td>
                      <div className="toolbar-group">
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => quickAdjust(inv, -1)}
                          disabled={inv.quantity <= 0}
                        >
                          -1
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => quickAdjust(inv, 10)}
                        >
                          +10
                        </button>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => openEdit(inv)}
                        >
                          <Pencil size={13} /> Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <Modal
          title={`Update Stock — ${editing.product_name}`}
          onClose={() => setEditing(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn btn-primary" form="inv-form" type="submit" disabled={saving}>
                {saving ? "Saving..." : "Update Stock"}
              </button>
            </>
          }
        >
          <form id="inv-form" className="form-grid" onSubmit={handleSave}>
            <div className="form-field">
              <label>Quantity Available</label>
              <input
                className="input"
                type="number"
                min="0"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label>Low Stock Threshold</label>
              <input
                className="input"
                type="number"
                min="0"
                required
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
              />
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
