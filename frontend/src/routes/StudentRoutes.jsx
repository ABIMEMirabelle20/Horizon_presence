import { Navigate, Route, Routes } from 'react-router-dom'
import { lazyLayout, lazyPage } from './safeImport.js'

const StudentLayout = lazyLayout(() => import('../layouts/StudentLayout.jsx'))
const StudentDashboard = lazyPage(() => import('../pages/student/StudentDashboard.jsx'), 'Espace élève')

/**
 * Routes de l'espace élève (montées sur /student/*).
 * Ce fichier appartient au binôme de l'espace : y ajouter ses pages (chemins relatifs).
 * Exemple : <Route path="presence" element={<Presence />} />  ->  /student/presence
 */
export default function StudentRoutes() {
  return (
    <Routes>
      <Route element={<StudentLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<StudentDashboard />} />
        {/* Ajouter ici les autres pages de l'espace */}
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>
    </Routes>
  )
}
