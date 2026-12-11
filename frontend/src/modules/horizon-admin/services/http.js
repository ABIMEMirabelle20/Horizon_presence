/**
 * Accès à l'API Laravel pour le module d'administration.
 * Réutilise le client commun de l'application (jeton d'authentification, gestion des erreurs).
 * Les erreurs de validation arrivent sous la forme ServiceError(message, fieldErrors) : les formulaires affichent les erreurs par champ.
 */
import api, { ApiError } from '../../../services/api';

export const http = api;
export { ApiError as ServiceError };
