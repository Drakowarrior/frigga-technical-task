import { useId } from 'react';
import './ui.css';

export function Input({ label, error, hint, id, className = '', ...props }) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = error ? `${inputId}-error` : undefined;
  const hintId = hint && !error ? `${inputId}-hint` : undefined;

  return (
    <div className={`km-field ${className}`}>
      {label && (
        <label className="km-label" htmlFor={inputId}>
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`km-input ${error ? 'km-input--error' : ''}`}
        aria-invalid={Boolean(error)}
        aria-describedby={errorId || hintId}
        {...props}
      />
      {error && (
        <span id={errorId} className="km-field-error" role="alert">
          {error}
        </span>
      )}
      {!error && hint && (
        <span id={hintId} className="km-field-hint">
          {hint}
        </span>
      )}
    </div>
  );
}
