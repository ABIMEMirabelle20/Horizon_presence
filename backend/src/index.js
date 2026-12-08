import express from 'express'
import cors from 'cors'
import path from 'path'
import { PORT, STORAGE_PATH } from './config.js'
import { auth, role } from './middleware/auth.js'

import authRoutes from './routes/auth.js'
import profilRoutes from './routes/profil.js'
import notificationRoutes from './routes/notifications.js'
import eleveRoutes from './routes/eleve.js'
import enseignantRoutes from './routes/enseignant.js'
import seanceRoutes from './routes/seance.js'
import scanRoutes from './routes/scan.js'
import demandeRoutes from './routes/demande.js'

import adminDashboard from './routes/admin/dashboard.js'
import adminEleves from './routes/admin/eleves.js'
import adminEnseignants from './routes/admin/enseignants.js'
import adminClasses from './routes/admin/classes.js'
import adminCours from './routes/admin/cours.js'
import adminAlertes from './routes/admin/alertes.js'
import adminParametres from './routes/admin/parametres.js'
import adminDemandes from './routes/admin/demandes.js'
import adminRapports from './routes/admin/rapports.js'
import adminCorrections from './routes/admin/corrections.js'

const app = express()

app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.use('/storage', express.static(STORAGE_PATH))

// Contrat de l'API : les pages enseignant, élève et parent lisent des clés snake_case (heure_debut, eleve_id...),
// alors que Prisma renvoie du camelCase. On ajoute l'alias snake_case à chaque clé, sans retirer l'original
// (le module d'administration lit le camelCase).
const snakeKey = (k) => k.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase())
function avecAliasSnake(v) {
  if (Array.isArray(v)) return v.map(avecAliasSnake)
  if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) {
    const out = {}
    for (const [k, val] of Object.entries(v)) {
      const converti = avecAliasSnake(val)
      out[k] = converti
      const alias = snakeKey(k)
      if (alias !== k && !(alias in v)) out[alias] = converti
    }
    return out
  }
  return v
}
app.use('/api', (_req, res, next) => {
  const json = res.json.bind(res)
  res.json = (body) => json(avecAliasSnake(body))
  next()
})

app.use('/api', authRoutes)
app.use('/api', auth, profilRoutes)
app.use('/api', auth, notificationRoutes)
app.use('/api', auth, eleveRoutes)
app.use('/api', auth, enseignantRoutes)
app.use('/api', auth, seanceRoutes)
app.use('/api', auth, scanRoutes)
app.use('/api', auth, demandeRoutes)

app.use('/api', auth, role('admin'), adminDashboard)
app.use('/api', auth, role('admin'), adminEleves)
app.use('/api', auth, role('admin'), adminEnseignants)
app.use('/api', auth, role('admin'), adminClasses)
app.use('/api', auth, role('admin'), adminCours)
app.use('/api', auth, role('admin'), adminAlertes)
app.use('/api', auth, role('admin'), adminParametres)
app.use('/api', auth, role('admin'), adminDemandes)
app.use('/api', auth, role('admin'), adminRapports)
app.use('/api', auth, role('admin'), adminCorrections)

app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(err.status || 500).json({ message: err.message || 'Erreur serveur.' })
})

app.listen(PORT, () => {
  console.log(`Horizon Presence API running on http://127.0.0.1:${PORT}`)
})
