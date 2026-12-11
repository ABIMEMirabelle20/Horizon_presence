import { HorizonAdminModule } from '../../modules/horizon-admin'
import { useAuth } from '../../context/auth'

/**
 * Espace Administration.
 * L'implémentation complète (10 pages, mise en page, graphiques, services branchés sur l’API Laravel) se trouve dans
 * src/modules/horizon-admin : ce fichier est son point d'entrée dans l'architecture des quatre espaces.
 * Il transmet au module l'authentification commune de l'application.
 */
export default function AdminSpace() {
  const auth = useAuth()
  return <HorizonAdminModule basePath="/admin" loginPath="/login" auth={auth} demoBanner={false} />
}
