const API_BASE = import.meta.env.VITE_API_BASE || "/api";

async function request(path, options = {}) {
  const config = {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  };
  const res = await fetch(`${API_BASE}${path}`, config);
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { detail: text };
  }
  if (!res.ok) {
    const errMsg =
      data?.error ||
      data?.detail ||
      (typeof data === "object" && data
        ? Object.entries(data)
            .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
            .join(" | ")
        : null) ||
      `Request failed with status ${res.status}`;
    throw new Error(errMsg);
  }
  return data;
}

export const api = {
  // Dashboard
  getDashboard: () => request("/dashboard/"),
  getDashboardOrders: () => request("/dashboard/orders/"),
  getDashboardProducts: () => request("/dashboard/products/"),
  getDashboardSales: () => request("/dashboard/sales/"),

  // Customers
  getCustomers: () => request("/customers/"),
  getCustomer: (id) => request(`/customers/${id}/`),
  createCustomer: (payload) =>
    request("/customers/", { method: "POST", body: JSON.stringify(payload) }),
  updateCustomer: (id, payload) =>
    request(`/customers/${id}/`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteCustomer: (id) => request(`/customers/${id}/`, { method: "DELETE" }),

  // Categories
  getCategories: () => request("/categories/"),
  getCategory: (id) => request(`/categories/${id}/`),
  createCategory: (payload) =>
    request("/categories/", { method: "POST", body: JSON.stringify(payload) }),
  updateCategory: (id, payload) =>
    request(`/categories/${id}/`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteCategory: (id) => request(`/categories/${id}/`, { method: "DELETE" }),

  // Products
  getProducts: () => request("/products/"),
  getProduct: (id) => request(`/products/${id}/`),
  createProduct: (payload) =>
    request("/products/", { method: "POST", body: JSON.stringify(payload) }),
  updateProduct: (id, payload) =>
    request(`/products/${id}/`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteProduct: (id) => request(`/products/${id}/`, { method: "DELETE" }),
  getProductsByCategory: (categoryId) =>
    request(`/products/category/${categoryId}/`),
  searchProducts: (name) =>
    request(`/products/search/?name=${encodeURIComponent(name)}`),

  // Inventory
  getInventory: () => request("/inventory/"),
  getProductStock: (productId) => request(`/inventory/${productId}/`),
  updateStock: (productId, payload) =>
    request(`/inventory/${productId}/`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  getLowStock: () => request("/inventory/low-stock/"),

  // Cart
  addToCart: (payload) =>
    request("/cart/", { method: "POST", body: JSON.stringify(payload) }),
  getCart: (customerId) => request(`/cart/${customerId}/`),
  updateCartItem: (itemId, quantity) =>
    request(`/cart/${itemId}/`, {
      method: "PUT",
      body: JSON.stringify({ quantity }),
    }),
  removeCartItem: (itemId) => request(`/cart/${itemId}/`, { method: "DELETE" }),
  clearCart: (customerId) =>
    request(`/cart/clear/${customerId}/`, { method: "DELETE" }),

  // Orders & Order Tracking
  placeOrder: (payload) =>
    request("/orders/", { method: "POST", body: JSON.stringify(payload) }),
  getOrders: () => request("/orders/"),
  getOrder: (id) => request(`/orders/${id}/`),
  updateOrder: (id, payload) =>
    request(`/orders/${id}/`, { method: "PUT", body: JSON.stringify(payload) }),
  cancelOrder: (id) => request(`/orders/${id}/`, { method: "DELETE" }),
  getCustomerOrders: (customerId) => request(`/orders/customer/${customerId}/`),
  getOrderStatus: (id) => request(`/orders/${id}/status/`),
  updateOrderStatus: (id, payload) =>
    request(`/orders/${id}/status/`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  getOrdersByStatus: (statusName) => request(`/orders/status/${statusName}/`),

  // RAG Chatbot
  getChatbotStatus: () => request("/chatbot/status/"),
  askChatbot: (payload) =>
    request("/chatbot/ask/", { method: "POST", body: JSON.stringify(payload) }),
};
