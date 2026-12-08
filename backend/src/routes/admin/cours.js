import { Router } from 'express'
import { prisma } from '../../config.js'

const router = Router()

// --- Cours ---

router.get('/admin/cours', async (req, res) => {
  try {
    const where = {}
    if (req.query.classe_id) where.classeId = Number(req.query.classe_id)
    const list = await prisma.cours.findMany({
      where,
      include: {
        matiere: true, classe: true,
        enseignant: { include: { user: { select: { id: true, nom: true, prenom: true } } } },
        creneaux: true,
      },
      orderBy: { matiere: { nom: 'asc' } },
    })
    res.json(list)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/admin/cours', async (req, res) => {
  try {
    const { classe_id, matiere_id, enseignant_id, volume_horaire } = req.body
    if (!classe_id || !matiere_id) return res.status(422).json({ message: 'Classe et matière sont requis.' })

    const cours = await prisma.cours.create({
      data: {
        classeId: Number(classe_id),
        matiereId: Number(matiere_id),
        enseignantId: enseignant_id ? Number(enseignant_id) : null,
        volumeHoraire: volume_horaire ? Number(volume_horaire) : null,
      },
      include: { matiere: true, classe: true, enseignant: { include: { user: true } }, creneaux: true },
    })
    res.status(201).json(cours)
  } catch (err) {
    if (err.code === 'P2002') return res.status(422).json({ message: 'Ce cours existe déjà pour cette classe.' })
    res.status(500).json({ message: err.message })
  }
})

router.put('/admin/cours/:cours', async (req, res) => {
  try {
    const id = Number(req.params.cours)
    const { enseignant_id, volume_horaire } = req.body
    const data = {}
    if (enseignant_id !== undefined) data.enseignantId = enseignant_id ? Number(enseignant_id) : null
    if (volume_horaire !== undefined) data.volumeHoraire = volume_horaire ? Number(volume_horaire) : null

    const cours = await prisma.cours.update({
      where: { id }, data,
      include: { matiere: true, classe: true, enseignant: { include: { user: true } }, creneaux: true },
    })
    res.json(cours)
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ message: 'Cours introuvable.' })
    res.status(500).json({ message: err.message })
  }
})

router.delete('/admin/cours/:cours', async (req, res) => {
  try {
    const id = Number(req.params.cours)
    const nonPlan = await prisma.seance.count({ where: { coursId: id, statut: { not: 'planifiee' } } })
    if (nonPlan > 0) return res.status(422).json({ message: 'Impossible de supprimer un cours avec des séances non planifiées.' })

    await prisma.cours.delete({ where: { id } })
    res.json({ message: 'Cours supprimé.' })
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ message: 'Cours introuvable.' })
    res.status(500).json({ message: err.message })
  }
})

// --- Creneaux ---

async function checkOverlap(coursId, jourSemaine, heureDebut, heureFin, excludeId) {
  const cours = await prisma.cours.findUnique({ where: { id: coursId } })
  if (!cours) return null

  const where = {
    jourSemaine,
    id: excludeId ? { not: excludeId } : undefined,
    heureDebut: { lt: heureFin },
    heureFin: { gt: heureDebut },
    OR: [
      { cours: { classeId: cours.classeId } },
      ...(cours.enseignantId ? [{ cours: { enseignantId: cours.enseignantId } }] : []),
    ],
  }
  return prisma.creneau.findFirst({ where, include: { cours: { include: { matiere: true, classe: true } } } })
}

