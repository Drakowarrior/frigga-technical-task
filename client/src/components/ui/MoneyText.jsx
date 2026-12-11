import { useEffect, useState } from 'react';
import { formatPaiseToINR } from '../../utils/money.js';
import './ui.css';

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Formats integer paise to INR and applies semantic colour:
 * - tone="auto" (default when signed): >0 sage (owed to you), <0 brick (you owe), 0 neutral
 * - tone="owed" | "owe" | "neutral"
 * - animate: eases balance counter from 0 to target paise (respects reduced motion)
 */
export function MoneyText({
  paise = 0,
  signed = false,
  tone = 'auto',
  showZeroDecimals = false,
  animate = false,
  className = '',
}) {
  const [displayPaise, setDisplayPaise] = useState(animate ? 0 : paise);

  useEffect(() => {
    if (!animate || paise === 0 || prefersReducedMotion()) {
      setDisplayPaise(paise);
      return undefined;
    }

    let frameId;
    const duration = 360;
    const start = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayPaise(Math.round(paise * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    }

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [paise, animate]);

  let resolvedTone = tone;
  if (tone === 'auto') {
    if (paise > 0) resolvedTone = 'owed';
    else if (paise < 0) resolvedTone = 'owe';
    else resolvedTone = 'neutral';
  }

  return (
    <span className={`km-money km-money--${resolvedTone} ${className}`}>
      {formatPaiseToINR(displayPaise, { signed, showZeroDecimals })}
    </span>
  );
}
