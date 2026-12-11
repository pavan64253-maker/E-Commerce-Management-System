import React from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";

export function ToastStack({ toasts }) {
  if (!toasts.length) return null;
  return (
    <div className="toast-stack">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.type}`}>
          {t.type === "error" ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
