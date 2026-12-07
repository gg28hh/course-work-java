import { Link } from 'react-router-dom';

export default function Button({
  to,
  variant = 'primary',
  className = '',
  children,
  type = 'button',
  disabled = false,
  ...props
}) {
  const classes = ['button', `button--${variant}`, className]
    .filter(Boolean)
    .join(' ');

  if (to) {
    return (
      <Link
        className={classes}
        to={to}
        aria-disabled={disabled || undefined}
        onClick={disabled ? (event) => event.preventDefault() : undefined}
        {...props}
      >
        {children}
      </Link>
    );
  }

  return (
    <button
      className={classes}
      type={type}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}
