/** Demandes d'absence et plaintes (API Laravel). La décision notifie l'élève et son parent. */
import { http } from './http';

export const listRequests = () => http.get('/admin/requests');
export const decideRequest = (id, { status, comment }) => http.post(`/admin/requests/${id}/decision`, { status, comment });
