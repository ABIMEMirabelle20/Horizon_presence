import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button, Card, DataTable, IconButton, Input, PageHeader, ProgressBar, SearchInput, Tabs, Badge, useToast } from '../../components/portal/ui'
import { RateBadge } from '../../components/portal/StatusBadges'
import { useStore } from '../../services/mockStore'
import { SEUIL_ALERTE, classes, getClasse, programmesStore, progression, saveProgramme, tauxMoyen } from '../../services/teacherService'

const STATUTS = { termine: { label: 'Terminé', tone: 'success' }, en_cours: { label: 'En cours', tone: 'warning' }, a_venir: { label: 'À venir', tone: 'neutral' } }

export default function TeacherClasses() {
  const toast = useToast()
  const programmes = useStore(programmesStore)
  const [classeId, setClasseId] = useState(classes[0]?.id)
  const [search, setSearch] = useState('')
  const [form, setForm] = useState({ titre: '', heures: '' })
  const [errors, setErrors] = useState({})

  const classe = getClasse(classeId)
  if (!classe) return <><PageHeader title="Mes classes" /><Card><p className="text-muted">Aucun cours ne vous est encore attribué.</p></Card></>
  const programme = programmes[classeId] || classe.programme
  const avancement = progression(programme)
  const term = search.trim().toLowerCase()
  const eleves = classe.etudiants.filter((e) => `${e.prenom} ${e.nom} ${e.matricule}`.toLowerCase().includes(term))
  const update = (fn) => saveProgramme(classeId, fn(programmesStore.get()[classeId] || classe.programme)).catch((e) => toast.error('Programme non enregistré', e.message))

  const add = (ev) => {
    ev.preventDefault()
    const titre = form.titre.trim(); const heures = Number(form.heures)
    const err = {}
    if (!titre) err.titre = 'Le titre est obligatoire.'
    if (!Number.isFinite(heures) || heures <= 0) err.heures = 'Heures invalides.'
    setErrors(err)
    if (Object.keys(err).length) return
    update((l) => [...l, { id: Date.now(), titre, heures, statut: 'a_venir' }])
    setForm({ titre: '', heures: '' })
    toast.success('Chapitre ajouté', titre)
  }

  const columns = [
    { key: 'matricule', label: 'Matricule' },
    { key: 'nom', label: 'Nom', sortable: true },
    { key: 'prenom', label: 'Prénom', sortable: true },
    { key: 'taux', label: 'Présence', sortable: true, render: (r) => <RateBadge value={r.taux} /> },
    { key: 'alerte', label: 'Alerte', render: (r) => (r.absencesConsecutives >= SEUIL_ALERTE ? <Badge tone="error" dot={false}>{r.absencesConsecutives} abs. consécutives</Badge> : '-') },
  ]

  return (
    <>
      <PageHeader title="Mes classes" subtitle="Élèves et programme de cours de chaque classe." />
      <div className="pt-scroll-x"><Tabs value={classeId} onChange={(id) => { setClasseId(id); setSearch(''); setErrors({}) }} tabs={classes.map((c) => ({ value: c.id, label: c.nom, count: c.etudiants.length }))} /></div>

      <Card style={{ marginTop: 18 }}>
        <div className="row row--between row--wrap" style={{ gap: 12 }}>
          <div><h2 style={{ fontSize: 22 }}>{classe.matiere}</h2><p className="text-muted">{classe.niveau} · {classe.filiere} · {classe.etudiants.length} élèves</p></div>
          <RateBadge value={tauxMoyen(classe.etudiants)}>Présence moyenne : {tauxMoyen(classe.etudiants)} %</RateBadge>
        </div>
        <div className="row row--between" style={{ margin: '18px 0 8px' }}><span className="text-sm text-muted">Avancement du programme</span><strong>{avancement} %</strong></div>
        <ProgressBar value={avancement} />
      </Card>

      <Card flush title="Liste des élèves" style={{ marginTop: 18 }} actions={<SearchInput value={search} onChange={setSearch} placeholder="Nom ou matricule" className="search" />}>
        <DataTable columns={columns} rows={eleves} pageSize={8} caption={`Élèves de ${classe.nom}`} />
      </Card>

      <Card title="Programme du cours" style={{ marginTop: 18 }}>
        <ul className="pt-chapters">
          {programme.map((ch, i) => (
            <li key={ch.id} className={`pt-chapter ${ch.statut === 'termine' ? 'is-done' : ''}`}>
              <span className="pt-chapter__num">{i + 1}</span>
              <div className="grow"><strong style={{ display: 'block' }}>{ch.titre}</strong><span className="text-sm text-muted">{ch.heures} h</span></div>
              <div className="pt-chapter__actions">
                <Badge tone={STATUTS[ch.statut].tone}>{STATUTS[ch.statut].label}</Badge>
                <select className="select" aria-label={`Statut du chapitre ${ch.titre}`} value={ch.statut} onChange={(e) => update((l) => l.map((c) => (c.id === ch.id ? { ...c, statut: e.target.value } : c)))}>
                  {Object.entries(STATUTS).map(([v, s]) => <option key={v} value={v}>{s.label}</option>)}
                </select>
                <IconButton icon={Trash2} tone="danger" label={`Supprimer le chapitre ${ch.titre}`} onClick={() => { update((l) => l.filter((c) => c.id !== ch.id)); toast.info('Chapitre supprimé', ch.titre) }} />
              </div>
            </li>
          ))}
        </ul>
        <form className="pt-add" onSubmit={add} noValidate>
          <Input label="Nouveau chapitre" placeholder="Titre du chapitre" value={form.titre} error={errors.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })} />
          <Input label="Heures" type="number" min="1" value={form.heures} error={errors.heures} onChange={(e) => setForm({ ...form, heures: e.target.value })} />
          <Button type="submit" icon={Plus}>Ajouter</Button>
        </form>
      </Card>
    </>
  )
}
