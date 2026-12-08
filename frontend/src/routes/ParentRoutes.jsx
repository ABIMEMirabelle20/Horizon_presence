import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

const ParentLayout = lazy(() => import('../layouts/ParentLayout.jsx'))
const ParentDashboard = lazy(() => import('../pages/parent/ParentDashboard.jsx'))
const ParentEnfants = lazy(() => import('../pages/parent/ParentEnfants.jsx'))
const ParentChildDetail = lazy(() => import('../pages/parent/ParentChildDetail.jsx'))
const ParentNotifications = lazy(() => import('../pages/parent/ParentNotifications.jsx'))
const ParentProfile = lazy(() => import('../pages/parent/ParentProfile.jsx'))

export default function ParentRoutes() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route element={<ParentLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<ParentDashboard />} />
          <Route path="enfants" element={<ParentEnfants />} />
          <Route path="enfants/:eleveId" element={<ParentChildDetail />} />
          <Route path="notifications" element={<ParentNotifications />} />
          <Route path="profil" element={<ParentProfile />} />
          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
