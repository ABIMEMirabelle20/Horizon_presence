/**
 * Point d'entrée UNIQUE du module Administration de Horizon Présence.
 *
 *   import { HorizonAdminModule, HorizonLogin } from './modules/horizon-admin';
 *
 *   <Route path="/admin/*" element={<HorizonAdminModule basePath="/admin" loginPath="/login" auth={...} />} />
 *
 * Tous les styles du module sont isolés sous la classe .hp-admin : ils n'affectent pas le reste de l'application
 * (Tailwind, CSS global ou autres modules) et ne sont pas affectés par eux.
 */
import '@fontsource-variable/inter';
import '@fontsource-variable/plus-jakarta-sans';
import './styles/index.css';
import AdminRoutes from './routes/AdminRoutes';
import LoginPage from './pages/auth/Login';
import { ExternalAuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { configureModule } from './config/moduleConfig';

function Shell({ auth, children }) {
  const inner = <div className="hp-admin hp-root"><ThemeProvider><ToastProvider>{children}</ToastProvider></ThemeProvider></div>;
  return auth ? <ExternalAuthProvider auth={auth}>{inner}</ExternalAuthProvider> : inner;
}

/**
 * Module Administration (10 pages + mise en page).
 * Props :
 *  - basePath : préfixe de montage (défaut '/admin'), doit correspondre à la route <Route path="<basePath>/*" />
 *  - loginPath : page de connexion de l'application hôte (défaut '/login')
 *  - auth : { user, logout, updateUser } de l'authentification de l'hôte. Absent : utilise l'AuthProvider simulé du module.
 *  - demoBanner : afficher le bandeau « Mode démonstration » (défaut true tant que les services sont simulés)
 */
export function HorizonAdminModule({ basePath = '/admin', loginPath = '/login', auth, demoBanner = true }) {
  configureModule({ basePath, loginPath, demoBanner });
  return <Shell auth={auth}><AdminRoutes /></Shell>;
}

/**
 * Page de connexion premium, partagée par les quatre espaces.
 *  - auth.login({ email, password, remember }) : appelle l'authentification de l'application et renvoie l'utilisateur (ou { user }).
 *  - redirectTo(user, from) : adresse de destination selon le rôle (administrateur, enseignant, élève, parent).
 *  - showDemoCredentials : false avec un vrai backend.
 *  - demoAccounts : [{ label, email, password }] comptes de test affichés sur la page (un clic remplit le formulaire).
 */
export function HorizonLogin({ basePath = '/admin', loginPath = '/login', auth, redirectTo, showDemoCredentials = true, demoAccounts }) {
  configureModule({ basePath, loginPath });
  return <Shell auth={auth}><LoginPage redirectTo={redirectTo} showDemoCredentials={showDemoCredentials} demoAccounts={demoAccounts} /></Shell>;
}

