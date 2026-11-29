import { forwardRef } from 'react';
import { motion as Motion } from 'framer-motion';

export const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', icon: Icon, loading = false, block = false, children, className = '', type = 'button', disabled, ...rest }, ref,
) {
  return (
    <Motion.button
      ref={ref} type={type} disabled={disabled || loading} whileTap={{ scale: 0.97 }}
      className={`btn btn--${variant} ${size === 'sm' ? 'btn--sm' : ''} ${block ? 'btn--block' : ''} ${className}`} {...rest}
    >
      {loading ? <span className="btn__spinner" aria-hidden="true" /> : Icon ? <Icon size={size === 'sm' ? 16 : 18} aria-hidden="true" /> : null}
      {children}
    </Motion.button>
  );
});

export function IconButton({ icon, label, tone, className = '', ...rest }) {
  const Icon = icon;
  return (
    <Motion.button type="button" whileTap={{ scale: 0.92 }} aria-label={label} title={label}
      className={`icon-btn ${tone === 'danger' ? 'icon-btn--danger' : ''} ${tone === 'plain' ? 'icon-btn--plain' : ''} ${className}`} {...rest}>
      <Icon size={17} aria-hidden="true" />
    </Motion.button>
  );
}
