import { Navigate, Route, Routes } from 'react-router-dom'
import { lazyLayout, lazyPage } from './safeImport.js'

const TeacherLayout = lazyLayout(() => import('../layouts/TeacherLayout.jsx'))
const TeacherDashboard = lazyPage(() => import('../pages/teacher/TeacherDashboard.jsx'), 'Espace enseignant')
const TeacherClasses = lazyPage(() => import('../pages/teacher/TeacherClasses.jsx'), 'Mes classes')
const TeacherAppel = lazyPage(() => import('../pages/teacher/TeacherAppel.jsx'), "Faire l'appel")
const TeacherSchedule = lazyPage(() => import('../pages/teacher/TeacherSchedule.jsx'), 'Emploi du temps')
const TeacherReports = lazyPage(() => import('../pages/teacher/TeacherReports.jsx'), 'Mes rapports')
const TeacherProfile = lazyPage(() => import('../pages/teacher/TeacherProfile.jsx'), 'Mon profil')

/** Routes de l'espace enseignant (montées sur /teacher/*). Chemins d'origine conservés. */
export default function TeacherRoutes() {
  return (
    <Routes>
      <Route element={<TeacherLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<TeacherDashboard />} />
        <Route path="classes" element={<TeacherClasses />} />
        <Route path="appel" element={<TeacherAppel />} />
        <Route path="emploi-du-temps" element={<TeacherSchedule />} />
        <Route path="rapports" element={<TeacherReports />} />
        <Route path="profil" element={<TeacherProfile />} />
        <Route path="*" element={<Navigate to="/teacher/dashboard" replace />} />
      </Route>
    </Routes>
  )
}
