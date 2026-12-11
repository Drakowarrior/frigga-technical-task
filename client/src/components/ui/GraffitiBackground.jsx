import './GraffitiBackground.css';

/* 11 original inline SVG doodles — no external images, brands, or artists */
function DoodleRupee({ className = '', style }) {
  return (
    <svg
      className={`km-doodle ${className}`}
      style={style}
      width="72"
      height="84"
      viewBox="0 0 72 84"
      fill="none"
    >
      <path
        d="M16 14h40M16 30h38M22 14c16 0 24 8 24 18 0 11-10 18-26 18l26 24"
        stroke="var(--primary)"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DoodleCurvedArrow({ className = '', style }) {
  return (
    <svg
      className={`km-doodle ${className}`}
      style={style}
      width="96"
      height="64"
      viewBox="0 0 96 64"
      fill="none"
    >
      <path
        d="M8 48C24 18 54 12 84 28M70 16l16 13-18 6"
        stroke="var(--coral)"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DoodleChaiCup({ className = '', style }) {
  return (
    <svg
      className={`km-doodle ${className}`}
      style={style}
      width="84"
      height="84"
      viewBox="0 0 84 84"
      fill="none"
    >
      <path
        d="M20 34h34v22c0 10-7 16-17 16s-17-6-17-16V34z"
        stroke="var(--ink)"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path
        d="M54 39h7c5 0 8 3 8 8s-3 8-8 8h-7"
        stroke="var(--ink)"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M28 24c-2-5 3-8 1-13M38 23c-2-5 3-8 1-13M48 24c-2-5 3-8 1-13"
        stroke="var(--sunshine)"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function DoodleStar({ className = '', style }) {
  return (
    <svg
      className={`km-doodle ${className}`}
      style={style}
      width="64"
      height="64"
      viewBox="0 0 64 64"
      fill="none"
    >
      <path
        d="M32 6l7 17 18 2-14 12 4 18-15-9-15 9 4-18L7 25l18-2 7-17z"
        stroke="var(--sunshine)"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DoodleBlob({ className = '', style }) {
  return (
    <svg
      className={`km-doodle ${className}`}
      style={style}
      width="130"
      height="110"
      viewBox="0 0 130 110"
      fill="none"
    >
      <path
        d="M35 20c24-12 62-8 76 16 14 24 2 58-24 66-26 8-64-2-72-28-8-26-4-42 20-54z"
        fill="var(--mint)"
      />
      <circle cx="106" cy="22" r="5" fill="var(--primary)" />
      <circle cx="118" cy="36" r="3" fill="var(--coral)" />
    </svg>
  );
}

function DoodleZigZag({ className = '', style }) {
  return (
    <svg
      className={`km-doodle ${className}`}
      style={style}
      width="120"
      height="32"
      viewBox="0 0 120 32"
      fill="none"
    >
      <path
        d="M6 22l18-14 18 14 18-14 18 14 18-14 18 14"
        stroke="var(--primary)"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DoodleWhoPaidTag({ className = '', style }) {
  return (
    <svg
      className={`km-doodle ${className}`}
      style={style}
      width="148"
      height="62"
      viewBox="0 0 148 62"
      fill="none"
    >
      <rect
        x="4"
        y="6"
        width="136"
        height="46"
        rx="10"
        transform="rotate(-3 4 6)"
        stroke="var(--coral)"
        strokeWidth="3"
        strokeDasharray="6 4"
      />
      <text
        x="18"
        y="37"
        transform="rotate(-3 18 37)"
        fill="var(--ink)"
        fontFamily="var(--font-hand)"
        fontSize="26"
        fontWeight="600"
      >
        who paid?!
      </text>
    </svg>
  );
}

function DoodleAllSquareTag({ className = '', style }) {
  return (
    <svg
      className={`km-doodle ${className}`}
      style={style}
      width="140"
      height="58"
      viewBox="0 0 140 58"
      fill="none"
    >
      <path
        d="M10 44c34-3 78-4 118 2"
        stroke="var(--owed)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <text
        x="16"
        y="34"
        transform="rotate(2 16 34)"
        fill="var(--owed)"
        fontFamily="var(--font-hand)"
        fontSize="26"
        fontWeight="600"
      >
        all square!
      </text>
    </svg>
  );
}

function DoodleCoins({ className = '', style }) {
  return (
    <svg
      className={`km-doodle ${className}`}
      style={style}
      width="76"
      height="82"
      viewBox="0 0 76 82"
      fill="none"
    >
      <ellipse cx="38" cy="22" rx="22" ry="9" stroke="var(--sunshine)" strokeWidth="3.2" />
      <path
        d="M16 22v14c0 5 10 9 22 9s22-4 22-9V22M16 36v14c0 5 10 9 22 9s22-4 22-9V36M16 50v14c0 5 10 9 22 9s22-4 22-9V50"
        stroke="var(--sunshine)"
        strokeWidth="3.2"
      />
    </svg>
  );
}

function DoodlePizza({ className = '', style }) {
  return (
    <svg
      className={`km-doodle ${className}`}
      style={style}
      width="78"
      height="78"
      viewBox="0 0 78 78"
      fill="none"
    >
      <path
        d="M14 18c18-8 38-6 52 6L34 68 14 18z"
        stroke="var(--coral)"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <circle cx="34" cy="32" r="4" fill="var(--coral)" />
      <circle cx="44" cy="40" r="3.5" fill="var(--sunshine)" />
      <circle cx="31" cy="46" r="3" fill="var(--coral)" />
    </svg>
  );
}

function DoodleSprayDots({ className = '', style }) {
  return (
    <svg
      className={`km-doodle ${className}`}
      style={style}
      width="92"
      height="76"
      viewBox="0 0 92 76"
      fill="none"
    >
      <circle cx="20" cy="24" r="6" fill="var(--primary)" />
      <circle cx="42" cy="14" r="3.5" fill="var(--primary)" />
      <circle cx="56" cy="30" r="8" fill="var(--coral)" />
      <circle cx="34" cy="48" r="4.5" fill="var(--mint)" />
      <circle cx="72" cy="52" r="5" fill="var(--sunshine)" />
      <circle cx="14" cy="60" r="3" fill="var(--ink)" />
    </svg>
  );
}

export function GraffitiBackground({ variant = 'app' }) {
  return (
    <div className={`km-graffiti km-graffiti--${variant}`} aria-hidden="true">
      {variant === 'landing' && (
        <>
          <DoodleRupee className="km-doodle--drift" style={{ top: '9%', left: '3%' }} />
          <DoodleCurvedArrow style={{ top: '14%', right: '4%' }} />
          <DoodleChaiCup className="km-doodle--drift-alt" style={{ top: '38%', left: '2%' }} />
          <DoodleStar className="km-doodle--drift" style={{ top: '28%', right: '7%' }} />
          <DoodleWhoPaidTag style={{ top: '52%', right: '4%' }} />
          <DoodleBlob style={{ bottom: '18%', left: '-2%' }} />
          <DoodleZigZag style={{ bottom: '28%', right: '10%' }} />
          <DoodleAllSquareTag
            className="km-doodle--drift-alt"
            style={{ bottom: '10%', right: '6%' }}
          />
          <DoodleCoins style={{ top: '68%', left: '8%' }} />
          <DoodlePizza className="km-doodle--drift" style={{ bottom: '6%', left: '24%' }} />
          <DoodleSprayDots style={{ top: '78%', right: '26%' }} />
        </>
      )}

      {variant === 'auth' && (
        <>
          <DoodleRupee style={{ top: '12%', left: '6%' }} />
          <DoodleChaiCup style={{ bottom: '14%', left: '8%' }} />
          <DoodleWhoPaidTag style={{ top: '18%', right: '8%' }} />
          <DoodleStar style={{ bottom: '22%', right: '10%' }} />
          <DoodleSprayDots style={{ bottom: '8%', right: '26%' }} />
        </>
      )}

      {variant === 'app' && (
        <>
          <DoodleRupee style={{ top: '12%', right: '3%' }} />
          <DoodleChaiCup style={{ bottom: '10%', left: '2%' }} />
          <DoodleSprayDots style={{ bottom: '6%', right: '14%' }} />
        </>
      )}
    </div>
  );
}
