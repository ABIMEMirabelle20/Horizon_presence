import { HorizonLogin } from '../../modules/horizon-admin'
import { DEMO_PASSWORD } from '../../context/AuthContext'
import { HOME_BY_ROLE, useAuth } from '../../context/auth'

// Comptes de test proposés sur la page de connexion (retirer quand le backend sera branché : showDemoCredentials={false})
const DEMO_ACCOUNTS = [
  { label: 'Administrateur', email: 'admin@horizon.test', password: DEMO_PASSWORD },
  { label: 'Enseignant', email: 'prof@horizon.test', password: DEMO_PASSWORD },
  { label: 'Élève', email: 'eleve@horizon.test', password: DEMO_PASSWORD },
  { label: 'Parent', email: 'parent@horizon.test', password: DEMO_PASSWORD },
]

/**
 * Page de connexion commune aux quatre espaces.
 * Le design vient du module d'administration (HorizonLogin) ; la connexion utilise l'authentification de l'application
 * et l'utilisateur est envoyé vers l'espace correspondant à son rôle.
 */
export default function Login() {
  const auth = useAuth()
  return (
    <HorizonLogin
      basePath="/admin"
      loginPath="/login"
      auth={auth}
      demoAccounts={DEMO_ACCOUNTS}
      redirectTo={(user) => HOME_BY_ROLE[user.role]}
    />
  )
}
