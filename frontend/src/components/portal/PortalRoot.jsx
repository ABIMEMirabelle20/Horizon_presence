import '@fontsource-variable/inter'
import '@fontsource-variable/plus-jakarta-sans'
import '../../modules/horizon-admin/styles/index.css'
import './portal.css'
import { ThemeProvider } from '../../modules/horizon-admin/context/ThemeContext'
import { ToastProvider } from '../../modules/horizon-admin/context/ToastContext'

/** Racine visuelle des espaces non administrateur : mêmes jetons (.hp-admin), thème clair/sombre et notifications toast que l'Administration. */
export default function PortalRoot({ children }) {
  return (
    <div className="hp-admin hp-root">
      <ThemeProvider><ToastProvider>{children}</ToastProvider></ThemeProvider>
    </div>
  )
}
