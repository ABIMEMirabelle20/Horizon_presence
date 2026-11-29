import { Navigate, Route, Routes } from 'react-router-dom'
import { lazyLayout, lazyPage } from './safeImport.js'

const TeacherLayout = lazyLayout(() => import('../layouts/TeacherLayout.jsx'))
const TeacherDashboard = lazyPage(() => import('../pages/teacher/TeacherDashboard.jsx'), 'Espace enseignant')

/**
 * Routes de l'espace enseignant (montées sur /teacher/*).
 * Ce fichier appartient au binôme de l'espace : y ajouter ses pages (chemins relatifs).
 * Exemple : <Route path="presence" element={<Presence />} />  ->  /teacher/presence
 */
export default function TeacherRoutes() {
  return (
    <Routes>
      <Route element={<TeacherLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<TeacherDashboard />} />
        {/* Ajouter ici les autres pages de l'espace */}
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>
    </Routes>
  )
}
