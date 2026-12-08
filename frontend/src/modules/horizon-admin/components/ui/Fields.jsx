import { forwardRef, useId, useState } from 'react';
import { motion as Motion } from 'framer-motion';
import { Eye, EyeOff, TriangleAlert } from 'lucide-react';

export function Field({ label, error, hint, required, children, htmlFor, className = '' }) {
  return (
    <div className={`field ${className}`}>
      {label && <label className="field__label" htmlFor={htmlFor}>{label}{required && <span className="req" aria-hidden="true">*</span>}</label>}
      {children}
      {error ? <div className="field__error" role="alert"><TriangleAlert size={13} />{error}</div> : hint ? <div className="field__hint">{hint}</div> : null}
    </div>
  );
}

export const Input = forwardRef(function Input({ label, error, hint, required, icon: Icon, action, className = '', type = 'text', ...rest }, ref) {
  const id = useId();
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  return (
    <Field label={label} error={error} hint={hint} required={required} htmlFor={id} className={className}>
      <div className="input-wrap">
        {Icon && <span className="input-icon"><Icon size={18} /></span>}
        <input id={id} ref={ref} type={isPassword && show ? 'text' : type} aria-invalid={Boolean(error)}
          className={`input ${Icon ? 'has-icon' : ''} ${isPassword || action ? 'has-action' : ''} ${error ? 'is-invalid' : ''}`} {...rest} />
        {isPassword && (
          <button type="button" className="icon-btn icon-btn--plain input-action" onClick={() => setShow((s) => !s)} aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
        {!isPassword && action}
      </div>
    </Field>
  );
});

export function Textarea({ label, error, hint, required, className = '', ...rest }) {
  const id = useId();
  return (
    <Field label={label} error={error} hint={hint} required={required} htmlFor={id} className={className}>
      <textarea id={id} aria-invalid={Boolean(error)} className={`textarea ${error ? 'is-invalid' : ''}`} {...rest} />
    </Field>
  );
}

export function Select({ label, error, hint, required, options = [], placeholder, className = '', ...rest }) {
  const id = useId();
  return (
    <Field label={label} error={error} hint={hint} required={required} htmlFor={id} className={className}>
      <select id={id} aria-invalid={Boolean(error)} className={`select ${error ? 'is-invalid' : ''}`} {...rest}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Field>
  );
}

export function Checkbox({ label, ...rest }) {
  return <label className="checkbox"><input type="checkbox" {...rest} /><span>{label}</span></label>;
}

export function Switch({ checked, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className="switch" onClick={() => onChange(!checked)}>
      <Motion.span className="switch__thumb" animate={{ x: checked ? 20 : 0 }} transition={{ type: 'spring', stiffness: 500, damping: 32 }} />
    </button>
  );
}
