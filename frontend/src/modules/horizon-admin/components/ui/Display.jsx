import { useEffect, useRef, useState } from 'react';
import { animate, motion as Motion } from 'framer-motion';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { initials } from '../../utils/format';

export function Badge({ tone = 'neutral', children, dot = true }) {
  return <span className={`badge badge--${tone} ${dot ? '' : 'badge--nodot'}`}>{children}</span>;
}

const AVATAR_COLORS = ['#A9CFE8', '#CFE4F3', '#BFD9EE', '#D5E8F5', '#B4D3EA', '#C7DFF0'];
export function Avatar({ name = '', src, size = 'md' }) {
  const color = AVATAR_COLORS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_COLORS.length];
  return (
    <span className={`avatar avatar--${size}`} style={src ? undefined : { background: color }} aria-hidden="true">
      {src ? <img src={src} alt="" /> : initials(name)}
    </span>
  );
}

export function Card({ title, subtitle, actions, children, flush, hover, className = '', ...rest }) {
  return (
    <section className={`card ${flush ? 'card--flush' : ''} ${hover ? 'card--hover' : ''} ${className}`} {...rest}>
      {(title || actions) && (
        <div className="card__header" style={flush ? { padding: '20px 22px 0', marginBottom: 12 } : undefined}>
          <div><h3 className="card__title">{title}</h3>{subtitle && <p className="card__subtitle">{subtitle}</p>}</div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function CountUp({ value, decimals = 0, suffix = '', duration = 1.1 }) {
  const [display, setDisplay] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const controls = animate(prev.current, value, { duration, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setDisplay(v) });
    prev.current = value;
    return () => controls.stop();
  }, [value, duration]);
  const text = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(display);
  return <>{text}{suffix}</>;
}

export function StatCard({ icon, label, value, decimals = 0, suffix = '', tone, trend, delay = 0 }) {
  const Icon = icon;
  return (
    <Motion.div className="card card--hover stat-card" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}>
      <span className={`stat-card__icon ${tone ? `stat-card__icon--${tone}` : ''}`}><Icon size={24} /></span>
      <div className="stat-card__body">
        <div className="stat-card__value"><CountUp value={value} decimals={decimals} suffix={suffix} /></div>
        <div className="stat-card__label">{label}</div>
        {trend !== undefined && trend !== null && (
          <div className={`stat-card__trend ${trend >= 0 ? 'trend--up' : 'trend--down'}`}>
            {trend >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            {trend >= 0 ? '+' : ''}{String(trend).replace('.', ',')} pt sur 7 jours
          </div>
        )}
      </div>
    </Motion.div>
  );
}

export function ProgressBar({ value }) {
  return (
    <div className="progress" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <Motion.div className="progress__bar" initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
    </div>
  );
}
