/**
 * Subtle hand-drawn SVG underline for key headings.
 */
export function HandUnderline({ color = 'var(--terracotta)', className = '' }) {
  return (
    <svg
      viewBox="0 0 220 14"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      style={{
        display: 'block',
        width: '100%',
        maxWidth: '220px',
        height: '12px',
        marginTop: '4px',
      }}
    >
      <path
        d="M2 9.5C52 3.5 142 2.2 218 8.2"
        stroke={color}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
