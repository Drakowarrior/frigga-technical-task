import { useToast } from '../../hooks/useToast.js';
import './ui.css';

export function ToastStack() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="km-toast-stack" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <div key={toast.id} className={`km-toast km-toast--${toast.tone}`} role="status">
          <span>{toast.message}</span>
          <button
            type="button"
            className="km-toast-close"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
          >
            &times;
          </button>
        </div>
      ))}
    </div>
  );
}
