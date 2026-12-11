import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  Package,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Store,
  Tags,
  TrendingUp,
  Users,
  Warehouse,
} from "lucide-react";
import { api } from "../api";

const MODULES = [
  {
    id: "dashboard",
    title: "Executive Dashboard",
    desc: "Monitor store revenue, category sales performance, order status distribution, and top-selling items at a glance.",
    tag: "Analytics & KPIs",
    icon: LayoutDashboard,
    color: "#4f46e5",
    bg: "#eef2ff",
  },
  {
    id: "customers",
    title: "Customer Directory",
    desc: "Register, search, update, and inspect customer profiles along with their complete order history.",
    tag: "Customer Profiles",
    icon: Users,
    color: "#7e22ce",
    bg: "#f3e8ff",
  },
  {
    id: "products",
    title: "Product Catalog & Search",
    desc: "Manage SKUs, pricing, category filtering, instant product search, and one-click cart additions.",
    tag: "Catalog Management",
    icon: Package,
    color: "#0284c7",
    bg: "#f0f9ff",
  },
  {
    id: "inventory",
    title: "Inventory & Low-Stock Alerts",
    desc: "Track available stock per product, spotlight low-stock alerts, and perform instant quantity adjustments.",
    tag: "Stock Control",
    icon: Warehouse,
    color: "#d97706",
    bg: "#fffbeb",
  },
  {
    id: "cart",
    title: "Cart & Smooth Checkout",
    desc: "Manage per-customer carts with live stock validation, quantity controls, and instant order placement.",
    tag: "Order Checkout",
    icon: ShoppingCart,
    color: "#059669",
    bg: "#ecfdf5",
  },
  {
    id: "orders",
    title: "7-Stage Order Tracking",
    desc: "Track every order from Placed to Delivered with live status timelines and automatic stock restoration on cancel.",
    tag: "Fulfillment & Delivery",
    icon: ClipboardList,
    color: "#dc2626",
    bg: "#fef2f2",
  },
];

const WORKFLOW_HIGHLIGHTS = [
  "Customer Profiles",
  "Category Organization",
  "Product Catalog",
  "Low-Stock Alerts",
  "Cart & Checkout",
  "7-Stage Order Tracking",
];

