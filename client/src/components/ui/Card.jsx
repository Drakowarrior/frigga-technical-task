import './ui.css';

export function Card({ children, flat = false, className = '', ...props }) {
  return (
    <div className={`km-card ${flat ? 'km-card--flat' : ''} ${className}`} {...props}>
      {children}
    </div>
  );
}
