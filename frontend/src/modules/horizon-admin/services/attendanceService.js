/** Supervision des présences (API Laravel). */
import { http } from './http';

export const listSessions = (f = {}) => http.get('/admin/sessions', { params: f });
export const getSession = (id) => http.get(`/admin/sessions/${id}`);
export const correctRecord = (sessionId, studentId, status, reason) => http.post(`/admin/sessions/${sessionId}/corrections`, { studentId, status, reason });
export const getFilterOptions = () => http.get('/admin/sessions/options');
