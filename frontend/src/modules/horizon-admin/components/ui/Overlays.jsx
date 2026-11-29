import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { TriangleAlert, X } from 'lucide-react';
import { Button } from './Button';

function useLock(open, onClose) {
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    document.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey); };
  }, [open, onClose]);
}

export function Modal({ open, onClose, title, subtitle, children, footer, size = 'md' }) {
  useLock(open, onClose);
  return createPortal(
    <div className="hp-admin"><AnimatePresence>
      {open && (
        <>
          <Motion.div key="ov" className="overlay" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
          <div key="root" className="modal-root">
            <Motion.div role="dialog" aria-modal="true" aria-label={title} className={`modal modal--${size}`}
              initial={{ opacity: 0, y: 28, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}>
              <div className="modal__header">
                <div><h2 className="modal__title">{title}</h2>{subtitle && <p className="modal__subtitle">{subtitle}</p>}</div>
                <button className="icon-btn" onClick={onClose} aria-label="Fermer"><X size={18} /></button>
              </div>
              <div className="modal__body">{children}</div>
              {footer && <div className="modal__footer">{footer}</div>}
            </Motion.div>
          </div>
        </>
      )}
    </AnimatePresence></div>, document.body,
  );
}

export function Drawer({ open, onClose, title, subtitle, children, footer }) {
  useLock(open, onClose);
  return createPortal(
    <div className="hp-admin"><AnimatePresence>
      {open && (
        <>
          <Motion.div key="ov" className="overlay" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <Motion.aside key="dr" role="dialog" aria-modal="true" aria-label={title} className="drawer"
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 320, damping: 36 }}>
            <div className="drawer__header">
              <div className="grow"><h2 className="modal__title">{title}</h2>{subtitle && <p className="modal__subtitle">{subtitle}</p>}</div>
              <button className="icon-btn" onClick={onClose} aria-label="Fermer"><X size={18} /></button>
            </div>
            <div className="drawer__body">{children}</div>
            {footer && <div className="drawer__footer">{footer}</div>}
          </Motion.aside>
        </>
      )}
    </AnimatePresence></div>, document.body,
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirmer', tone = 'danger', loading, icon = TriangleAlert, children }) {
  const Icon = icon;
  return (
    <Modal open={open} onClose={onClose} size="sm" title={title}
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button variant={tone === 'danger' ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>{confirmLabel}</Button></>}>
      <div className={`confirm__icon ${tone === 'danger' ? '' : 'confirm__icon--info'}`}><Icon size={26} /></div>
      <p className="text-muted">{message}</p>
      {children}
    </Modal>
  );
}
