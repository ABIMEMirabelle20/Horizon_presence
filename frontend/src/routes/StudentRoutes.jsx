import { Navigate, Route, Routes } from 'react-router-dom'
import { lazyLayout, lazyPage } from './safeImport.js'

const StudentLayout = lazyLayout(() => import('../layouts/StudentLayout.jsx'))
const StudentDashboard = lazyPage(() => import('../pages/student/StudentDashboard.jsx'), 'Espace élève')
const StudentScanner = lazyPage(() => import('../pages/student/StudentScanner.jsx'), 'Scanner')
const StudentSchedule = lazyPage(() => import('../pages/student/StudentSchedule.jsx'), 'Emploi du temps')
const StudentAttendance = lazyPage(() => import('../pages/student/StudentAttendance.jsx'), 'Mes présences')
const StudentAbsences = lazyPage(() => import('../pages/student/StudentAbsences.jsx'), 'Absences et retards')
const StudentRequests = lazyPage(() => import('../pages/student/StudentRequests.jsx'), 'Mes demandes')
const StudentNotifications = lazyPage(() => import('../pages/student/StudentNotifications.jsx'), 'Notifications')
const StudentProfile = lazyPage(() => import('../pages/student/StudentProfile.jsx'), 'Mon profil')

/** Routes de l'espace élève (montées sur /student/*). Chemins d'origine conservés. */
export default function StudentRoutes() {
  return (
    <Routes>
      <Route element={<StudentLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<StudentDashboard />} />
        <Route path="scanner" element={<StudentScanner />} />
        <Route path="emploi-du-temps" element={<StudentSchedule />} />
        <Route path="presences" element={<StudentAttendance />} />
        <Route path="absences" element={<StudentAbsences />} />
        <Route path="demandes" element={<StudentRequests />} />
        <Route path="notifications" element={<StudentNotifications />} />
        <Route path="profil" element={<StudentProfile />} />
        <Route path="*" element={<Navigate to="/student/dashboard" replace />} />
      </Route>
    </Routes>
  )
}
