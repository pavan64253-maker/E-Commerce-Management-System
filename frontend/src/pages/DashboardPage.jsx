import React, { useEffect, useState } from "react";
import {
  Users,
  Package,
  ShoppingBag,
  IndianRupee,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { api } from "../api";
import { StatusBadge } from "../components/StatusBadge";

const fmtCurrency = (val) =>
  `₹${Number(val || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function DashboardPage({ notify, onNavigate }) {
  const [overview, setOverview] = useState(null);
  const [orderStats, setOrderStats] = useState(null);
  const [productStats, setProductStats] = useState(null);
  const [salesStats, setSalesStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ov, ord, prod, sal] = await Promise.all([
        api.getDashboard(),
        api.getDashboardOrders(),
        api.getDashboardProducts(),
        api.getDashboardSales(),
      ]);
      setOverview(ov);
      setOrderStats(ord);
      setProductStats(prod);
      setSalesStats(sal);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  if (loading && !overview) {
    return <div className="empty-state">Loading dashboard analytics...</div>;
  }

  const maxCatRev = Math.max(
    1,
    ...(salesStats?.sales_by_category?.map((c) => c.revenue) || [1])
  );

  return (
    <div>
      <div className="toolbar">
        <div>
          <span style={{ color: "var(--text-muted)", fontSize: 13 }}>
            Real-time store metrics across customers, inventory, orders, and revenue
          </span>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={loadAll} disabled={loading}>
          <RefreshCw size={14} /> Refresh Metrics
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Revenue</div>
            <div className="stat-value">{fmtCurrency(overview?.total_revenue)}</div>
            <div className="stat-sub">
              Delivered: {fmtCurrency(salesStats?.delivered_revenue)}
            </div>
          </div>
          <div className="stat-icon" style={{ background: "#eef2ff", color: "#4f46e5" }}>
            <IndianRupee size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Orders</div>
            <div className="stat-value">{overview?.total_orders ?? 0}</div>
            <div className="stat-sub">
              Active: {overview?.active_orders ?? 0} · Delivered: {overview?.delivered_orders ?? 0}
            </div>
          </div>
          <div className="stat-icon" style={{ background: "#ecfdf5", color: "#059669" }}>
            <ShoppingBag size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Products</div>
            <div className="stat-value">{overview?.total_products ?? 0}</div>
            <div className="stat-sub">
              {overview?.total_categories ?? 0} categories · {productStats?.total_stock_units ?? 0} units
            </div>
          </div>
          <div className="stat-icon" style={{ background: "#f0f9ff", color: "#0284c7" }}>
            <Package size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Customers</div>
            <div className="stat-value">{overview?.total_customers ?? 0}</div>
            <div className="stat-sub">
              Avg Order: {fmtCurrency(orderStats?.average_order_value)}
            </div>
          </div>
          <div className="stat-icon" style={{ background: "#f3e8ff", color: "#7e22ce" }}>
            <Users size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Low Stock Alerts</div>
            <div className="stat-value" style={{ color: overview?.low_stock_count ? "var(--danger)" : "inherit" }}>
              {overview?.low_stock_count ?? 0}
            </div>
            <div className="stat-sub">
              Out of stock: {overview?.out_of_stock_count ?? 0}
            </div>
          </div>
          <div className="stat-icon" style={{ background: "#fef2f2", color: "#dc2626" }}>
            <AlertTriangle size={20} />
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3>Order Status Breakdown</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate("orders")}>
              View Orders
            </button>
          </div>
          <div className="card-body">
            {orderStats?.status_breakdown?.map((row) => (
              <div
                key={row.status}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "8px 0",
                  borderBottom: "1px solid var(--border)",
                }}
              >
                <StatusBadge status={row.status} />
                <div style={{ display: "flex", gap: 18, alignItems: "center", fontSize: 13 }}>
                  <strong>{row.count} orders</strong>
                  <span style={{ color: "var(--text-muted)", minWidth: 95, textAlign: "right" }}>
                    {fmtCurrency(row.amount)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Sales by Category</h3>
            <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
              {salesStats?.total_items_sold ?? 0} items sold
            </span>
          </div>
          <div className="card-body">
            {!salesStats?.sales_by_category?.length ? (
              <div className="empty-state">No sales recorded yet.</div>
            ) : (
              salesStats.sales_by_category.map((cat) => (
                <div key={cat.category_id} style={{ marginBottom: 14 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    <span>{cat.category_name} ({cat.units_sold} units)</span>
                    <span>{fmtCurrency(cat.revenue)}</span>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{ width: `${Math.min(100, (cat.revenue / maxCatRev) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3>Recent Orders</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate("orders")}>
              Manage All
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Status</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {!overview?.recent_orders?.length ? (
                  <tr>
                    <td colSpan={4} className="empty-state">
                      No orders placed yet.
                    </td>
                  </tr>
                ) : (
                  overview.recent_orders.map((ord) => (
                    <tr key={ord.id}>
                      <td>#{ord.id}</td>
                      <td>{ord.customer_name}</td>
                      <td>
                        <StatusBadge status={ord.status} />
                      </td>
                      <td>{fmtCurrency(ord.total_amount)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Low Stock Products</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate("inventory")}>
              Restock
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Stock</th>
                  <th>Threshold</th>
                </tr>
              </thead>
              <tbody>
                {!overview?.low_stock_products?.length ? (
                  <tr>
                    <td colSpan={4} className="empty-state">
                      All products are sufficiently stocked.
                    </td>
                  </tr>
                ) : (
                  overview.low_stock_products.map((item) => (
                    <tr key={item.product_id}>
                      <td>{item.product_name}</td>
                      <td>{item.category_name}</td>
                      <td>
                        <span className={`badge ${item.quantity === 0 ? "badge-danger" : "badge-warning"}`}>
                          {item.quantity} left
                        </span>
                      </td>
                      <td>{item.low_stock_threshold}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Top Selling Products</h3>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Units Sold</th>
                <th>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {!productStats?.top_selling_products?.length ? (
                <tr>
                  <td colSpan={4} className="empty-state">
                    No product sales data yet.
                  </td>
                </tr>
              ) : (
                productStats.top_selling_products.map((p) => (
                  <tr key={p.product_id}>
                    <td><strong>{p.product_name}</strong></td>
                    <td>{p.category_name}</td>
                    <td>{p.units_sold}</td>
                    <td>{fmtCurrency(p.revenue)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
