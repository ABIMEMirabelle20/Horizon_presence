/**
 * Configuration d'intégration du module Administration.
 * Les valeurs sont définies par <HorizonAdminModule basePath loginPath demoBanner /> au moment du rendu
 * et lues à l'exécution : aucun chemin n'est figé dans les composants.
 */
export const moduleConfig = {
  base: '/admin',      // préfixe sous lequel le module est monté dans l'application hôte
  login: '/login',     // page de connexion de l'application hôte (redirection après déconnexion)
  demoBanner: true,    // affiche le bandeau « Mode démonstration » tant que les services sont simulés
};

export function configureModule(options = {}) {
  if (options.basePath !== undefined) moduleConfig.base = options.basePath.replace(/\/+$/, '') || '';
  if (options.loginPath !== undefined) moduleConfig.login = options.loginPath;
  if (options.demoBanner !== undefined) moduleConfig.demoBanner = options.demoBanner;
}

/** Construit une URL interne au module : adminPath('/students') */
export const adminPath = (path = '') => `${moduleConfig.base}${path}`;
