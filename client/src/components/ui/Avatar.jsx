import './ui.css';

const ACCENT_PALETTE = [
  '#4F46E5', // indigo primary (6.3:1 with #fff)
  '#C62E34', // coral/owe accessible (5.4:1 with #fff)
  '#0C7A5B', // mint/owed accessible (5.1:1 with #fff)
  '#B45309', // sunshine amber accessible (5.0:1 with #fff)
  '#0F766E', // deep teal (5.4:1 with #fff)
  '#14172B', // ink (17.2:1 with #fff)
];

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getColorForName(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return ACCENT_PALETTE[Math.abs(hash) % ACCENT_PALETTE.length];
}

export function Avatar({ name = '', size = 34, className = '' }) {
  const initials = getInitials(name);
  const backgroundColor = getColorForName(name);
  const fontSize = Math.max(11, Math.round(size * 0.38));

  return (
    <span
      className={`km-avatar ${className}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundColor,
        fontSize: `${fontSize}px`,
      }}
      title={name}
      aria-label={name}
    >
      {initials}
    </span>
  );
}
