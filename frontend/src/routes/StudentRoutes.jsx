import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

const StudentLayout = lazy(() => import('../layouts/StudentLayout.jsx'))
const StudentDashboard = lazy(() => import('../pages/student/StudentDashboard.jsx'))
const StudentScan = lazy(() => import('../pages/student/StudentScan.jsx'))
const StudentPresences = lazy(() => import('../pages/student/StudentPresences.jsx'))
const StudentTimetable = lazy(() => import('../pages/student/StudentTimetable.jsx'))
const StudentDemandes = lazy(() => import('../pages/student/StudentDemandes.jsx'))
const StudentNotifications = lazy(() => import('../pages/student/StudentNotifications.jsx'))
const StudentProfile = lazy(() => import('../pages/student/StudentProfile.jsx'))

export default function StudentRoutes() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route element={<StudentLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<StudentDashboard />} />
          <Route path="pointer" element={<StudentScan />} />
          <Route path="presences" element={<StudentPresences />} />
          <Route path="emploi-du-temps" element={<StudentTimetable />} />
          <Route path="demandes" element={<StudentDemandes />} />
          <Route path="notifications" element={<StudentNotifications />} />
          <Route path="profil" element={<StudentProfile />} />
          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
