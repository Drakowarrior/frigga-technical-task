import './ui.css';

export function EmptyState({ title, description, action = null, className = '' }) {
  return (
    <div className={`km-empty ${className}`}>
      <h3 className="km-empty-title">{title}</h3>
      {description && <p className="km-empty-body">{description}</p>}
      {action}
    </div>
  );
}
