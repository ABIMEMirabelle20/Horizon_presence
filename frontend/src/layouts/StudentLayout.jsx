import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/auth'
import '../styles/spaces.css'

const NAV = [
  { to: '/student/dashboard', label: 'Tableau de bord', icon: '📊' },
  { to: '/student/pointer', label: 'Pointer ma présence', icon: '📷' },
  { to: '/student/presences', label: 'Mes présences', icon: '📋' },
  { to: '/student/emploi-du-temps', label: 'Emploi du temps', icon: '🗓' },
  { to: '/student/demandes', label: 'Mes demandes', icon: '📝' },
  { to: '/student/notifications', label: 'Notifications', icon: '🔔' },
  { to: '/student/profil', label: 'Mon profil', icon: '👤' },
]

export default function StudentLayout() {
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
            <div className="logo-subtitle">Espace élève</div>
          </div>
        </div>
        <nav>
          {NAV.map(({ to, label, icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => isActive ? 'active' : ''}>
              <span className="nav-icon">{icon}</span>{label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-user-name">{user?.name}</div>
            <div className="sidebar-user-role">{user?.roleLabel}</div>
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
