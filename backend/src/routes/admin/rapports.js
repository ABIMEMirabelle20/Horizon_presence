import { Router } from 'express'
import { prisma } from '../../config.js'

const router = Router()

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']

const iso = (d) => d.toISOString().slice(0, 10)

function lundiDe(date) {
  const d = new Date(date)
  const decalage = (d.getUTCDay() + 6) % 7
  d.setUTCDate(d.getUTCDate() - decalage)
  return d
}

// Les présences « excusées » sont exclues du taux, comme dans les statistiques des élèves.
function compteur() {
  return { presents: 0, retards: 0, absences: 0, excuses: 0, seances: new Set() }
}

function ajouter(c, presence) {
  if (presence.statut === 'present') c.presents++
  else if (presence.statut === 'retard') c.retards++
  else if (presence.statut === 'absent') c.absences++
  else if (presence.statut === 'excuse') c.excuses++
  c.seances.add(presence.seanceId)
}

function taux(c) {
  const base = c.presents + c.retards + c.absences
  return base ? Math.round(((c.presents + c.retards) / base) * 1000) / 10 : 0
}

function resume(c) {
  return { seances: c.seances.size, presents: c.presents, retards: c.retards, absences: c.absences, excuses: c.excuses, taux: taux(c) }
}

router.get('/admin/rapports', async (req, res) => {
  try {
    const { du, au } = req.query
    const classeId = req.query.classe_id ? Number(req.query.classe_id) : null
    if (!du || !au || Number.isNaN(Date.parse(du)) || Number.isNaN(Date.parse(au))) {
      return res.status(422).json({ message: 'Les dates « du » et « au » sont requises (AAAA-MM-JJ).' })
    }
    if (du > au) return res.status(422).json({ message: 'La fin de période précède le début.' })

    const seance = { statut: 'cloturee', date: { gte: new Date(du), lte: new Date(au) } }
    if (classeId) seance.cours = { classeId }

    const presences = await prisma.presence.findMany({
      where: { seance },
      select: {
        seanceId: true,
        eleveId: true,
        statut: true,
        seance: { select: { date: true, cours: { select: { classeId: true } } } },
        eleve: { select: { id: true, matricule: true, classe: { select: { nom: true } }, user: { select: { nom: true, prenom: true } } } },
      },
    })

    const classes = await prisma.classe.findMany({ select: { id: true, nom: true }, orderBy: { nom: 'asc' } })
    const classe = classeId ? classes.find(c => c.id === classeId) || null : null

    const total = compteur()
    const parClasse = new Map(classes.map(c => [c.id, compteur()]))
    const parEleve = new Map()
    const parJour = new Map()
    const parSemaine = new Map()
    const parMois = new Map()
    const parJourSemaine = new Map([[1, compteur()], [2, compteur()], [3, compteur()], [4, compteur()], [5, compteur()]])

    const dans = (map, cle) => {
      if (!map.has(cle)) map.set(cle, compteur())
      return map.get(cle)
    }

    for (const p of presences) {
      const date = p.seance.date
      ajouter(total, p)
      if (parClasse.has(p.seance.cours.classeId)) ajouter(parClasse.get(p.seance.cours.classeId), p)
      ajouter(dans(parEleve, p.eleveId), p)
      ajouter(dans(parJour, iso(date)), p)
      ajouter(dans(parSemaine, iso(lundiDe(date))), p)
      ajouter(dans(parMois, iso(date).slice(0, 7)), p)
      const jourSemaine = ((date.getUTCDay() + 6) % 7) + 1
      if (parJourSemaine.has(jourSemaine)) ajouter(parJourSemaine.get(jourSemaine), p)
    }

    const infosEleves = new Map(presences.map(p => [p.eleveId, p.eleve]))

    res.json({
      periode: { du, au },
      classe,
      total: resume(total),
      par_classe: classes
        .filter(c => !classeId || c.id === classeId)
        .map(c => ({ id: c.id, nom: c.nom, ...resume(parClasse.get(c.id)) })),
      par_eleve: [...parEleve.entries()]
        .map(([id, c]) => {
          const e = infosEleves.get(id)
          return {
            id,
            nom: `${e.user.prenom} ${e.user.nom}`.trim(),
            matricule: e.matricule,
            classe: e.classe?.nom || '-',
            ...resume(c),
          }
        })
        .sort((a, b) => b.absences - a.absences || a.nom.localeCompare(b.nom, 'fr')),
      par_jour: [...parJour.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, c]) => ({ date, ...resume(c) })),
      par_jour_semaine: [...parJourSemaine.entries()].map(([jour, c]) => ({ jour, retards: c.retards, absences: c.absences })),
      par_semaine: [...parSemaine.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([debut, c]) => ({ debut, ...resume(c) })),
      par_mois: [...parMois.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([cle, c]) => {
        const [annee, mois] = cle.split('-')
        return { cle, libelle: `${MOIS[Number(mois) - 1]} ${annee}`, ...resume(c) }
      }),
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router
