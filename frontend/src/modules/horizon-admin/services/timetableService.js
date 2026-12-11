/** Emploi du temps (API Laravel). Les conflits de classe, d'enseignant et de salle sont détectés par le serveur. */
import { http } from './http';

export const listSlots = ({ classId, teacherId } = {}) => http.get('/admin/slots', { params: { classId, teacherId } });
export const previewConflicts = (slot, ignoreId) => http.post('/admin/slots/conflicts', { ...slot, ignoreId });
export const saveSlot = (values, id) => (id ? http.put(`/admin/slots/${id}`, values) : http.post('/admin/slots', values));
export const deleteSlot = (id) => http.delete(`/admin/slots/${id}`);
