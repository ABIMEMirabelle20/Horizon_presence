import { Routes, Route } from 'react-router-dom';
import TeacherLayout from '../layouts/TeacherLayout';
import TeacherDashboard from '../pages/teacher/TeacherDashboard';
import TeacherClasses from '../pages/teacher/TeacherClasses';
import TeacherAppel from '../pages/teacher/TeacherAppel';
import TeacherSchedule from '../pages/teacher/TeacherSchedule';
import TeacherReports from '../pages/teacher/TeacherReports';
import TeacherProfile from '../pages/teacher/TeacherProfile';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/teacher" element={<TeacherLayout />}>
        <Route index element={<TeacherDashboard />} />
        <Route path="classes" element={<TeacherClasses />} />
        <Route path="appel" element={<TeacherAppel />} />
        <Route path="emploi-du-temps" element={<TeacherSchedule />} />
        <Route path="rapports" element={<TeacherReports />} />
        <Route path="profil" element={<TeacherProfile />} />
      </Route>
    </Routes>
  );
}
