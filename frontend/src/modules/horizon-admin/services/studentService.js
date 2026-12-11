/** Élèves (API Laravel). */
import { http } from './http';

export const listStudents = () => http.get('/admin/students');
export const getStudent = (id) => http.get(`/admin/students/${id}`);
export const createStudent = (values) => http.post('/admin/students', values);
export const updateStudent = (id, values) => http.put(`/admin/students/${id}`, values);
export const setStudentStatus = (id, status) => http.patch(`/admin/students/${id}/status`, { status });
export const deleteStudent = (id) => http.delete(`/admin/students/${id}`);
