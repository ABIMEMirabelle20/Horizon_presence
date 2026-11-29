import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '../components/layout/AdminLayout';

const Dashboard = lazy(() => import('../pages/admin/Dashboard'));
const Students = lazy(() => import('../pages/admin/Students'));
const Classes = lazy(() => import('../pages/admin/Classes'));
const Timetable = lazy(() => import('../pages/admin/Timetable'));
const Attendance = lazy(() => import('../pages/admin/Attendance'));
const Requests = lazy(() => import('../pages/admin/Requests'));
const Notifications = lazy(() => import('../pages/admin/Notifications'));
const Reports = lazy(() => import('../pages/admin/Reports'));
const Profile = lazy(() => import('../pages/admin/Profile'));
const Settings = lazy(() => import('../pages/admin/Settings'));

/** Routes RELATIVES du module : elles s'ajoutent au préfixe où le module est monté (basePath). */
export default function AdminRoutes() {
  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="students" element={<Students />} />
        <Route path="classes" element={<Classes />} />
        <Route path="timetable" element={<Timetable />} />
        <Route path="attendance" element={<Attendance />} />
        <Route path="requests" element={<Requests />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="reports" element={<Reports />} />
        <Route path="profile" element={<Profile />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>
    </Routes>
  );
}
