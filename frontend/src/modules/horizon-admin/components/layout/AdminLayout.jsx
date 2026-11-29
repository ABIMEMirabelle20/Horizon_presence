import { Suspense, useEffect, useState } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { Skeleton } from '../ui';
import { BadgeProvider } from '../../context/BadgeContext';

function PageFallback() {
  return (
    <div className="page" aria-busy="true">
      <Skeleton width={260} height={34} style={{ marginBottom: 26 }} />
      <div className="grid grid-4"><Skeleton height={104} /><Skeleton height={104} /><Skeleton height={104} /><Skeleton height={104} /></div>
    </div>
  );
}

export function AdminLayout() {
  const [openedAt, setOpenedAt] = useState(null); // chemin où le menu mobile a été ouvert
  const location = useLocation();
  const outlet = useOutlet();
  const open = openedAt === location.pathname; // un changement de page referme le menu
  useEffect(() => { window.scrollTo({ top: 0 }); }, [location.pathname]);

  return (
    <BadgeProvider>
      <div className="app-shell">
        <Sidebar open={open} onNavigate={() => setOpenedAt(null)} />
        {open && <div className="sidebar-backdrop" onClick={() => setOpenedAt(null)} aria-hidden="true" />}
        <div className="main">
          <Topbar onMenu={() => setOpenedAt(location.pathname)} />
          <Motion.main key={location.pathname} id="contenu" className="page" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
            <Suspense fallback={<PageFallback />}>{outlet}</Suspense>
          </Motion.main>
        </div>
      </div>
    </BadgeProvider>
  );
}
