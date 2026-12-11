import React, { useEffect, useState } from "react";
import { Plus, Minus, Trash2, ShoppingBag } from "lucide-react";
import { api } from "../api";

export function CartPage({
  notify,
  customers,
  activeCustomerId,
  onSelectCustomer,
  onCartUpdated,
  onOrderPlaced,
}) {
  const [cart, setCart] = useState(null);
  const [products, setProducts] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [addQty, setAddQty] = useState(1);
  const [shippingAddress, setShippingAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [placing, setPlacing] = useState(false);

  const selectedCustomer = customers.find(
    (c) => String(c.id) === String(activeCustomerId)
  );

  const loadProducts = async () => {
    try {
      const data = await api.getProducts();
      const active = data.filter((p) => p.is_active && p.stock > 0);
      setProducts(active);
      if (active.length && !selectedProductId) {
        setSelectedProductId(String(active[0].id));
      }
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const loadCart = async (custId = activeCustomerId) => {
    if (!custId) {
      setCart(null);
      return;
    }
    setLoading(true);
    try {
      const data = await api.getCart(custId);
      setCart(data);
      onCartUpdated?.(data.total_items || 0);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    loadCart(activeCustomerId);
    if (selectedCustomer) {
      setShippingAddress(selectedCustomer.address || "");
    }
  }, [activeCustomerId]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!activeCustomerId || !selectedProductId) return;
    try {
      await api.addToCart({
        customer_id: Number(activeCustomerId),
        product_id: Number(selectedProductId),
        quantity: Number(addQty),
      });
      notify("Product added to cart", "success");
      setAddQty(1);
      await loadCart(activeCustomerId);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleQtyChange = async (item, newQty) => {
    try {
      await api.updateCartItem(item.id, newQty);
      await loadCart(activeCustomerId);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleRemove = async (item) => {
    try {
      await api.removeCartItem(item.id);
      notify("Item removed from cart", "success");
      await loadCart(activeCustomerId);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleClear = async () => {
    if (!activeCustomerId || !window.confirm("Clear all items in this cart?")) return;
    try {
      await api.clearCart(activeCustomerId);
      notify("Cart cleared", "success");
      await loadCart(activeCustomerId);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!activeCustomerId) return;
    setPlacing(true);
    try {
      const order = await api.placeOrder({
        customer_id: Number(activeCustomerId),
        shipping_address: shippingAddress,
        notes,
      });
      notify(`Order #${order.id} placed successfully!`, "success");
      setNotes("");
      await loadCart(activeCustomerId);
      await loadProducts();
      onOrderPlaced?.();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setPlacing(false);
    }
  };

  if (!customers.length) {
    return (
      <div className="card">
        <div className="empty-state">
          Register at least one customer first before creating a cart.
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="toolbar">
        <div className="toolbar-group">
          <label style={{ fontSize: 13, fontWeight: 600 }}>Customer:</label>
          <select
            className="select"
            value={activeCustomerId}
            onChange={(e) => onSelectCustomer(e.target.value)}
          >
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.email})
              </option>
            ))}
          </select>
        </div>

        <form className="toolbar-group" onSubmit={handleAdd}>
          <select
            className="select"
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
          >
            {!products.length ? (
              <option value="">No in-stock products</option>
            ) : (
              products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — ₹{Number(p.price).toFixed(2)} ({p.stock} left)
                </option>
              ))
            )}
          </select>
          <input
            className="input"
            type="number"
            min="1"
            style={{ width: 80 }}
            value={addQty}
            onChange={(e) => setAddQty(e.target.value)}
          />
          <button className="btn btn-primary" type="submit" disabled={!products.length}>
            <Plus size={15} /> Add to Cart
          </button>
        </form>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3>
              Cart Items ({cart?.total_items ?? 0})
            </h3>
            {cart?.items?.length > 0 && (
              <button className="btn btn-danger btn-sm" onClick={handleClear}>
                <Trash2 size={14} /> Clear Cart
              </button>
            )}
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Price</th>
                  <th>Quantity</th>
                  <th>Subtotal</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="empty-state">Loading cart...</td>
                  </tr>
                ) : !cart?.items?.length ? (
                  <tr>
                    <td colSpan={5} className="empty-state">
                      Cart is empty. Add products above or from the Products page.
                    </td>
                  </tr>
                ) : (
                  cart.items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.product_name}</strong>
                        <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                          Available stock: {item.available_stock}
                        </div>
                      </td>
                      <td>₹{Number(item.product_price).toFixed(2)}</td>
                      <td>
                        <div className="toolbar-group">
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleQtyChange(item, item.quantity - 1)}
                          >
                            <Minus size={12} />
                          </button>
                          <strong>{item.quantity}</strong>
                          <button
                            className="btn btn-secondary btn-sm"
                            disabled={item.quantity >= item.available_stock}
                            onClick={() => handleQtyChange(item, item.quantity + 1)}
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      </td>
                      <td><strong>₹{Number(item.subtotal).toFixed(2)}</strong></td>
                      <td>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleRemove(item)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Checkout Summary</h3>
          </div>
          <form className="card-body" onSubmit={handlePlaceOrder}>
            <div style={{ marginBottom: 16, fontSize: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <span>Customer</span>
                <strong>{selectedCustomer?.name || "—"}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <span>Total Items</span>
                <strong>{cart?.total_items ?? 0}</strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  paddingTop: 10,
                  borderTop: "1px solid var(--border)",
                  fontSize: 17,
                }}
              >
                <strong>Total Amount</strong>
                <strong style={{ color: "var(--primary)" }}>
                  ₹{Number(cart?.total_amount || 0).toFixed(2)}
                </strong>
              </div>
            </div>

            <div className="form-field" style={{ marginBottom: 12 }}>
              <label>Shipping Address</label>
              <textarea
                className="textarea"
                rows={2}
                required
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
              />
            </div>

            <div className="form-field" style={{ marginBottom: 16 }}>
              <label>Order Notes (Optional)</label>
              <input
                className="input"
                placeholder="Delivery instructions..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <button
              className="btn btn-success"
              style={{ width: "100%" }}
              type="submit"
              disabled={placing || !cart?.items?.length}
            >
              <ShoppingBag size={16} />
              {placing ? "Placing Order..." : "Place Order"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
