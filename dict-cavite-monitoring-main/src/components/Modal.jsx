import { useEffect, useId, useRef } from "react";
import Icon from "./Icon.jsx";

export default function Modal({
  title,
  subtitle,
  onClose,
  children,
  footer,
  wide = false,
  closeOnBackdrop = true,
  bodyClassName = "",
}) {
  const ref = useRef(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (!dialog.open) {
      dialog.showModal();
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = prevOverflow;
      if (dialog.open) dialog.close();
    };
  }, []);

  const handleBackdropClick = (e) => {
    if (!closeOnBackdrop) return;

    if (e.target === ref.current) {
      onClose?.();
    }
  };

  return (
    <dialog
      ref={ref}
      className={`modal ${wide ? "modal--wide" : ""}`}
      aria-labelledby={titleId}
      aria-describedby={subtitle ? descId : undefined}
      onCancel={onClose}
      onClick={handleBackdropClick}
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

        <div className={`modal__body ${bodyClassName}`.trim()}>{children}</div>

        {footer && <div className="modal__foot">{footer}</div>}
      </div>
    </dialog>
  );
}
