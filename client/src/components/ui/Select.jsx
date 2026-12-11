import { useId } from 'react';
import './ui.css';

export function Select({ label, options = [], error, id, className = '', children, ...props }) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const errorId = error ? `${selectId}-error` : undefined;

  return (
    <div className={`km-field ${className}`}>
      {label && (
        <label className="km-label" htmlFor={selectId}>
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`km-select ${error ? 'km-select--error' : ''}`}
        aria-invalid={Boolean(error)}
        aria-describedby={errorId}
        {...props}
      >
        {children ||
          options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
      </select>
      {error && (
        <span id={errorId} className="km-field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
