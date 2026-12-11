import './ui.css';

export function Skeleton({ width = '100%', height = '1rem', className = '' }) {
  return (
    <span className={`km-skeleton ${className}`} style={{ width, height }} aria-hidden="true" />
  );
}
