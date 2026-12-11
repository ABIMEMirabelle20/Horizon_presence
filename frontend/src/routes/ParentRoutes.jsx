import { Navigate, Route, Routes } from 'react-router-dom'
import { lazyLayout, lazyPage } from './safeImport.js'

const ParentLayout = lazyLayout(() => import('../layouts/ParentLayout.jsx'))
const ParentDashboard = lazyPage(() => import('../pages/parent/ParentDashboard.jsx'), 'Espace parent')
const MesEnfants = lazyPage(() => import('../pages/parent/MesEnfants.jsx'), 'Mes enfants')
const Assiduite = lazyPage(() => import('../pages/parent/Assiduite.jsx'), 'Assiduité')
const JustifyAbsence = lazyPage(() => import('../pages/parent/JustifyAbsence.jsx'), 'Justifier une absence')
const MesNotifications = lazyPage(() => import('../pages/parent/MesNotifications.jsx'), 'Notifications')
const MonProfil = lazyPage(() => import('../pages/parent/MonProfil.jsx'), 'Mon profil')

/** Routes de l'espace parent (montées sur /parent/*). Chemins d'origine conservés, y compris les redirections historiques. */
export default function ParentRoutes() {
  return (
    <Routes>
      <Route element={<ParentLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<ParentDashboard />} />
        <Route path="enfants" element={<MesEnfants />} />
        <Route path="assiduite" element={<Assiduite />} />
        <Route path="presences" element={<Navigate to="/parent/assiduite" replace />} />
        <Route path="emploi-du-temps" element={<Navigate to="/parent/assiduite" replace />} />
        <Route path="justifier-absence" element={<JustifyAbsence />} />
        <Route path="notifications" element={<MesNotifications />} />
        <Route path="profil" element={<MonProfil />} />
        <Route path="*" element={<Navigate to="/parent/dashboard" replace />} />
      </Route>
    </Routes>
  )
}
