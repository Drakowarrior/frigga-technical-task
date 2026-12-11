import './ui.css';

const WARM_PALETTE = [
  '#C8553D', // terracotta
  '#5A7D60', // sage
  '#B88424', // ochre mustard
  '#7A5C4D', // warm umber
  '#8C4A3E', // brick
  '#4E6B66', // slate olive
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
  return WARM_PALETTE[Math.abs(hash) % WARM_PALETTE.length];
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
