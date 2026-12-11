/** Classes, matières, cours et enseignants (API Laravel). */
import { http } from './http';

const save = (path, values, id) => (id ? http.put(`${path}/${id}`, values) : http.post(path, values));

/* ---------- Classes ---------- */
export const listClasses = () => http.get('/admin/classes');
export const saveClass = (values, id) => save('/admin/classes', values, id);
export const deleteClass = (id) => http.delete(`/admin/classes/${id}`);
export const getClassMembers = (classId) => http.get(`/admin/classes/${classId}/members`);
export const assignStudents = (classId, addIds, removeIds) => http.post(`/admin/classes/${classId}/members`, { addIds, removeIds });

/* ---------- Matières ---------- */
export const listSubjects = () => http.get('/admin/subjects');
export const saveSubject = (values, id) => save('/admin/subjects', values, id);
export const deleteSubject = (id) => http.delete(`/admin/subjects/${id}`);

/* ---------- Cours ---------- */
export const listCourses = () => http.get('/admin/courses');
export const saveCourse = (values, id) => save('/admin/courses', values, id);
export const deleteCourse = (id) => http.delete(`/admin/courses/${id}`);

/* ---------- Enseignants ---------- */
export const listTeachers = () => http.get('/admin/teachers');
export const saveTeacher = (values, id) => save('/admin/teachers', values, id);
export const deleteTeacher = (id) => http.delete(`/admin/teachers/${id}`);
