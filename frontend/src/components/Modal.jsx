import React from "react";
import { X } from "lucide-react";

export function Modal({ title, onClose, children, footer, large = false }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className={`modal ${large ? "modal-lg" : ""}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="btn btn-secondary btn-sm" onClick={onClose} type="button">
            <X size={15} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
