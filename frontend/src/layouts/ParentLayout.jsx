import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/auth'
import '../styles/spaces.css'

const NAV = [
  { to: '/parent/dashboard', label: 'Tableau de bord', icon: '📊' },
  { to: '/parent/enfants', label: 'Mes enfants', icon: '👨‍👧‍👦' },
  { to: '/parent/notifications', label: 'Notifications', icon: '🔔' },
  { to: '/parent/profil', label: 'Mon profil', icon: '👤' },
]

export default function ParentLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="hp-space-layout">
      <aside className="hp-space-sidebar">
        <div className="logo">
          <span className="logo-icon">🎓</span>
          <div>
            <div className="logo-title">Horizon Présence</div>
            <div className="logo-subtitle">Espace Parent</div>
          </div>
        </div>
        <nav>
          {NAV.map(({ to, label, icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => isActive ? 'active' : ''} end={to === '/parent/dashboard'}>
              <span className="nav-icon">{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-user">
            {user?.avatar ? <img src={user.avatar} alt="" className="sidebar-user-avatar" /> : <span className="sidebar-user-initials">{(user?.firstName?.[0] || '') + (user?.lastName?.[0] || '')}</span>}
            <div>
              <div className="sidebar-user-name">{user?.name}</div>
              <div className="sidebar-user-role">{user?.roleLabel}</div>
            </div>
          </div>
          <button type="button" className="sidebar-logout" onClick={handleLogout}>Se déconnecter</button>
        </div>
      </aside>
      <main className="hp-space-content">
        <Outlet />
      </main>
    </div>
  )
}