router.post('/admin/creneaux/verifier', async (req, res) => {
  try {
    const { cours_id, jour_semaine, heure_debut, heure_fin, salle, exclure_id } = req.body
    const cours = await prisma.cours.findUnique({ where: { id: Number(cours_id) } })
    if (!cours) return res.status(404).json({ message: 'Cours introuvable.' })
    if (!jour_semaine || !heure_debut || !heure_fin) return res.json({ conflits: [] })

    const chevauche = {
      jourSemaine: Number(jour_semaine),
      id: exclure_id ? { not: Number(exclure_id) } : undefined,
      heureDebut: { lt: heure_fin },
      heureFin: { gt: heure_debut },
    }
    const include = { cours: { include: { matiere: true, classe: true } } }
    const conflits = []

    const parClasse = await prisma.creneau.findMany({ where: { ...chevauche, cours: { classeId: cours.classeId } }, include })
    for (const c of parClasse) {
      conflits.push(`Classe : ${c.cours.classe.nom} a déjà ${c.cours.matiere.nom} de ${c.heureDebut} à ${c.heureFin}.`)
    }
    if (cours.enseignantId) {
      const parEns = await prisma.creneau.findMany({ where: { ...chevauche, cours: { enseignantId: cours.enseignantId } }, include })
      for (const c of parEns) {
        conflits.push(`Enseignant : déjà occupé avec ${c.cours.classe.nom} (${c.cours.matiere.nom}) de ${c.heureDebut} à ${c.heureFin}.`)
      }
    }
    if (salle && salle.trim()) {
      const parSalle = await prisma.creneau.findMany({ where: { ...chevauche, salle: salle.trim() }, include })
      for (const c of parSalle) {
        conflits.push(`Salle : « ${salle.trim()} » est occupée par ${c.cours.classe.nom} (${c.cours.matiere.nom}) de ${c.heureDebut} à ${c.heureFin}.`)
      }
    }
    res.json({ conflits: [...new Set(conflits)] })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/admin/cours/:cours/creneaux', async (req, res) => {
  try {
    const coursId = Number(req.params.cours)
    const { jour_semaine, heure_debut, heure_fin, salle } = req.body
    if (!jour_semaine || !heure_debut || !heure_fin) {
      return res.status(422).json({ message: 'Jour, heure début et heure fin sont requis.' })
    }

    const overlap = await checkOverlap(coursId, Number(jour_semaine), heure_debut, heure_fin)
    if (overlap) {
      return res.status(422).json({ message: `Chevauchement avec ${overlap.cours.matiere.nom} (${overlap.cours.classe.nom}).` })
    }

    const creneau = await prisma.creneau.create({
      data: { coursId, jourSemaine: Number(jour_semaine), heureDebut: heure_debut, heureFin: heure_fin, salle: salle || null },
    })
    res.status(201).json(creneau)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.put('/admin/creneaux/:creneau', async (req, res) => {
  try {
    const id = Number(req.params.creneau)
    const existing = await prisma.creneau.findUnique({ where: { id } })
    if (!existing) return res.status(404).json({ message: 'Créneau introuvable.' })

    const { jour_semaine, heure_debut, heure_fin, salle } = req.body
    const jour = jour_semaine !== undefined ? Number(jour_semaine) : existing.jourSemaine
    const debut = heure_debut || existing.heureDebut
    const fin = heure_fin || existing.heureFin

    const overlap = await checkOverlap(existing.coursId, jour, debut, fin, id)
    if (overlap) {
      return res.status(422).json({ message: `Chevauchement avec ${overlap.cours.matiere.nom} (${overlap.cours.classe.nom}).` })
    }

    const creneau = await prisma.creneau.update({
      where: { id },
      data: { jourSemaine: jour, heureDebut: debut, heureFin: fin, salle: salle !== undefined ? salle : existing.salle },
    })
    res.json(creneau)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.delete('/admin/creneaux/:creneau', async (req, res) => {
  try {
    await prisma.creneau.delete({ where: { id: Number(req.params.creneau) } })
    res.json({ message: 'Créneau supprimé.' })
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ message: 'Créneau introuvable.' })
    res.status(500).json({ message: err.message })
  }
})

// --- Matieres ---

router.get('/admin/matieres', async (req, res) => {
  try {
    const list = await prisma.matiere.findMany({
      include: { _count: { select: { cours: true } } },
      orderBy: { nom: 'asc' },
    })
    res.json(list)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/admin/matieres', async (req, res) => {
  try {
    const { nom, code } = req.body
    if (!nom || !code) return res.status(422).json({ message: 'Nom et code sont requis.' })
    const matiere = await prisma.matiere.create({ data: { nom, code } })
    res.status(201).json(matiere)
  } catch (err) {
    if (err.code === 'P2002') return res.status(422).json({ message: 'Ce code de matière existe déjà.' })
    res.status(500).json({ message: err.message })
  }
})

router.put('/admin/matieres/:matiere', async (req, res) => {
  try {
    const id = Number(req.params.matiere)
    const { nom, code } = req.body
    const data = {}
    if (nom !== undefined) data.nom = nom
    if (code !== undefined) data.code = code
    const matiere = await prisma.matiere.update({ where: { id }, data })
    res.json(matiere)
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ message: 'Matière introuvable.' })
    if (err.code === 'P2002') return res.status(422).json({ message: 'Ce code existe déjà.' })
    res.status(500).json({ message: err.message })
  }
})

router.delete('/admin/matieres/:matiere', async (req, res) => {
  try {
    const id = Number(req.params.matiere)
    const coursCount = await prisma.cours.count({ where: { matiereId: id } })
    if (coursCount > 0) return res.status(422).json({ message: 'Impossible de supprimer une matière utilisée par des cours.' })
    await prisma.matiere.delete({ where: { id } })
    res.json({ message: 'Matière supprimée.' })
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ message: 'Matière introuvable.' })
    res.status(500).json({ message: err.message })
  }
})

export default router
