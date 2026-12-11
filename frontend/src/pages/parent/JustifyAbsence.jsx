import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Send } from 'lucide-react'
import { Badge, Button, Card, Field, Input, PageHeader, Select, Textarea, useToast } from '../../components/portal/ui'
import AttendanceCalendar from '../../components/portal/AttendanceCalendar'
import { addJustification, children, currentMonth, formatFrenchDate, justificationsStore, statusesForChild, validateRequest } from '../../services/parentService'
import { useStore } from '../../services/mockStore'

const MAX = 2 * 1024 * 1024
const STATUS = { to_validate: ['info', 'À valider'], pending: ['warning', 'En attente'], accepted: ['success', 'Acceptée'], rejected: ['error', 'Refusée'] }

export default function JustifyAbsence() {
  const toast = useToast()
  const navigate = useNavigate()
  const requests = useStore(justificationsStore)
  const [childId, setChildId] = useState('')
  const [month] = useState(currentMonth)
  const [date, setDate] = useState('')
  const [reason, setReason] = useState('')
  const [file, setFile] = useState({ name: '', error: '' })
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)

  const onFile = (e) => {
    const f = e.target.files?.[0]
    if (f && f.size > MAX) { e.target.value = ''; return setFile({ name: '', error: 'Le justificatif doit faire 2 Mo maximum.' }) }
    setFile({ name: f ? `${f.name} · ${(f.size / 1024).toFixed(0)} Ko` : '', error: '' })
  }
  const submit = async (e) => {
    e.preventDefault()
    const err = {}
    if (!childId) err.child = 'Choisissez un enfant.'
    if (!date) err.date = 'Choisissez une date sur le calendrier.'
    if (reason.trim().length < 5) err.reason = 'Le motif doit contenir au moins 5 caractères.'
    if (file.error) err.file = file.error
    setErrors(err)
    if (Object.keys(err).length) return
    setSending(true)
    try {
      await addJustification({ childId: Number(childId), date, reason: reason.trim(), fichier: file.name.split(' · ')[0] })
      setReason(''); setChildId(''); setDate(''); setFile({ name: '', error: '' })
      toast.success('Demande envoyée', "Elle est en attente de décision de l'administration.")
    } catch (err) {
      setErrors({ ...(err.fieldErrors || {}) })
      toast.error('Demande non envoyée', err.message)
    } finally { setSending(false) }
  }
  const decide = async (id, decision) => {
    try {
      await validateRequest(id, decision)
      toast.success(decision === 'approve' ? 'Demande validée' : 'Demande refusée', decision === 'approve' ? "Elle est transmise à l'administration." : 'Votre enfant en est informé.')
    } catch (err) { toast.error('Action impossible', err.message) }
  }
  const cancel = () => { if ((childId || reason.trim()) && !window.confirm('Abandonner la demande en cours ?')) return; navigate('/parent/assiduite') }

  return (
    <>
      <PageHeader title="Justifier une absence" subtitle="Choisissez la date sur le calendrier, puis indiquez le motif." />
      <div className="pt-form-layout">
        <Card title="Nouvelle justification" subtitle="Le motif est obligatoire.">
          <form className="stack" onSubmit={submit} noValidate>
            <Select label="Enfant" required value={childId} error={errors.child} placeholder="Choisir un enfant" onChange={(e) => { setChildId(e.target.value); setErrors({ ...errors, child: undefined }) }}
              options={children.map((c) => ({ value: c.id, label: `${c.name} - ${c.className}` }))} />
            <Field label="Date de l'absence" required error={errors.date} hint="Cliquez sur la date de l'absence (les absences de l'enfant choisi sont en couleur).">
              <AttendanceCalendar pick name="date-absence" selected={date} onSelect={setDate} statuses={childId ? statusesForChild(childId) : {}} max={month.today} start={month.start} />
            </Field>
            <Textarea label="Motif" required rows={4} placeholder="Ex. : rendez-vous médical, maladie, cérémonie familiale…" value={reason} error={errors.reason} hint="Au moins 5 caractères."
              onChange={(e) => { setReason(e.target.value); setErrors({ ...errors, reason: undefined }) }} />
            <Input label="Justificatif (facultatif)" type="file" accept=".pdf,.jpg,.jpeg,.png" error={errors.file || file.error} hint={file.name || 'PDF, JPG ou PNG · 2 Mo maximum.'} onChange={onFile} />
            <div className="row row--wrap"><Button type="submit" icon={sending ? undefined : Send} loading={sending}>Envoyer la demande</Button><Button variant="secondary" onClick={cancel}>Annuler</Button></div>
          </form>
        </Card>
        <Card title="Mes demandes" subtitle="Une seule demande en attente par absence.">
          {requests.length === 0 ? <p className="text-muted">Aucune demande en cours.</p> : requests.map((r) => (
            <div key={r.id} className="pt-request">
              <div className="row row--between"><strong>{children.find((c) => c.id === r.childId)?.name || 'Enfant'}</strong><Badge tone={STATUS[r.status]?.[0] || 'neutral'}>{STATUS[r.status]?.[1] || r.status}</Badge></div>
              <p className="text-sm">{formatFrenchDate(r.date)} · {r.course}</p><p className="text-sm text-muted">{r.reason}</p>
              {r.status === 'to_validate' && (
                <div className="row row--wrap" style={{ marginTop: 8 }}>
                  <Button size="sm" onClick={() => decide(r.id, 'approve')}>Valider</Button>
                  <Button size="sm" variant="secondary" onClick={() => decide(r.id, 'reject')}>Refuser</Button>
                </div>
              )}
            </div>
          ))}
          <p className="text-xs text-muted" style={{ marginTop: 12 }}><Check size={12} style={{ display: 'inline' }} /> Après décision de l'administration : acceptée ou refusée.</p>
        </Card>
      </div>
    </>
  )
}