export function LandingPage({ onLaunchApp, onOpenChatbot }) {
  const [metrics, setMetrics] = useState(null);
  const [assistantStatus, setAssistantStatus] = useState(null);

  useEffect(() => {
    api.getDashboard().then(setMetrics).catch(() => {});
    api.getChatbotStatus().then(setAssistantStatus).catch(() => {});
  }, []);

  return (
    <div className="landing-page">
      {/* Top Navbar */}
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <div className="landing-brand">
            <div className="brand-icon">
              <Store size={20} />
            </div>
            <div>
              <strong>CommerceFlow</strong>
              <span>Order & Inventory Suite</span>
            </div>
          </div>

          <nav className="landing-links">
            <a href="#features">Modules</a>
            <a href="#workflow">Workflow</a>
            <a href="#assistant">AI Assistant</a>
          </nav>

          <div className="toolbar-group">
            <button
              className="btn btn-secondary btn-sm"
              onClick={onOpenChatbot}
            >
              <Sparkles size={14} /> AI Assistant
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => onLaunchApp("dashboard")}
            >
              Open Workspace <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-inner">
          <div className="hero-copy">
            <div className="hero-pill">
              <Sparkles size={14} />
              All-in-One E-Commerce Operations Suite
            </div>
            <h1>
              Smart E-Commerce <span>Order, Inventory & Customer</span> Management
            </h1>
            <p className="hero-subtitle">
              Streamline your entire store workflow in one unified workspace—manage customers,
              organize product categories, monitor low-stock alerts, process cart checkouts,
              track every delivery milestone, and get instant answers from your AI Assistant.
            </p>

            <div className="hero-cta">
              <button
                className="btn btn-primary hero-btn"
                onClick={() => onLaunchApp("dashboard")}
              >
                Explore Live Workspace <ArrowRight size={16} />
              </button>
              <button
                className="btn btn-secondary hero-btn"
                onClick={onOpenChatbot}
              >
                <Bot size={16} /> Try AI Store Assistant
              </button>
            </div>

            <div className="hero-checks">
              <span><CheckCircle2 size={15} /> Real-Time Stock Protection</span>
              <span><CheckCircle2 size={15} /> 7-Stage Delivery Tracking</span>
              <span><CheckCircle2 size={15} /> Instant Store Insights</span>
            </div>
          </div>

          {/* Live Store Snapshot Card */}
          <div className="hero-showcase-card">
            <div className="showcase-head">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span className="live-dot" />
                <strong>Live Store Snapshot</strong>
              </div>
              <span className="badge badge-success">Store Active</span>
            </div>

            <div className="showcase-kpi-grid">
              <div className="showcase-kpi">
                <span>Total Revenue</span>
                <strong>
                  ₹{Number(metrics?.total_revenue || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </strong>
              </div>
              <div className="showcase-kpi">
                <span>Total Orders</span>
                <strong>{metrics?.total_orders ?? "—"}</strong>
              </div>
              <div className="showcase-kpi">
                <span>Products</span>
                <strong>{metrics?.total_products ?? "—"}</strong>
              </div>
              <div className="showcase-kpi">
                <span>Customers</span>
                <strong>{metrics?.total_customers ?? "—"}</strong>
              </div>
            </div>

            <div className="showcase-rag-box">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 600, fontSize: 13 }}>
                  <Sparkles size={14} color="#6366f1" /> Smart Store Assistant
                </span>
                <span className="badge badge-confirmed">
                  {assistantStatus ? `${assistantStatus.total_indexed_chunks} records synced` : "Ready"}
                </span>
              </div>
              <p style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
                Ask natural questions about customer orders, low-stock items, product prices,
                and revenue summaries anytime.
              </p>
            </div>

            <div className="showcase-quick-links">
              <button className="quick-jump" onClick={() => onLaunchApp("products")}>
                <Package size={14} /> Products
              </button>
              <button className="quick-jump" onClick={() => onLaunchApp("cart")}>
                <ShoppingCart size={14} /> Cart
              </button>
              <button className="quick-jump" onClick={() => onLaunchApp("orders")}>
                <ClipboardList size={14} /> Orders
              </button>
              <button className="quick-jump" onClick={() => onLaunchApp("categories")}>
                <Tags size={14} /> Categories
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Strip */}
      <section className="tech-strip">
        <div className="tech-strip-inner">
          {WORKFLOW_HIGHLIGHTS.map((item) => (
            <span key={item} className="tech-badge">{item}</span>
          ))}
        </div>
      </section>

      {/* Modules Showcase */}
      <section id="features" className="landing-section">
        <div className="section-head">
          <span className="section-eyebrow">Store Modules</span>
          <h2>Click any module to jump straight into the workspace</h2>
          <p>
            Every section works seamlessly together—from customer onboarding to final delivery tracking.
          </p>
        </div>

        <div className="modules-grid">
          {MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.id}
                className="module-card"
                onClick={() => onLaunchApp(mod.id)}
              >
                <div
                  className="module-icon"
                  style={{ background: mod.bg, color: mod.color }}
                >
                  <Icon size={22} />
                </div>
                <h3>{mod.title}</h3>
                <p>{mod.desc}</p>
                <div className="module-foot">
                  <code>{mod.tag}</code>
                  <span className="module-go">
                    Open <ArrowRight size={13} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Workflow Highlights */}
      <section id="workflow" className="landing-section alt-bg">
        <div className="section-inner-wide">
          <div className="section-head">
            <span className="section-eyebrow">End-to-End Flow</span>
            <h2>Designed for Complete Store Operations</h2>
          </div>

          <div className="arch-grid">
            <div className="arch-card">
              <div className="arch-icon"><TrendingUp size={20} /></div>
              <h3>Unified Catalog & Customer Hub</h3>
              <p>
                Keep customer details, active product categories, pricing, SKUs, and purchase
                histories neatly connected in one place.
              </p>
            </div>

            <div className="arch-card">
              <div className="arch-icon"><ShieldCheck size={20} /></div>
              <h3>Protected Inventory & Checkout</h3>
              <p>
                Every order automatically verifies and deducts available stock, flags low-stock
                items early, and restores inventory if an order is cancelled.
              </p>
            </div>

            <div id="assistant" className="arch-card">
              <div className="arch-icon"><Bot size={20} /></div>
              <h3>Fulfillment Tracking & AI Assistant</h3>
              <p>
                Follow orders across all 7 delivery stages with timestamped updates, and query
                your live store data instantly using the built-in AI Assistant.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="bottom-cta">
        <h2>Ready to explore CommerceFlow?</h2>
        <p>
          Manage customers, adjust inventory, place orders from cart, track deliveries, and ask the AI Assistant.
        </p>
        <div className="hero-cta" style={{ justifyContent: "center" }}>
          <button
            className="btn btn-primary hero-btn"
            onClick={() => onLaunchApp("dashboard")}
          >
            Open Dashboard <ArrowRight size={16} />
          </button>
          <button
            className="btn btn-secondary hero-btn"
            onClick={onOpenChatbot}
          >
            <Sparkles size={16} /> Launch AI Assistant
          </button>
        </div>
      </section>
    </div>
  );
}
