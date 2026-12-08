import { HorizonLogin } from '../../modules/horizon-admin'
import { HOME_BY_ROLE, useAuth } from '../../context/auth'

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
