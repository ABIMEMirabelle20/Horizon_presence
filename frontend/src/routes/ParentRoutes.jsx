import { Navigate, Route, Routes } from 'react-router-dom'
import { lazyLayout, lazyPage } from './safeImport.js'

const ParentLayout = lazyLayout(() => import('../layouts/ParentLayout.jsx'))
const ParentDashboard = lazyPage(() => import('../pages/parent/ParentDashboard.jsx'), 'Espace parent')

/**
 * Routes de l'espace parent (montées sur /parent/*).
 * Ce fichier appartient au binôme de l'espace : y ajouter ses pages (chemins relatifs).
 * Exemple : <Route path="presence" element={<Presence />} />  ->  /parent/presence
 */
export default function ParentRoutes() {
  return (
    <Routes>
      <Route element={<ParentLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<ParentDashboard />} />
        {/* Ajouter ici les autres pages de l'espace */}
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>
    </Routes>
  )
}
