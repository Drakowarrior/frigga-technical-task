import './ui.css';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  type = 'button',
  className = '',
  disabled,
  ...props
}) {
  const classes = [
    'km-btn',
    `km-btn--${variant}`,
    `km-btn--${size}`,
    fullWidth ? 'km-btn--full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type={type} className={classes} disabled={disabled || loading} {...props}>
      {loading ? 'Working...' : children}
    </button>
  );
}
