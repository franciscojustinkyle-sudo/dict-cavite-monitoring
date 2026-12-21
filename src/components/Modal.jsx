import { useEffect, useId } from "react";
import Icon from "./Icon.jsx";

export default function Modal({
  title,
  subtitle,
  onClose,
  children,
  footer,
  wide = false,
  closeOnBackdrop = true,
}) {
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const handleBackdropClick = (e) => {
    if (!closeOnBackdrop) return;
    if (e.target === e.currentTarget) {
      onClose?.();
    }
  };

  return (
    <div className="modal-backdrop" onClick={handleBackdropClick}>
      <div
        className={`modal ${wide ? "modal--wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitle ? descId : undefined}
      >
        <div className="modal__surface">
          <div className="modal__head">
            <div className="modal__titles">
              <h2 id={titleId}>{title}</h2>
              {subtitle && (
                <p id={descId} className="modal__subtitle">
                  {subtitle}
                </p>
              )}
            </div>

            <button
              type="button"
              className="icon-btn modal__close"
              onClick={onClose}
              aria-label="Close modal"
            >
              <Icon name="close" size={18} />
            </button>
          </div>

          <div className="modal__body">{children}</div>

          {footer && <div className="modal__foot">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
