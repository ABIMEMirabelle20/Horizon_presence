import axios from 'axios'

/**
 * Client HTTP commun de l'application (API Laravel, préfixe /api).
 * En développement, Vite redirige /api vers http://127.0.0.1:8000 (voir vite.config.js).
 * En production, définir VITE_API_URL si l'API n'est pas servie sur le même domaine.
 */
export const TOKEN_KEY = 'horizon-presence:token'
export const USER_KEY = 'horizon-presence:user'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setSession = (token, user) => {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
}
export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

/** Erreur renvoyée par l'API : message lisible + erreurs par champ (formulaires). */
export class ApiError extends Error {
  constructor(message, fieldErrors = {}, status = 0) {
    super(message)
    this.name = 'ApiError'
    this.fieldErrors = fieldErrors
    this.status = status
  }
}

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ''}/api`,
  headers: { Accept: 'application/json' },
  timeout: 20000,
})

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Appelé quand la session n'est plus valide (jeton expiré ou révoqué) : l'AuthProvider se déconnecte.
let onUnauthorized = () => {}
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn }

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const res = error.response
    if (!res) return Promise.reject(new ApiError('Le serveur ne répond pas. Vérifiez que l’API est démarrée.', {}, 0))
    const data = res.data || {}
    if (res.status === 401 && !error.config.url.endsWith('/login')) onUnauthorized()
    // Laravel renvoie { message, errors: { champ: "msg" | ["msg"] } } ; on garde un message par champ.
    const fieldErrors = {}
    Object.entries(data.errors || {}).forEach(([k, v]) => { fieldErrors[k] = Array.isArray(v) && k !== 'conflicts' ? v[0] : v })
    const message = res.status >= 500 ? 'Erreur du serveur. Réessayez dans un instant.' : (data.message || 'La requête a échoué.')
    return Promise.reject(new ApiError(message, fieldErrors, res.status))
  },
)

export default api
