import React, { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Package } from "lucide-react";
import { api } from "../api";
import { Modal } from "../components/Modal";

const emptyForm = { name: "", description: "", is_active: true };

export function CategoriesPage({ notify }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [selectedCat, setSelectedCat] = useState(null);
  const [catProducts, setCatProducts] = useState([]);

  const loadCategories = async () => {
    setLoading(true);
    try {
      const data = await api.getCategories();
      setCategories(data);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setForm({
      name: cat.name,
      description: cat.description || "",
      is_active: cat.is_active,
    });
    setModalOpen(true);
  };

  const viewProducts = async (cat) => {
    setSelectedCat(cat);
    try {
      const prods = await api.getProductsByCategory(cat.id);
      setCatProducts(prods);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.updateCategory(editing.id, form);
        notify("Category updated successfully", "success");
      } else {
        await api.createCategory(form);
        notify("Category created successfully", "success");
      }
      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"? Products in it will also be deleted.`)) return;
    try {
      await api.deleteCategory(cat.id);
      notify("Category deleted", "success");
      await loadCategories();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  return (
    <div>
      <div className="toolbar">
        <span style={{ color: "var(--text-muted)", fontSize: 13 }}>
          Organize your product catalog into active or archived categories
        </span>
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> Create Category
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Description</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="empty-state">Loading categories...</td>
                </tr>
              ) : !categories.length ? (
                <tr>
                  <td colSpan={5} className="empty-state">No categories found.</td>
                </tr>
              ) : (
                categories.map((cat) => (
                  <tr key={cat.id}>
                    <td>#{cat.id}</td>
                    <td><strong>{cat.name}</strong></td>
                    <td>{cat.description || "—"}</td>
                    <td>
                      <span className={`badge ${cat.is_active ? "badge-success" : "badge-muted"}`}>
                        {cat.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <div className="toolbar-group">
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => viewProducts(cat)}
                          title="View products in category"
                        >
                          <Package size={14} /> Products
                        </button>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(cat)}>
                          <Pencil size={14} />
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(cat)}>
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
          title={editing ? `Edit Category #${editing.id}` : "Create Category"}
          onClose={() => setModalOpen(false)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" form="cat-form" type="submit" disabled={saving}>
                {saving ? "Saving..." : editing ? "Save Changes" : "Create"}
              </button>
            </>
          }
        >
          <form id="cat-form" className="form-grid" onSubmit={handleSubmit}>
            <div className="form-field full">
              <label>Category Name</label>
              <input
                className="input"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="form-field full">
              <label>Description</label>
              <textarea
                className="textarea"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="form-field full">
              <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                />
                Active Category
              </label>
            </div>
          </form>
        </Modal>
      )}

      {selectedCat && (
        <Modal
          title={`Products in "${selectedCat.name}"`}
          onClose={() => setSelectedCat(null)}
          large
          footer={
            <button className="btn btn-secondary" onClick={() => setSelectedCat(null)}>Close</button>
          }
        >
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {!catProducts.length ? (
                  <tr>
                    <td colSpan={5} className="empty-state">No products in this category yet.</td>
                  </tr>
                ) : (
                  catProducts.map((p) => (
                    <tr key={p.id}>
                      <td>#{p.id}</td>
                      <td><strong>{p.name}</strong></td>
                      <td>₹{Number(p.price).toFixed(2)}</td>
                      <td>{p.stock}</td>
                      <td>
                        <span className={`badge ${p.is_active ? "badge-success" : "badge-muted"}`}>
                          {p.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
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
