import { createContext, useContext } from 'react'

// Contexte d'authentification partagé par les quatre espaces.
// Fichier volontairement séparé de AuthContext.jsx (règle ESLint « react-refresh » : un fichier de composant n'exporte que des composants).
export const AuthContext = createContext(null)

export const useAuth = () => useContext(AuthContext)

// Page d'accueil de chaque espace selon le rôle de l'utilisateur
export const HOME_BY_ROLE = {
  admin: '/admin/dashboard',
  teacher: '/teacher/dashboard',
  student: '/student/dashboard',
  parent: '/parent/dashboard',
}
