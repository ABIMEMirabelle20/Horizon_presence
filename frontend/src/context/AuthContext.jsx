import { useMemo, useState } from 'react'
import { AuthContext } from './auth'
import api, { ecrireToken, effacerToken } from '../services/api'

const TOKEN_KEY = 'horizon-presence:token'
const USER_KEY = 'horizon-presence:user'

const ROLE_MAP = { admin: 'admin', enseignant: 'teacher', eleve: 'student', parent: 'parent' }

function mapUser(apiUser) {
  const backendRole = apiUser.roles?.[0] || apiUser.role
  return {
    ...apiUser,
    id: apiUser.id,
    firstName: apiUser.prenom,
    lastName: apiUser.nom,
    name: apiUser.nom_complet,
    email: apiUser.email,
    phone: apiUser.telephone,
    avatar: apiUser.photo_url,
    role: ROLE_MAP[backendRole] || backendRole,
    roleLabel: { admin: 'Administrateur', enseignant: 'Enseignant', eleve: 'Élève', parent: 'Parent' }[backendRole] || backendRole,
    lastLogin: new Date().toISOString(),
  }
}

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY))
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)

  const value = useMemo(() => {
    const save = (u) => {
      const stockage = localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage
      stockage.setItem(USER_KEY, JSON.stringify(u))
      setUser(u)
      return u
    }
    return {
      user,
      isAuthenticated: Boolean(user),
      login: async ({ email, password, remember = true }) => {
        const { data } = await api.post('/login', { identifiant: email, password })
        ecrireToken(data.token, remember)
        localStorage.removeItem(USER_KEY)
        sessionStorage.removeItem(USER_KEY)
        return save(mapUser(data.user))
      },
      logout: async () => {
        try { await api.post('/logout') } catch { /* déconnexion locale quand même */ }
        effacerToken()
        localStorage.removeItem(USER_KEY)
        sessionStorage.removeItem(USER_KEY)
        setUser(null)
      },
      updateUser: async (values) => {
        const formData = new FormData()
        if (values.firstName) formData.append('prenom', values.firstName)
        if (values.lastName) formData.append('nom', values.lastName)
        if (values.email) formData.append('email', values.email)
        if (values.phone) formData.append('telephone', values.phone)
        if (values.photo) formData.append('photo', values.photo)
        else if (values.avatar === null) formData.append('retirer_photo', '1')
        try {
          const { data } = await api.post('/profil', formData)
          return save(mapUser(data))
        } catch (err) {
          throw new Error(err.response?.data?.message || 'Mise à jour impossible.', { cause: err })
        }
      },
      changePassword: async ({ current, next }) => {
        try {
          await api.put('/profil/mot-de-passe', {
            mot_de_passe_actuel: current,
            password: next,
            password_confirmation: next,
          })
        } catch (err) {
          throw new Error(err.response?.data?.message || 'Changement de mot de passe impossible.', { cause: err })
        }
        return { changed: true }
      },
    }
  }, [user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
