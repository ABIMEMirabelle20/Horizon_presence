import { useId } from 'react';
import { motion as Motion } from 'framer-motion';

export function Tabs({ tabs, value, onChange }) {
  const id = useId();
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.value} role="tab" aria-selected={value === t.value} className={`tab ${value === t.value ? 'is-active' : ''}`} onClick={() => onChange(t.value)}>
          {t.icon && <t.icon size={16} />}
          {t.label}
          {t.count !== undefined && <span className="tab__count">{t.count}</span>}
          {value === t.value && <Motion.span layoutId={`tabline-${id}`} className="tab__line" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
        </button>
      ))}
    </div>
  );
}

export function Segmented({ options, value, onChange }) {
  const id = useId();
  return (
    <div className="segmented" role="group">
      {options.map((o) => (
        <button key={o.value} type="button" className={value === o.value ? 'is-active' : ''} aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {value === o.value && <Motion.span layoutId={`seg-${id}`} className="segmented__pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function FilterChips({ options, value, onChange }) {
  return (
    <div className="row row--wrap" style={{ gap: 8 }}>
      {options.map((o) => (
        <button key={o.value} type="button" className={`chip ${value === o.value ? 'is-active' : ''}`} onClick={() => onChange(o.value)} aria-pressed={value === o.value}>
          {o.label}{o.count !== undefined && <span className="chip__count">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}
