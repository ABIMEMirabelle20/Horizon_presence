/** Paramètres de la plateforme (API Laravel). */
import { http } from './http';

const SECTION_PATHS = { attendance: 'attendance', notifications: 'notifications', security: 'security' };

export const getSettings = () => http.get('/admin/settings');
export const saveSchool = (values) => http.put('/admin/settings/school', values);
export const saveAcademicYear = (values) => http.put('/admin/settings/academic-year', values);
export const saveSection = (section, values) => http.put(`/admin/settings/sections/${SECTION_PATHS[section] || section}`, values);
export const listStaff = () => http.get('/admin/staff');
export const toggleStaff = (id) => http.post(`/admin/staff/${id}/toggle`);
/** Recrée le jeu de démonstration côté serveur ; la session est fermée, il faut se reconnecter. */
export const resetDemoData = () => http.post('/admin/reset-demo');
