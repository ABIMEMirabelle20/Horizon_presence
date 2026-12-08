import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

const TeacherLayout = lazy(() => import('../layouts/TeacherLayout.jsx'))
const TeacherDashboard = lazy(() => import('../pages/teacher/TeacherDashboard.jsx'))
const TeacherClasses = lazy(() => import('../pages/teacher/TeacherClasses.jsx'))
const TeacherSeances = lazy(() => import('../pages/teacher/TeacherSeances.jsx'))
const TeacherTimetable = lazy(() => import('../pages/teacher/TeacherTimetable.jsx'))
const TeacherNotifications = lazy(() => import('../pages/teacher/TeacherNotifications.jsx'))
const TeacherProfile = lazy(() => import('../pages/teacher/TeacherProfile.jsx'))

export default function TeacherRoutes() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route element={<TeacherLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<TeacherDashboard />} />
          <Route path="classes" element={<TeacherClasses />} />
          <Route path="seances" element={<TeacherSeances />} />
          <Route path="emploi-du-temps" element={<TeacherTimetable />} />
          <Route path="notifications" element={<TeacherNotifications />} />
          <Route path="profil" element={<TeacherProfile />} />
          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
