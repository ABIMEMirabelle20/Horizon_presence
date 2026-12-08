import axios from 'axios'

const TOKEN_KEY = 'horizon-presence:token'

// « Se souvenir de moi » : localStorage (persistant) ou sessionStorage (fermeture de l'onglet).
export const lireToken = () => localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY)
export function ecrireToken(token, persistant = true) {
  localStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(TOKEN_KEY)
  ;(persistant ? localStorage : sessionStorage).setItem(TOKEN_KEY, token)
}
export function effacerToken() {
  localStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(TOKEN_KEY)
}

const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use((config) => {
  const token = lireToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      effacerToken()
      window.location.href = '/login'
    }
    return Promise.reject(err)
  },
)

export default api
