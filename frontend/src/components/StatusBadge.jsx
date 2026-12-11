import React from "react";

const STATUS_MAP = {
  PLACED: { label: "Placed", cls: "badge-placed" },
  CONFIRMED: { label: "Confirmed", cls: "badge-confirmed" },
  PACKED: { label: "Packed", cls: "badge-packed" },
  SHIPPED: { label: "Shipped", cls: "badge-shipped" },
  OUT_FOR_DELIVERY: { label: "Out for Delivery", cls: "badge-out" },
  DELIVERED: { label: "Delivered", cls: "badge-delivered" },
  CANCELLED: { label: "Cancelled", cls: "badge-cancelled" },
};

export const ORDER_STATUSES = [
  "PLACED",
  "CONFIRMED",
  "PACKED",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
];

export function StatusBadge({ status }) {
  const info = STATUS_MAP[status] || { label: status, cls: "badge-muted" };
  return <span className={`badge ${info.cls}`}>{info.label}</span>;
}
