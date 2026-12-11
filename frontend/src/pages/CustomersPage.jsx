import React, { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Eye, ShoppingCart } from "lucide-react";
import { api } from "../api";
import { Modal } from "../components/Modal";
import { StatusBadge } from "../components/StatusBadge";

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  age: "",
};

export function CustomersPage({
  notify,
  onCustomersChanged,
  onSelectCustomerForCart,
}) {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [detailCustomer, setDetailCustomer] = useState(null);
  const [customerOrders, setCustomerOrders] = useState([]);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const data = await api.getCustomers();
      setCustomers(data);
      onCustomersChanged?.(data);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setForm({
      name: c.name,
      email: c.email,
      phone: c.phone,
      address: c.address,
      city: c.city,
      age: String(c.age),
    });
    setModalOpen(true);
  };

  const openDetails = async (c) => {
    setDetailCustomer(c);
    try {
      const orders = await api.getCustomerOrders(c.id);
      setCustomerOrders(orders);
    } catch (err) {
      notify(err.message, "error");
      setCustomerOrders([]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, age: Number(form.age) };
      if (editing) {
        await api.updateCustomer(editing.id, payload);
        notify("Customer updated successfully", "success");
      } else {
        await api.createCustomer(payload);
        notify("Customer registered successfully", "success");
      }
      setModalOpen(false);
      await loadCustomers();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c) => {
    if (!window.confirm(`Delete customer "${c.name}"?`)) return;
    try {
      await api.deleteCustomer(c.id);
      notify("Customer deleted", "success");
      await loadCustomers();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const filtered = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <div className="toolbar">
        <div className="toolbar-group">
          <input
            className="input search-input"
            placeholder="Search by name, email, city, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> Register Customer
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>City</th>
                <th>Age</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="empty-state">
                    Loading customers...
                  </td>
                </tr>
              ) : !filtered.length ? (
                <tr>
                  <td colSpan={7} className="empty-state">
                    No customers found.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id}>
                    <td>#{c.id}</td>
                    <td><strong>{c.name}</strong></td>
                    <td>{c.email}</td>
                    <td>{c.phone}</td>
                    <td>{c.city}</td>
                    <td>{c.age}</td>
                    <td>
                      <div className="toolbar-group">
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => openDetails(c)}
                          title="View details & orders"
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => onSelectCustomerForCart?.(c.id)}
                          title="Open customer cart"
                        >
                          <ShoppingCart size={14} />
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEdit(c)}
                          title="Edit customer"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(c)}
                          title="Delete customer"
                        >
                          <Trash2 size={14} />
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

      {modalOpen && (
        <Modal
          title={editing ? `Edit Customer #${editing.id}` : "Register New Customer"}
          onClose={() => setModalOpen(false)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" form="customer-form" type="submit" disabled={saving}>
                {saving ? "Saving..." : editing ? "Save Changes" : "Register"}
              </button>
            </>
          }
        >
          <form id="customer-form" className="form-grid" onSubmit={handleSubmit}>
            <div className="form-field">
              <label>Full Name</label>
              <input
                className="input"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label>Email</label>
              <input
                className="input"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label>Phone</label>
              <input
                className="input"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label>Age</label>
              <input
                className="input"
                type="number"
                min="1"
                required
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label>City</label>
              <input
                className="input"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>
            <div className="form-field full">
              <label>Address</label>
              <textarea
                className="textarea"
                rows={2}
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
          </form>
        </Modal>
      )}

      {detailCustomer && (
        <Modal
          title={`Customer Profile — ${detailCustomer.name}`}
          onClose={() => setDetailCustomer(null)}
          large
          footer={
            <button className="btn btn-secondary" onClick={() => setDetailCustomer(null)}>
              Close
            </button>
          }
        >
          <div className="form-grid" style={{ marginBottom: 18 }}>
            <div><strong>Email:</strong> {detailCustomer.email}</div>
            <div><strong>Phone:</strong> {detailCustomer.phone}</div>
            <div><strong>City:</strong> {detailCustomer.city}</div>
            <div><strong>Age:</strong> {detailCustomer.age}</div>
            <div className="form-field full">
              <strong>Address:</strong> {detailCustomer.address}
            </div>
          </div>
          <h4 style={{ marginBottom: 10 }}>Order History ({customerOrders.length})</h4>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Status</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {!customerOrders.length ? (
                  <tr>
                    <td colSpan={5} className="empty-state">
                      This customer has no orders yet.
                    </td>
                  </tr>
                ) : (
                  customerOrders.map((o) => (
                    <tr key={o.id}>
                      <td>#{o.id}</td>
                      <td><StatusBadge status={o.status} /></td>
                      <td>{o.items?.length || 0}</td>
                      <td>₹{Number(o.total_amount).toFixed(2)}</td>
                      <td>{new Date(o.created_at).toLocaleString()}</td>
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
