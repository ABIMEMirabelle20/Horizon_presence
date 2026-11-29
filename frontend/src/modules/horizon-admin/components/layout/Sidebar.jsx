import { NavLink, useNavigate } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';
import { Info, LogOut } from 'lucide-react';
import { getAdminNavigation } from '../../config/navigation';
import { moduleConfig } from '../../config/moduleConfig';
import { LogoMark } from '../ui';
import { useBadges } from '../../context/hooks';
import { useAuth } from '../../context/hooks';

export function Sidebar({ open, onNavigate }) {
  const { counts } = useBadges();
  const { logout } = useAuth();
  const navigate = useNavigate();
  return (
    <aside className={`sidebar ${open ? 'is-open' : ''}`} aria-label="Navigation principale">
      <div className="brand">
        <span className="brand__mark"><LogoMark size={30} /></span>
        <div className="brand__name">Horizon<br />Présence<span>Administration</span></div>
      </div>
      <nav className="nav">
        {getAdminNavigation().map((group) => (
          <div key={group.group} style={{ display: 'contents' }}>
            <div className="nav__label">{group.group}</div>
            {group.items.map((item) => (
              <NavLink key={item.to} to={item.to} onClick={onNavigate} className={({ isActive }) => `nav__item ${isActive ? 'is-active' : ''}`}>
                {({ isActive }) => (
                  <>
                    {isActive && <Motion.span layoutId="nav-pill" className="nav__pill" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
                    <item.icon size={20} />
                    <span>{item.label}</span>
                    {item.badge && counts[item.badge] > 0 && <span className="nav__badge">{counts[item.badge]}</span>}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="sidebar__footer">
        {moduleConfig.demoBanner && (
          <div className="demo-pill">
            <Info size={16} style={{ flex: 'none', marginTop: 2 }} />
            <div><strong>Mode démonstration</strong>Les données sont simulées et enregistrées uniquement dans ce navigateur.</div>
          </div>
        )}
        <button className="nav__item" onClick={async () => { await logout(); navigate(moduleConfig.login, { replace: true }); }}>
          <LogOut size={20} /><span>Déconnexion</span>
        </button>
      </div>
    </aside>
  );
}
