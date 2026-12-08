import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { Bell, ChevronDown, LogOut, Menu, Search, Settings, User } from 'lucide-react';
import { Avatar } from '../ui';
import { useAuth } from '../../context/hooks';
import { useBadges } from '../../context/hooks';
import { useClickOutside } from '../../hooks/useClickOutside';
import { getLatestNotifications } from '../../services/notificationService';
import { formatRelative } from '../../utils/format';
import { adminPath, moduleConfig } from '../../config/moduleConfig';

const pop = { initial: { opacity: 0, y: -8, scale: 0.97 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: -6, scale: 0.98 }, transition: { duration: 0.16 } };

export function Topbar({ onMenu }) {
  const { user, logout } = useAuth();
  const { counts } = useBadges();
  const navigate = useNavigate();
  const location = useLocation();
  const [menu, setMenu] = useState(null); // 'notif' | 'user' | null
  const [query, setQuery] = useState('');
  const [latest, setLatest] = useState([]);
  const notifRef = useRef(null);
  const userRef = useRef(null);
  useClickOutside(notifRef, () => setMenu((m) => (m === 'notif' ? null : m)), menu === 'notif');
  useClickOutside(userRef, () => setMenu((m) => (m === 'user' ? null : m)), menu === 'user');
  useEffect(() => {
    if (menu !== 'notif') return undefined;
    let alive = true;
    getLatestNotifications(4).then((list) => { if (alive) setLatest(list); });
    return () => { alive = false; };
  }, [menu]);
  const go = (path) => { setMenu(null); navigate(path); };
  const fullName = `${user.firstName} ${user.lastName}`;

  const submitSearch = (e) => {
    e.preventDefault();
    if (query.trim()) navigate(`${adminPath('/students')}?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <header className="topbar">
      <button className="topbar__bell topbar__menu" onClick={onMenu} aria-label="Ouvrir le menu"><Menu size={20} /></button>
      <form className="topbar__search" onSubmit={submitSearch} role="search">
        <div className="input-wrap">
          <span className="input-icon"><Search size={18} /></span>
          <input className="input has-icon" placeholder="Rechercher un élève..." value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Rechercher un élève" />
        </div>
      </form>
      <div className="topbar__spacer" />

      <div className="menu-anchor" ref={notifRef}>
        <button className="topbar__bell" onClick={() => setMenu(menu === 'notif' ? null : 'notif')} aria-label={`Notifications, ${counts.unread} non lues`} aria-expanded={menu === 'notif'}>
          <Bell size={20} />
          {counts.unread > 0 && <span className="topbar__dot">{counts.unread}</span>}
        </button>
        <AnimatePresence>
          {menu === 'notif' && (
            <Motion.div className="popover notif-pop" {...pop}>
              <div className="notif-pop__head"><strong>Notifications</strong><span className="badge badge--info badge--nodot">{counts.unread} non lue(s)</span></div>
              {latest.map((n) => (
                <button key={n.id} className="notif-pop__item" onClick={() => go(adminPath('/notifications'))}>
                  <span style={{ width: 8, height: 8, borderRadius: 4, marginTop: 7, flex: 'none', background: n.read ? 'var(--border)' : 'var(--blue-horizon)' }} />
                  <span className="grow"><span className="fw-600 text-sm" style={{ display: 'block' }}>{n.title}</span><span className="text-xs text-muted">{formatRelative(n.createdAt)}</span></span>
                </button>
              ))}
              <div className="notif-pop__foot"><button className="btn btn--soft btn--sm" onClick={() => go(adminPath('/notifications'))}>Voir toutes les notifications</button></div>
            </Motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="menu-anchor" ref={userRef}>
        <button className="user-chip" onClick={() => setMenu(menu === 'user' ? null : 'user')} aria-expanded={menu === 'user'} aria-label="Menu du compte">
          <Avatar name={fullName} src={user.avatar} size="sm" />
          <span className="user-chip__text"><span className="user-chip__name" style={{ display: 'block' }}>{user.firstName}</span><span className="user-chip__role">{user.roleLabel}</span></span>
          <ChevronDown size={16} className="text-muted" />
        </button>
        <AnimatePresence>
          {menu === 'user' && (
            <Motion.div className="popover" {...pop}>
              <div style={{ padding: '8px 12px 10px' }}><div className="fw-700">{fullName}</div><div className="text-xs text-muted">{user.email}</div></div>
              <hr className="divider" style={{ margin: '4px 0' }} />
              <button className="popover__item" onClick={() => go(adminPath('/profile'))}><User size={17} />Mon profil</button>
              <button className="popover__item" onClick={() => go(adminPath('/settings'))}><Settings size={17} />Paramètres</button>
              <hr className="divider" style={{ margin: '4px 0' }} />
              <button className="popover__item popover__item--danger" onClick={async () => { await logout(); navigate(moduleConfig.login, { replace: true, state: { from: location } }); }}><LogOut size={17} />Déconnexion</button>
            </Motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
