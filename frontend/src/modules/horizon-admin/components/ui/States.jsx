import { TriangleAlert } from 'lucide-react';
import { Button } from './Button';
import { EmptyArt } from './Illustrations';

export function EmptyState({ title, text, action, icon }) {
  return (
    <div className="empty">
      {icon || <EmptyArt />}
      <div className="empty__title">{title}</div>
      {text && <p className="empty__text">{text}</p>}
      {action && <div style={{ marginTop: 10 }}>{action}</div>}
    </div>
  );
}

export function ErrorState({ message = 'Impossible de charger les données.', onRetry }) {
  return (
    <div className="empty" role="alert">
      <div className="confirm__icon" style={{ marginBottom: 6 }}><TriangleAlert size={26} /></div>
      <div className="empty__title">Une erreur est survenue</div>
      <p className="empty__text">{message}</p>
      {onRetry && <Button variant="secondary" onClick={onRetry} style={{ marginTop: 10 }}>Réessayer</Button>}
    </div>
  );
}

export function Skeleton({ width = '100%', height = 16, style }) {
  return <div className="skeleton" style={{ width, height, ...style }} aria-hidden="true" />;
}

export function TableSkeleton({ rows = 6 }) {
  return (
    <div style={{ padding: 20 }} aria-busy="true" aria-label="Chargement">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="row" style={{ marginBottom: 18 }}>
          <Skeleton width={42} height={42} style={{ borderRadius: '50%' }} />
          <Skeleton width="32%" /><Skeleton width="14%" /><Skeleton width="10%" style={{ marginLeft: 'auto' }} />
        </div>
      ))}
    </div>
  );
}

export function CardsSkeleton({ count = 4, height = 120 }) {
  return <div className="grid grid-4" aria-busy="true">{Array.from({ length: count }).map((_, i) => <Skeleton key={i} height={height} style={{ borderRadius: 18 }} />)}</div>;
}
