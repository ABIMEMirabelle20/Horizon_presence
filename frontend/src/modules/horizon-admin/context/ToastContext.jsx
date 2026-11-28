import { useCallback, useMemo, useState } from 'react';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { CircleCheck, CircleX, Info, TriangleAlert, X } from 'lucide-react';
import { ToastContext } from './contexts';

const ICONS = { success: CircleCheck, error: CircleX, warning: TriangleAlert, info: Info };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const push = useCallback((tone, title, text) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t.slice(-3), { id, tone, title, text }]);
    setTimeout(() => dismiss(id), 4600);
  }, [dismiss]);
  const api = useMemo(() => ({
    success: (t, x) => push('success', t, x), error: (t, x) => push('error', t, x),
    warning: (t, x) => push('warning', t, x), info: (t, x) => push('info', t, x),
  }), [push]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-region" aria-live="polite">
        <AnimatePresence initial={false}>
          {toasts.map((t) => {
            const Icon = ICONS[t.tone];
            return (
              <Motion.div key={t.id} layout className={`toast toast--${t.tone}`} role="status"
                initial={{ opacity: 0, x: 40, scale: 0.96 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 40, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}>
                <span className="toast__icon"><Icon size={18} /></span>
                <div className="grow">
                  <div className="toast__title">{t.title}</div>
                  {t.text && <div className="toast__text">{t.text}</div>}
                </div>
                <button className="icon-btn icon-btn--plain" style={{ width: 28, height: 28 }} onClick={() => dismiss(t.id)} aria-label="Fermer la notification"><X size={14} /></button>
                <Motion.span className="toast__bar" initial={{ width: '100%' }} animate={{ width: 0 }} transition={{ duration: 4.6, ease: 'linear' }} />
              </Motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
