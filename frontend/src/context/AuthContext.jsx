import { useMemo, useState } from 'react'
import { AuthContext } from './auth'

/**
 * Authentification SIMULÉE, commune aux quatre espaces (administration, enseignants, élèves, parents).
 * Les comptes ci-dessous servent aux tests : ils seront remplacés par l'API (voir services/api.js) quand le backend sera prêt.
 * Le reste de l'application n'utilise que useAuth() : le remplacement ne touchera que ce fichier.
 */
const STORAGE_KEY = 'horizon-presence:user'
const PASSWORDS_KEY = 'horizon-presence:passwords' // mots de passe modifiés par les utilisateurs (simulation)
export const DEMO_PASSWORD = 'Horizon2026!'

const DEMO_USERS = {
  'admin@horizon.test': { id: 1, firstName: 'Clarisse', lastName: 'Adjovi', role: 'admin', roleLabel: 'Administrateur' },
  'prof@horizon.test': { id: 2, firstName: 'Prosper', lastName: 'Adégnon', role: 'teacher', roleLabel: 'Enseignant' },
  'eleve@horizon.test': { id: 3, firstName: 'Grâce', lastName: 'Amoussou', role: 'student', roleLabel: 'Élève' },
  'parent@horizon.test': { id: 4, firstName: 'Marcelline', lastName: 'Amoussou', role: 'parent', roleLabel: 'Parent' },
}

function readPasswords() {
  try {
    return JSON.parse(localStorage.getItem(PASSWORDS_KEY)) || {}
  } catch {
    return {}
  }
}

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY))
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)

  const value = useMemo(() => {
    const save = (u) => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(u))
      setUser(u)
      return u
    }
    return {
      user,
      isAuthenticated: Boolean(user),
      login: async ({ email, password }) => {
        const found = DEMO_USERS[email.trim().toLowerCase()]
        const expected = readPasswords()[email.trim().toLowerCase()] ?? DEMO_PASSWORD
        if (!found || password !== expected) throw new Error('Adresse e-mail ou mot de passe incorrect.')
        return save({
          ...found,
          email: email.trim().toLowerCase(),
          phone: '',
          avatar: null,
          createdAt: '2026-01-01',
          lastLogin: new Date().toISOString(),
        })
      },
      logout: async () => {
        localStorage.removeItem(STORAGE_KEY)
        setUser(null)
      },
      updateUser: async (values) => save({ ...user, ...values }),
      changePassword: async ({ current, next }) => {
        const passwords = readPasswords()
        if (current !== (passwords[user.email] ?? DEMO_PASSWORD)) {
          const error = new Error('Le mot de passe actuel est incorrect.')
          error.fieldErrors = { current: 'Mot de passe actuel incorrect.' }
          throw error
        }
        localStorage.setItem(PASSWORDS_KEY, JSON.stringify({ ...passwords, [user.email]: next }))
        return { changed: true }
      },
    }
  }, [user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
