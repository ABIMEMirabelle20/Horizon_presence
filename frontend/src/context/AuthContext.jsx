import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './auth'
import api, { USER_KEY, clearSession, getToken, setSession, setUnauthorizedHandler } from '../services/api'

/**
 * Authentification commune aux quatre espaces, branchée sur l'API Laravel (jeton Sanctum).
 * Le reste de l'application n'utilise que useAuth().
 */
export const DEMO_PASSWORD = 'Horizon2026!' // mot de passe des comptes de démonstration créés par le seeder Laravel

function readStoredUser() {
  if (!getToken()) return null
  try {
    return JSON.parse(localStorage.getItem(USER_KEY))
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)

  const drop = useCallback(() => {
    clearSession()
    setUser(null)
  }, [])

  // Jeton refusé par l'API : retour à la page de connexion.
  useEffect(() => setUnauthorizedHandler(drop), [drop])

  // Au démarrage, rafraîchit le profil depuis le serveur (le jeton peut avoir été révoqué).
  useEffect(() => {
    if (!getToken()) return
    api.get('/me').then(({ user: u }) => { setSession(null, u); setUser(u) }).catch(() => {})
  }, [])

  const value = useMemo(() => {
    const save = (u) => {
      setSession(null, u)
      setUser(u)
      return u
    }
    return {
      user,
      token: getToken(),
      isAuthenticated: Boolean(user),
      login: async ({ email, password }) => {
        const { token, user: u } = await api.post('/login', { email: email.trim(), password })
        setSession(token, u)
        setUser(u)
        return u
      },
      logout: async () => {
        try { await api.post('/logout') } catch { /* jeton déjà invalide */ }
        drop()
      },
      updateUser: async (values) => save((await api.put('/me', values)).user),
      changePassword: async ({ current, next }) => api.put('/me/password', { current, next }),
    }
  }, [user, drop])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
