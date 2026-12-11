const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const inrExactFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats integer paise to Indian Rupee display string (e.g. 125000 -> "₹1,250").
 * Always formats from integer paise; never stores or mutates floats.
 */
export function formatPaiseToINR(paise, { showZeroDecimals = false, signed = false } = {}) {
  const safePaise = Number.isFinite(paise) ? Math.round(paise) : 0;
  const absRupees = Math.abs(safePaise) / 100;
  const hasPaise = Math.abs(safePaise) % 100 !== 0;

  const formatted =
    showZeroDecimals || hasPaise
      ? inrExactFormatter.format(absRupees)
      : inrFormatter.format(absRupees);

  if (signed) {
    if (safePaise > 0) return `+${formatted}`;
    if (safePaise < 0) return `-${formatted}`;
  } else if (safePaise < 0) {
    return `-${formatted}`;
  }

  return formatted;
}

/**
 * Converts a user-entered rupee string/number (e.g. "125.50") to integer paise (12550).
 */
export function rupeesToPaise(rupeesInput) {
  const num = typeof rupeesInput === 'string' ? Number(rupeesInput.trim()) : Number(rupeesInput);
  if (!Number.isFinite(num) || num < 0) {
    return NaN;
  }
  return Math.round(num * 100);
}
