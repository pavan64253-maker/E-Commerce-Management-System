import React, { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, ShoppingCart, Search } from "lucide-react";
import { api } from "../api";
import { Modal } from "../components/Modal";

const emptyForm = {
  category: "",
  name: "",
  description: "",
  price: "",
  sku: "",
  stock: "10",
  low_stock_threshold: "5",
  is_active: true,
};

export function ProductsPage({ notify, activeCustomerId, onCartUpdated }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCat, setSelectedCat] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const loadCategories = async () => {
    try {
      const cats = await api.getCategories();
      setCategories(cats);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const loadProducts = async (catId = selectedCat, query = search) => {
    setLoading(true);
    try {
      let data;
      if (query.trim()) {
        data = await api.searchProducts(query.trim());
        if (catId) {
          data = data.filter((p) => String(p.category) === String(catId));
        }
      } else if (catId) {
        data = await api.getProductsByCategory(catId);
      } else {
        data = await api.getProducts();
      }
      setProducts(data);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
    loadProducts("", "");
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadProducts(selectedCat, search);
  };

  const handleCategoryChange = (catId) => {
    setSelectedCat(catId);
    loadProducts(catId, search);
  };

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...emptyForm,
      category: categories[0]?.id ? String(categories[0].id) : "",
    });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      category: String(p.category),
      name: p.name,
      description: p.description || "",
      price: String(p.price),
      sku: p.sku || "",
      stock: String(p.stock ?? 0),
      low_stock_threshold: String(p.low_stock_threshold ?? 10),
      is_active: p.is_active,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        category: Number(form.category),
        name: form.name,
        description: form.description,
        price: form.price,
        sku: form.sku || null,
        stock: Number(form.stock),
        low_stock_threshold: Number(form.low_stock_threshold),
        is_active: form.is_active,
      };
      if (editing) {
        await api.updateProduct(editing.id, payload);
        notify("Product updated successfully", "success");
      } else {
        await api.createProduct(payload);
        notify("Product added successfully", "success");
      }
      setModalOpen(false);
      await loadProducts(selectedCat, search);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Delete product "${p.name}"?`)) return;
    try {
      await api.deleteProduct(p.id);
      notify("Product deleted", "success");
      await loadProducts(selectedCat, search);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleAddToCart = async (p) => {
    if (!activeCustomerId) {
      notify("Select an active customer in the top bar first", "error");
      return;
    }
    try {
      await api.addToCart({
        customer_id: Number(activeCustomerId),
        product_id: p.id,
        quantity: 1,
      });
      notify(`Added "${p.name}" to cart`, "success");
      onCartUpdated?.();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  return (
    <div>
      <div className="toolbar">
        <form className="toolbar-group" onSubmit={handleSearchSubmit}>
          <input
            className="input search-input"
            placeholder="Search products by name or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="select"
            value={selectedCat}
            onChange={(e) => handleCategoryChange(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button className="btn btn-secondary" type="submit">
            <Search size={15} /> Search
          </button>
          {(search || selectedCat) && (
            <button
              className="btn btn-secondary"
              type="button"
              onClick={() => {
                setSearch("");
                setSelectedCat("");
                loadProducts("", "");
              }}
            >
              Reset
            </button>
          )}
        </form>
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> Add Product
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Product</th>
                <th>Category</th>
                <th>SKU</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="empty-state">Loading products...</td>
                </tr>
              ) : !products.length ? (
                <tr>
                  <td colSpan={8} className="empty-state">No products match your filter.</td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id}>
                    <td>#{p.id}</td>
                    <td>
                      <strong>{p.name}</strong>
                      {p.description && (
                        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                          {p.description.slice(0, 60)}
                        </div>
                      )}
                    </td>
                    <td>{p.category_name}</td>
                    <td>{p.sku || "—"}</td>
                    <td>₹{Number(p.price).toFixed(2)}</td>
                    <td>
                      <span
                        className={`badge ${
                          p.stock === 0
                            ? "badge-danger"
                            : p.is_low_stock
                            ? "badge-warning"
                            : "badge-success"
                        }`}
                      >
                        {p.stock} in stock
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${p.is_active ? "badge-success" : "badge-muted"}`}>
                        {p.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <div className="toolbar-group">
                        <button
                          className="btn btn-primary btn-sm"
                          disabled={!p.is_active || p.stock <= 0}
                          onClick={() => handleAddToCart(p)}
                          title="Add to active customer's cart"
                        >
                          <ShoppingCart size={14} /> Add
                        </button>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(p)}>
                          <Pencil size={14} />
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p)}>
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
          title={editing ? `Edit Product #${editing.id}` : "Add New Product"}
          onClose={() => setModalOpen(false)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" form="product-form" type="submit" disabled={saving}>
                {saving ? "Saving..." : editing ? "Save Changes" : "Add Product"}
              </button>
            </>
          }
        >
          <form id="product-form" className="form-grid" onSubmit={handleSubmit}>
            <div className="form-field">
              <label>Product Name</label>
              <input
                className="input"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label>Category</label>
              <select
                className="select"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="" disabled>Select category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label>Price (₹)</label>
              <input
                className="input"
                type="number"
                step="0.01"
                min="0"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label>SKU (Optional)</label>
              <input
                className="input"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label>Stock Quantity</label>
              <input
                className="input"
                type="number"
                min="0"
                required
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label>Low Stock Threshold</label>
              <input
                className="input"
                type="number"
                min="0"
                required
                value={form.low_stock_threshold}
                onChange={(e) => setForm({ ...form, low_stock_threshold: e.target.value })}
              />
            </div>
            <div className="form-field full">
              <label>Description</label>
              <textarea
                className="textarea"
                rows={2}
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
                Product is active and available for ordering
              </label>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
