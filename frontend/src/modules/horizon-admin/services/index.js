/**
 * Point d'entrée unique de la couche de services (API Laravel).
 * Les pages importent uniquement depuis ce fichier.
 */
export * as auth from './authService';
export * as students from './studentService';
export * as school from './schoolService';
export * as timetable from './timetableService';
export * as attendance from './attendanceService';
export * as requests from './requestService';
export * as notifications from './notificationService';
export * as reports from './reportService';
export * as settings from './settingsService';
export { ServiceError } from './http';
