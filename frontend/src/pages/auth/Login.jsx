import { HorizonLogin } from '../../modules/horizon-admin'
import { HOME_BY_ROLE, useAuth } from '../../context/auth'

/**
 * Page de connexion commune aux quatre espaces.
 * Le design vient du module d'administration (HorizonLogin) ; la connexion utilise l'authentification de l'application
 * (API Laravel) et l'utilisateur est envoyé vers l'espace correspondant à son rôle.
 */
export default function Login() {
  const auth = useAuth()
  return (
    <HorizonLogin
      basePath="/admin"
      loginPath="/login"
      auth={auth}
      showDemoCredentials={false}
      redirectTo={(user) => HOME_BY_ROLE[user.role]}
    />
  )
}
