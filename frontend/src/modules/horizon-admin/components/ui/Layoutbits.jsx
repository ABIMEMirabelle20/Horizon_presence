import { motion as Motion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { Input } from './Fields';

export function PageHeader({ title, subtitle, actions }) {
  return (
    <Motion.div className="page-header" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
      <div><h1 className="page-header__title">{title}</h1>{subtitle && <p className="page-header__subtitle">{subtitle}</p>}</div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </Motion.div>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Rechercher...', className = 'search' }) {
  return (
    <Input className={className} type="search" icon={Search} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}
      action={value ? <button type="button" className="icon-btn icon-btn--plain input-action" onClick={() => onChange('')} aria-label="Effacer la recherche"><X size={16} /></button> : null} />
  );
}

export function DetailList({ items }) {
  return (
    <dl className="detail-list">
      {items.filter(Boolean).map(([k, v, span]) => (
        <div key={k} className={span ? 'span-2' : ''}><dt>{k}</dt><dd>{v || '-'}</dd></div>
      ))}
    </dl>
  );
}
