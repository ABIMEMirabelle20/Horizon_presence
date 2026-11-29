import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/auth'

/**
 * Garde de route : seul un utilisateur connecté ayant le bon rôle accède aux routes enfants.
 * <Route element={<RequireRole role="teacher" />}> ... </Route>
 */
export default function RequireRole({ role }) {
  const { isAuthenticated, user } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />
  if (user.role !== role) return <Navigate to="/" replace />
  return <Outlet />
}
