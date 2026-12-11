import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate, useOutlet } from 'react-router-dom'
import { AnimatePresence, motion as Motion } from 'framer-motion'
import { Bell, ChevronDown, LogOut, Menu, Moon, Sun, User } from 'lucide-react'
import { useAuth } from '../../context/auth'
import { useClickOutside } from '../../modules/horizon-admin/hooks/useClickOutside'
import { Avatar, ErrorState, LogoMark, Skeleton, useTheme } from './ui'
import PortalRoot from './PortalRoot'

const pop = { initial: { opacity: 0, y: -8, scale: 0.97 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: -6, scale: 0.98 }, transition: { duration: 0.16 } }

function Fallback() {
  return (
    <div aria-busy="true">
      <Skeleton width={260} height={34} style={{ marginBottom: 26 }} />
      <div className="grid grid-4"><Skeleton height={104} /><Skeleton height={104} /><Skeleton height={104} /><Skeleton height={104} /></div>
    </div>
  )
}

function Sidebar({ config, open, onNavigate, onLogout }) {
  return (
    <aside className={`sidebar ${open ? 'is-open' : ''}`} aria-label="Navigation principale">
      <div className="brand">
        <span className="brand__mark"><LogoMark size={30} /></span>
        <div className="brand__name">Horizon<br />Présence<span>{config.role}</span></div>
      </div>
      <nav className="nav">
        {config.nav.map((group) => (
          <div key={group.group} style={{ display: 'contents' }}>
            <div className="nav__label">{group.group}</div>
            {group.items.map((item) => <NavItem key={item.to} item={item} badge={config.counts[item.badge]} onNavigate={onNavigate} />)}
          </div>
        ))}
      </nav>
      <div className="sidebar__footer">
        <button className="nav__item" onClick={onLogout}><LogOut size={20} /><span>Déconnexion</span></button>
      </div>
    </aside>
  )
}

function NavItem({ item, badge, onNavigate }) {
  return (
    <NavLink to={item.to} end={item.end} onClick={onNavigate} className={({ isActive }) => `nav__item ${isActive ? 'is-active' : ''}`}>
      {({ isActive }) => (
        <>
          {isActive && <Motion.span layoutId="nav-pill" className="nav__pill" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
          <item.icon size={20} />
          <span>{item.label}</span>
          {badge > 0 && <span className="nav__badge">{badge}</span>}
        </>
      )}
    </NavLink>
  )
}

function Topbar({ config, title, onMenu, onLogout }) {
  const { user } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const [menu, setMenu] = useState(false)
  const ref = useRef(null)
  useClickOutside(ref, () => setMenu(false), menu)
  const fullName = `${user.firstName} ${user.lastName}`
  const bell = config.bell
  return (
    <header className="topbar">
      <button className="topbar__bell topbar__menu pt-menu" onClick={onMenu} aria-label="Ouvrir le menu"><Menu size={20} /></button>
      <h2 className="pt-topbar__title">{title}</h2>
      <div className="topbar__spacer" />
      <button className="topbar__bell" onClick={toggle} aria-label={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'} title={theme === 'dark' ? 'Mode clair' : 'Mode sombre'}>
        {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
      </button>
      {bell && (
        <button className="topbar__bell" onClick={() => navigate(bell.to)} aria-label={`${bell.label} : ${bell.count}`} title={bell.label}>
          <Bell size={20} />
          {bell.count > 0 && <span className="topbar__dot">{bell.count}</span>}
        </button>
      )}
      <div className="menu-anchor" ref={ref}>
        <button className="user-chip" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-label="Menu du compte">
          <Avatar name={fullName} src={user.avatar} size="sm" />
          <span className="user-chip__text"><span className="user-chip__name" style={{ display: 'block' }}>{user.firstName}</span><span className="user-chip__role">{user.roleLabel}</span></span>
          <ChevronDown size={16} className="text-muted" />
        </button>
        <AnimatePresence>
          {menu && (
            <Motion.div className="popover" {...pop}>
              <div style={{ padding: '8px 12px 10px' }}><div className="fw-700">{fullName}</div><div className="text-xs text-muted">{user.email}</div></div>
              <hr className="divider" style={{ margin: '4px 0' }} />
              <button className="popover__item" onClick={() => { setMenu(false); navigate(config.profilePath) }}><User size={17} />Mon profil</button>
              <hr className="divider" style={{ margin: '4px 0' }} />
              <button className="popover__item popover__item--danger" onClick={onLogout}><LogOut size={17} />Déconnexion</button>
            </Motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  )
}

/** Chargement des données de l'espace (API) avant l'affichage des pages. */
function useSpaceData(load) {
  const [state, setState] = useState(load ? 'loading' : 'ready')
  const [error, setError] = useState('')
  const fetchData = useCallback(() => load?.().then(() => setState('ready')).catch((e) => { setError(e.message); setState('error') }), [load])
  useEffect(() => { fetchData() }, [fetchData])
  const retry = () => { setState('loading'); fetchData() }
  return { state, error, retry }
}

function Shell({ config }) {
  const data = useSpaceData(config.load)
  const [openedAt, setOpenedAt] = useState(null)
  const location = useLocation()
  const navigate = useNavigate()
  const outlet = useOutlet()
  const { logout } = useAuth()
  const open = openedAt === location.pathname
  useEffect(() => { window.scrollTo({ top: 0 }) }, [location.pathname])

  const all = config.nav.flatMap((g) => g.items)
  const current = all.filter((i) => location.pathname === i.to || location.pathname.startsWith(`${i.to}/`)).sort((a, b) => b.to.length - a.to.length)[0]
  const title = current?.label || (location.pathname.startsWith(config.profilePath) ? 'Mon profil' : '')
  const onLogout = async () => { await logout(); navigate('/login', { replace: true }) }

  return (
    <div className="app-shell">
      <Sidebar config={config} open={open} onNavigate={() => setOpenedAt(null)} onLogout={onLogout} />
      {open && <div className="sidebar-backdrop" onClick={() => setOpenedAt(null)} aria-hidden="true" />}
      <div className="main">
        <Topbar config={config} title={title} onMenu={() => setOpenedAt(location.pathname)} onLogout={onLogout} />
        <Motion.main key={location.pathname} id="contenu" className="page pt-page" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
          {data.state === 'error' ? <ErrorState message={data.error || 'Impossible de charger vos données.'} onRetry={data.retry} />
            : data.state === 'loading' ? <Fallback />
              : <Suspense fallback={<Fallback />}>{outlet}</Suspense>}
        </Motion.main>
      </div>
    </div>
  )
}

/**
 * Mise en page commune des espaces Enseignants, Élèves et Parents (même structure que l'Administration :
 * barre latérale, barre supérieure, thème clair/sombre). Un seul menu : la barre latérale (bouton en haut sur mobile).
 * `config` : { role, nav, profilePath, bell?: { label, to, count }, counts, load?: () => Promise (données de l'espace) }
 */
export default function PortalLayout({ config }) {
  return <PortalRoot><Shell config={config} /></PortalRoot>
}
