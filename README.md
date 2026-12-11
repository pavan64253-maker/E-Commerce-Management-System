# CommerceFlow — E-Commerce Order & Inventory Management System

A full-stack E-Commerce Order, Inventory, and Customer Management platform with a clean showcase landing page, live store workspace, analytics dashboard, 7-stage order tracking, and an integrated Hybrid RAG AI Assistant.

---

## Features

- **Showcase Landing Page**: Hero overview with live store telemetry, workflow highlights, and one-click navigation into any module.
- **Executive Dashboard**: Real-time KPIs for revenue, order counts, low-stock alerts, category sales distribution, recent orders, and top-selling products.
- **Customer Management**: Register, view, search, update, and delete customers, plus per-customer order history and quick cart access.
- **Category & Product Catalog**: Full CRUD for categories and products, category filtering, keyword/SKU search, active/inactive status, and automatic inventory provisioning.
- **Inventory Control**: Real-time stock levels, configurable low-stock thresholds, low-stock alert views, and quick `+10` / `-1` stock adjustments.
- **Cart & Atomic Checkout**: Per-customer shopping cart with stock validation, quantity steppers, cart clearing, and transactional order placement (`transaction.atomic` + `select_for_update`).
- **7-Stage Order Tracking**: Full lifecycle tracking (`PLACED` → `CONFIRMED` → `PACKED` → `SHIPPED` → `OUT_FOR_DELIVERY` → `DELIVERED`, or `CANCELLED`) with timestamped status history and automatic stock restoration on cancellation.
- **Hybrid RAG AI Assistant**: Queries live store records (customers, products, inventory, orders, revenue, policies) using TF-IDF + cosine similarity retrieval, with optional `GEMINI_API_KEY` (`gemini-4-hydrogen`) support and zero-key local grounded synthesis fallback.

---

## Tech Stack

- **Backend**: Python 3.10, Django 5.2, Django REST Framework, MySQL (`mysqlclient`)
- **Frontend**: React 18, Vite, Lucide React
- **AI / Retrieval**: Custom TF-IDF + Cosine Similarity RAG Engine (with optional `google-genai` integration)

---

## Project Structure

```text
Customer_management_system/
├── projectapi/                  # Django + DRF Backend
│   ├── projectapi/              # Project settings, middleware, root URLs
│   ├── customer/                # Customer model & CRUD APIs
│   ├── category/                # Category model & CRUD APIs
│   ├── product/                 # Product model, search & category filter APIs
│   ├── inventory/               # Inventory model, stock updates & low-stock APIs
│   ├── cart/                    # Cart & CartItem models and APIs
│   ├── order/                   # Order & OrderItem models, atomic checkout & tests
│   ├── order_tracking/          # OrderStatusHistory model & tracking APIs
│   ├── dashboard/               # Analytics & summary APIs
│   └── chatbot/                 # Hybrid RAG engine, APIs & tests
└── frontend/                    # React + Vite Frontend
    ├── src/
    │   ├── api.js               # Centralized API client
    │   ├── App.jsx              # App shell & navigation
    │   ├── components/          # Modal, StatusBadge, Toast, RagChatbot
    │   └── pages/               # LandingPage, Dashboard, Customers, Categories, Products, Inventory, Cart, Orders
    └── vite.config.js           # Vite dev server & /api proxy config
```

---

## Database Schema & Relationships

- `Customer` 1 ↔ 1 `Cart`
- `Customer` 1 ↔ N `Order`
- `Category` 1 ↔ N `Product`
- `Product` 1 ↔ 1 `Inventory`
- `Cart` 1 ↔ N `CartItem` → `Product`
- `Order` 1 ↔ N `OrderItem` → `Product`
- `Order` 1 ↔ N `OrderStatusHistory`

---

## API Endpoints

### Customers
- `POST /api/customers/` — Register customer
- `GET /api/customers/` — Get all customers
- `GET /api/customers/<id>/` — Get customer details
- `PUT /api/customers/<id>/` — Update customer
- `DELETE /api/customers/<id>/` — Delete customer

### Categories
- `POST /api/categories/` — Create category
- `GET /api/categories/` — Get all categories
- `GET /api/categories/<id>/` — Get category details
- `PUT /api/categories/<id>/` — Update category
- `DELETE /api/categories/<id>/` — Delete category

### Products
- `POST /api/products/` — Add product
- `GET /api/products/` — Get all products
- `GET /api/products/<id>/` — Get product details
- `PUT /api/products/<id>/` — Update product
- `DELETE /api/products/<id>/` — Delete product
- `GET /api/products/category/<category_id>/` — Get products by category
- `GET /api/products/search/?name=<query>` — Search products

### Inventory
- `GET /api/inventory/` — Get complete inventory
- `GET /api/inventory/<product_id>/` — Get product stock
- `PUT /api/inventory/<product_id>/` — Update stock / threshold
- `GET /api/inventory/low-stock/` — Get low-stock products

### Cart
- `POST /api/cart/` — Add product to cart
- `GET /api/cart/<customer_id>/` — View customer cart
- `PUT /api/cart/<id>/` — Update cart item quantity
- `DELETE /api/cart/<id>/` — Remove item from cart
- `DELETE /api/cart/clear/<customer_id>/` — Clear customer cart

### Orders & Tracking
- `POST /api/orders/` — Place order (from customer cart or explicit `items`)
- `GET /api/orders/` — Get all orders
- `GET /api/orders/<id>/` — Get order details
- `PUT /api/orders/<id>/` — Update order
- `DELETE /api/orders/<id>/` — Cancel order (restores inventory stock)
- `GET /api/orders/customer/<customer_id>/` — Get customer orders
- `GET /api/orders/<id>/status/` — Check order status & tracking history
- `PUT /api/orders/<id>/status/` — Update order status
- `GET /api/orders/status/<status>/` — Get orders by status

### Dashboard
- `GET /api/dashboard/` — Store overview statistics
- `GET /api/dashboard/orders/` — Order statistics
- `GET /api/dashboard/products/` — Product statistics
- `GET /api/dashboard/sales/` — Sales summary

### AI Assistant (RAG)
- `POST /api/chatbot/ask/` — Query live store data (`{ "query": "..." }`)
- `GET /api/chatbot/status/` — Check indexed knowledge chunk counts

---

## Local Setup & Running

### 1. Database Setup
Ensure MySQL is running on `localhost:3306` with database `customer_db` (configured in `projectapi/projectapi/settings.py`).

### 2. Run Backend (Port 8001)
```powershell
cd projectapi
..\venv\Scripts\python.exe manage.py migrate
..\venv\Scripts\python.exe manage.py runserver 8001
```
*(Note: [frontend/vite.config.js](frontend/vite.config.js) proxies `/api` requests to `http://127.0.0.1:8001`.)*

### 3. Run Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Verification & Tests

Run backend API & RAG tests:
```powershell
cd projectapi
..\venv\Scripts\python.exe manage.py test --verbosity=2
```

Build frontend production bundle:
```powershell
cd frontend
npm run build
```
