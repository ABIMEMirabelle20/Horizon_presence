import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Send, Upload, X } from 'lucide-react'
import { Button, Card, DataTable, Field, Input, PageHeader, Segmented, Select, Textarea, formatDate, useToast } from '../../components/portal/ui'
import { RequestBadge } from '../../components/portal/StatusBadges'
import { useStore } from '../../services/mockStore'
import { classInfo, createRequest, historyStore, justifiableAbsences, requestsStore } from '../../services/studentService'

const TYPES = { justification: "Justification d'absence", autorisation: "Autorisation d'absence" }
const EMPTY = { absenceId: '', du: '', au: '', motif: '', fichier: '' }

export default function StudentRequests() {
  const toast = useToast()
  const [params] = useSearchParams()
  const history = useStore(historyStore)
  const requests = useStore(requestsStore)
  const [today] = useState(() => new Date().toLocaleDateString('fr-CA'))
  const [type, setType] = useState(params.get('type') === 'autorisation' ? 'autorisation' : 'justification')
  const [form, setForm] = useState({ ...EMPTY, absenceId: params.get('absence') || '' })
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const fileRef = useRef(null)
  const absences = justifiableAbsences(history, requests)
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErrors({ ...errors, [k]: undefined }) }
  const clearFile = () => { if (fileRef.current) fileRef.current.value = ''; setForm((f) => ({ ...f, fichier: '' })) }

  const submit = async (e) => {
    e.preventDefault()
    const err = {}
    if (type === 'justification' && !form.absenceId) err.absenceId = "Sélectionnez l'absence à justifier."
    if (type === 'autorisation') {
      if (!form.du) err.du = 'Indiquez la date de début.'
      if (!form.au) err.au = 'Indiquez la date de fin.'
      else if (form.du && form.au < form.du) err.au = 'La date de fin doit être après la date de début.'
    }
    if (!form.motif.trim()) err.motif = 'Le motif est obligatoire.'
    setErrors(err)
    if (Object.keys(err).length) return
    setSending(true)
    try {
      await createRequest({ type, motif: form.motif.trim(), ...(type === 'justification' ? { absenceId: Number(form.absenceId), fichier: form.fichier } : { du: form.du, au: form.au }) })
      setForm(EMPTY); clearFile()
      toast.success('Demande envoyée', "Ton parent doit la valider avant qu'elle soit transmise à l'administration.")
    } catch (err) {
      setErrors(err.fieldErrors || {})
      toast.error('Demande non envoyée', err.message)
    } finally { setSending(false) }
  }

  const concerns = (d) => {
    if (d.type === 'justification') { const a = history.find((h) => h.id === d.absenceId); return a ? `${a.matiere} · ${formatDate(a.date)}` : '-' }
    return d.du === d.au ? `Le ${formatDate(d.du)}` : `Du ${formatDate(d.du)} au ${formatDate(d.au)}`
  }
  const columns = [
    { key: 'creeLe', label: 'Envoyée le', sortable: true, render: (r) => formatDate(r.creeLe) },
    { key: 'type', label: 'Type', render: (r) => TYPES[r.type] },
    { key: 'objet', label: 'Concerne', render: concerns },
    { key: 'motif', label: 'Motif' },
    { key: 'statut', label: 'Statut', render: (r) => <RequestBadge status={r.statut} /> },
  ]

  return (
    <>
      <PageHeader title="Mes demandes" subtitle={`Classe ${classInfo.classe} · justifier une absence ou demander une autorisation`} />
      <div className="pt-form-layout">
        <Card title="Nouvelle demande">
          <form className="stack" onSubmit={submit} noValidate>
            <Segmented value={type} onChange={(t) => { setType(t); setErrors({}) }} options={Object.entries(TYPES).map(([value, label]) => ({ value, label }))} />
            {type === 'justification' ? (
              <>
                <Select label="Absence concernée" required value={form.absenceId} error={errors.absenceId} onChange={set('absenceId')} placeholder="Choisir une absence"
                  options={absences.map((a) => ({ value: a.id, label: `${formatDate(a.date)} · ${a.matiere} (${a.creneau})` }))} />
                <Field label="Justificatif (facultatif)" hint="PDF, JPG ou PNG">
                  <div className="pt-file">
                    <label className="btn btn--secondary btn--sm"><Upload size={16} />Choisir un fichier
                      <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png" hidden onChange={(e) => setForm({ ...form, fichier: e.target.files?.[0]?.name || '' })} /></label>
                    <span className="pt-file__name">{form.fichier || 'Aucun fichier sélectionné'}</span>
                    {form.fichier && <button type="button" className="icon-btn icon-btn--plain" onClick={clearFile} aria-label="Retirer le fichier"><X size={16} /></button>}
                  </div>
                </Field>
              </>
            ) : (
              <div className="grid grid-2">
                <Input label="Du" type="date" required min={today} value={form.du} error={errors.du} onChange={set('du')} />
                <Input label="Au" type="date" required min={form.du || today} value={form.au} error={errors.au} onChange={set('au')} />
              </div>
            )}
            <Textarea label="Motif" required rows={4} placeholder="Expliquez la raison de votre demande" value={form.motif} error={errors.motif} onChange={set('motif')} />
            <div><Button type="submit" icon={Send} loading={sending}>Envoyer la demande</Button></div>
          </form>
        </Card>
        <Card title="Suivi" subtitle="Décision de l'administration">
          <div className="grid grid-2" style={{ gap: 10 }}>
            {[['attente_parent', 'Chez le parent'], ['en_attente', 'En attente'], ['acceptee', 'Acceptées'], ['refusee', 'Refusées']].map(([k, l]) => (
              <div key={k} className="mini-stat"><strong>{requests.filter((r) => r.statut === k).length}</strong><span>{l}</span></div>
            ))}
          </div>
        </Card>
      </div>
      <Card flush title="Historique de mes demandes" style={{ marginTop: 18 }}>
        <DataTable columns={columns} rows={requests} pageSize={6} caption="Historique des demandes" />
      </Card>
    </>
  )
}
