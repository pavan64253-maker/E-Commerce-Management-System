import React, { useCallback, useEffect, useState } from "react";
import {
  LayoutDashboard,
  Users,
  Tags,
  Package,
  Warehouse,
  ShoppingCart,
  ClipboardList,
  Store,
  Home,
} from "lucide-react";
import { api } from "./api";
import { ToastStack } from "./components/Toast";
import { RagChatbot } from "./components/RagChatbot";
import { LandingPage } from "./pages/LandingPage";
import { DashboardPage } from "./pages/DashboardPage";
import { CustomersPage } from "./pages/CustomersPage";
import { CategoriesPage } from "./pages/CategoriesPage";
import { ProductsPage } from "./pages/ProductsPage";
import { InventoryPage } from "./pages/InventoryPage";
import { CartPage } from "./pages/CartPage";
import { OrdersPage } from "./pages/OrdersPage";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", subtitle: "Overview, sales & store metrics", icon: LayoutDashboard },
  { id: "customers", label: "Customers", subtitle: "Customer directory & order history", icon: Users },
  { id: "categories", label: "Categories", subtitle: "Manage product categories", icon: Tags },
  { id: "products", label: "Products", subtitle: "Catalog, search & quick add to cart", icon: Package },
  { id: "inventory", label: "Inventory", subtitle: "Stock levels & low-stock alerts", icon: Warehouse },
  { id: "cart", label: "Cart & Checkout", subtitle: "Customer cart & order placement", icon: ShoppingCart },
  { id: "orders", label: "Orders & Tracking", subtitle: "Order lifecycle & delivery tracking", icon: ClipboardList },
];

export default function App() {
  const [page, setPage] = useState("landing");
  const [chatbotOpen, setChatbotOpen] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [activeCustomerId, setActiveCustomerId] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, type = "success") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const refreshCartBadge = useCallback(async (custId) => {
    if (!custId) {
      setCartCount(0);
      return;
    }
    try {
      const cart = await api.getCart(custId);
      setCartCount(cart.total_items || 0);
    } catch {
      setCartCount(0);
    }
  }, []);

  const syncCustomers = useCallback(
    (list) => {
      setCustomers(list);
      if (list.length > 0) {
        const stillExists = list.some((c) => String(c.id) === String(activeCustomerId));
        const nextId = stillExists ? activeCustomerId : String(list[0].id);
        setActiveCustomerId(nextId);
        refreshCartBadge(nextId);
      } else {
        setActiveCustomerId("");
        setCartCount(0);
      }
    },
    [activeCustomerId, refreshCartBadge]
  );

  useEffect(() => {
    api
      .getCustomers()
      .then((list) => syncCustomers(list))
      .catch(() => {});
  }, []);

  const handleCustomerSelect = (id) => {
    setActiveCustomerId(id);
    refreshCartBadge(id);
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === page) || NAV_ITEMS[0];

  if (page === "landing") {
    return (
      <>
        <LandingPage
          onLaunchApp={(target) => setPage(target || "dashboard")}
          onOpenChatbot={() => setChatbotOpen(true)}
        />
        <ToastStack toasts={toasts} />
        <RagChatbot open={chatbotOpen} onOpenChange={setChatbotOpen} />
      </>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand" style={{ cursor: "pointer" }} onClick={() => setPage("landing")}>
          <div className="brand-icon">
            <Store size={20} />
          </div>
          <div>
            <h1>CommerceFlow</h1>
            <span>Order & Inventory Suite</span>
          </div>
        </div>

        <nav className="nav-list">
          <button
            className="nav-btn"
            onClick={() => setPage("landing")}
          >
            <Home size={17} />
            <span>Project Showcase</span>
          </button>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`nav-btn ${page === item.id ? "active" : ""}`}
                onClick={() => setPage(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {item.id === "cart" && cartCount > 0 && (
                  <span className="nav-badge">{cartCount}</span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-title">
            <h2>{currentNav.label}</h2>
            <p>{currentNav.subtitle}</p>
          </div>

          <div className="topbar-actions">
            {customers.length > 0 && (
              <div className="active-customer-box">
                <span style={{ color: "var(--text-muted)" }}>Active Customer:</span>
                <select
                  value={activeCustomerId}
                  onChange={(e) => handleCustomerSelect(e.target.value)}
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (#{c.id})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <button className="btn btn-secondary btn-sm" onClick={() => setPage("cart")}>
              <ShoppingCart size={15} /> Cart ({cartCount})
            </button>
          </div>
        </header>

        <main className="content">
          {page === "dashboard" && (
            <DashboardPage notify={notify} onNavigate={setPage} />
          )}
          {page === "customers" && (
            <CustomersPage
              notify={notify}
              onCustomersChanged={syncCustomers}
              onSelectCustomerForCart={(id) => {
                handleCustomerSelect(String(id));
                setPage("cart");
              }}
            />
          )}
          {page === "categories" && <CategoriesPage notify={notify} />}
          {page === "products" && (
            <ProductsPage
              notify={notify}
              activeCustomerId={activeCustomerId}
              onCartUpdated={() => refreshCartBadge(activeCustomerId)}
            />
          )}
          {page === "inventory" && <InventoryPage notify={notify} />}
          {page === "cart" && (
            <CartPage
              notify={notify}
              customers={customers}
              activeCustomerId={activeCustomerId}
              onSelectCustomer={handleCustomerSelect}
              onCartUpdated={(count) =>
                typeof count === "number"
                  ? setCartCount(count)
                  : refreshCartBadge(activeCustomerId)
              }
              onOrderPlaced={() => setPage("orders")}
            />
          )}
          {page === "orders" && <OrdersPage notify={notify} />}
        </main>
      </div>

      <ToastStack toasts={toasts} />
      <RagChatbot open={chatbotOpen} onOpenChange={setChatbotOpen} />
    </div>
  );
}
