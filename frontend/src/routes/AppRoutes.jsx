import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { HOME_BY_ROLE, useAuth } from '../context/auth'
import RequireRole from './RequireRole'

// Chaque espace est chargé à la demande : un élève ne télécharge pas le code de l'administration, et inversement.
const Login = lazy(() => import('../pages/auth/Login.jsx'))
const AdminSpace = lazy(() => import('../pages/admin/AdminSpace.jsx'))
const TeacherRoutes = lazy(() => import('./TeacherRoutes.jsx'))
const StudentRoutes = lazy(() => import('./StudentRoutes.jsx'))
const ParentRoutes = lazy(() => import('./ParentRoutes.jsx'))

/**
 * Table des routes de toute l'application (un seul <BrowserRouter>, dans App.jsx).
 *
 *   /login          connexion commune aux quatre espaces
 *   /admin/*        espace Administration   (pages/admin/AdminSpace.jsx -> modules/horizon-admin)
 *   /teacher/*      espace Enseignants      (routes/TeacherRoutes.jsx)
 *   /student/*      espace Élèves           (routes/StudentRoutes.jsx)
 *   /parent/*       espace Parents          (routes/ParentRoutes.jsx)
 *
 * Fichier partagé : une ligne par espace. Chaque binôme ajoute SES pages dans le fichier de routes de son espace.
 */
export default function AppRoutes() {
  const { isAuthenticated, user } = useAuth()
  const home = isAuthenticated ? HOME_BY_ROLE[user.role] : '/login'

  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/" element={<Navigate to={home} replace />} />
        <Route path="/login" element={isAuthenticated ? <Navigate to={home} replace /> : <Login />} />

        <Route element={<RequireRole role="admin" />}>
          <Route path="/admin/*" element={<AdminSpace />} />
        </Route>
        <Route element={<RequireRole role="teacher" />}>
          <Route path="/teacher/*" element={<TeacherRoutes />} />
        </Route>
        <Route element={<RequireRole role="student" />}>
          <Route path="/student/*" element={<StudentRoutes />} />
        </Route>
        <Route element={<RequireRole role="parent" />}>
          <Route path="/parent/*" element={<ParentRoutes />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
