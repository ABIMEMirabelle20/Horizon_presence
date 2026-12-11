import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Bell, Check, CircleCheck, Clock, RefreshCw, ScanLine, UserX } from 'lucide-react'
import { Avatar, Badge, Button, Card, ConfirmDialog, PageHeader, Segmented, Select, useToast } from '../../components/portal/ui'
import QrImage from '../../components/portal/QrImage'
import { useNow } from '../../components/portal/useNow'
import { cancelSession, closeSession, getManualCode, openSession, pollSession, regenerateSession } from '../../services/attendanceSession'
import { nextCourse } from '../../services/schedule'
import { emploiDuTemps, enregistrerAppel, getClasse } from '../../services/teacherService'

const STATUTS = [{ value: 'present', label: 'Présent', Icon: Check }, { value: 'retard', label: 'Retard', Icon: Clock }, { value: 'absent', label: 'Absent', Icon: UserX }]
const mmss = (ms) => { const t = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}` }
const dateLongue = () => new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

export default function TeacherAppel() {
  const toast = useToast()
  const [params] = useSearchParams()
  const now = useNow(1000)
  const [initial] = useState(() => {
    const asked = Number(params.get('cours'))
    if (params.get('cours') !== null && emploiDuTemps[asked]) return asked
    const next = nextCourse(emploiDuTemps, Date.now())
    return next ? emploiDuTemps.indexOf(next.slot) : 0
  })
  const [choice, setChoice] = useState(initial)
  const [appel, setAppel] = useState(null)
  const [statuts, setStatuts] = useState({})
  const [mode, setMode] = useState('qr')
  const [confirm, setConfirm] = useState(false)
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [scans, setScans] = useState({}) // présences validées par les élèves (QR code ou code à 6 chiffres)
  const manualIds = useRef(new Set()) // élèves cochés à la main : un scan ne remplace pas le choix de l'enseignant
  const openId = useRef(null)

  // Quitter la page annule l'appel encore ouvert (comme avant la clôture).
  useEffect(() => () => { if (openId.current) cancelSession(openId.current).catch(() => {}) }, [])

  // Suivi en direct des scans des élèves pendant l'appel.
  const appelId = appel?.id
  useEffect(() => {
    if (!appelId) return undefined
    let stop = false
    const tick = () => pollSession(appelId).then((r) => {
      if (stop) return
      setScans(r.scans)
      setStatuts((p) => { const n = { ...p }; Object.entries(r.scans).forEach(([id, s]) => { if (!manualIds.current.has(Number(id))) n[id] = s }); return n })
    }).catch(() => {})
    tick()
    const timer = setInterval(tick, 3000)
    return () => { stop = true; clearInterval(timer) }
  }, [appelId])

  const classe = appel ? getClasse(appel.classeId) : null

  const open = async () => {
    const c = emploiDuTemps[choice]
    setBusy(true)
    try {
      const session = await openSession(c.slotId)
      openId.current = session.id
      manualIds.current = new Set()
      setAppel({ id: session.id, classeId: c.classeId, jour: c.jour, creneau: c.creneau, salle: c.salle, session })
      setStatuts({}); setScans({}); setMode('qr'); setResult(null)
    } catch (e) { toast.error("Impossible d'ouvrir l'appel", e.message) } finally { setBusy(false) }
  }
  const regenerate = async () => {
    try { const session = await regenerateSession(appel.id); setAppel({ ...appel, session }) } catch (e) { toast.error('Régénération impossible', e.message) }
  }
  const mark = (id, s) => { manualIds.current.add(id); setStatuts((p) => { const n = { ...p }; if (n[id] === s) delete n[id]; else n[id] = s; return n }) }
  const markAll = () => setStatuts((p) => { const n = { ...p }; classe.etudiants.forEach((e) => { if (!n[e.id]) { n[e.id] = 'present'; manualIds.current.add(e.id) } }); return n })
  const cancel = async () => {
    const id = appel.id
    openId.current = null
    setAppel(null); setStatuts({}); setConfirm(false)
    try { await cancelSession(id) } catch (e) { toast.error('Annulation incomplète', e.message) }
  }

  const counts = { present: 0, retard: 0, absent: 0 }
  if (classe) classe.etudiants.forEach((e) => { if (statuts[e.id]) counts[statuts[e.id]] += 1 })
  const rest = classe ? classe.etudiants.length - counts.present - counts.retard - counts.absent : 0

  const close = async () => {
    setBusy(true)
    try {
      const { appel: saved } = await closeSession(appel.id, statuts)
      openId.current = null
      enregistrerAppel(saved)
      const { absents, retards } = saved
      setResult({ classe: classe.nom, matiere: classe.matiere, creneau: appel.creneau, presents: classe.etudiants.length - absents.length - retards.length, retards: retards.length, absents: absents.length, notified: classe.etudiants.filter((e) => absents.includes(e.id)) })
      setAppel(null); setStatuts({}); setConfirm(false)
      toast.success('Appel clôturé', `${classe.matiere} · ${classe.nom}`)
    } catch (e) {
      setConfirm(false)
      toast.error('Clôture impossible', e.message)
    } finally { setBusy(false) }
  }
  const requestClose = () => (rest > 0 ? setConfirm(true) : close())

  if (result) {
    return (
      <>
        <PageHeader title="Faire l'appel" />
        <Card>
          <div className="pt-success">
            <span className="pt-success__icon"><CircleCheck size={46} /></span>
            <h2>Appel clôturé</h2>
            <p className="text-muted">{result.matiere} · {result.classe} · {result.creneau}</p>
            <div className="pt-counters" style={{ justifyContent: 'center', marginTop: 8 }}>
              <Badge tone="success">{result.presents} présents</Badge><Badge tone="warning">{result.retards} retards</Badge><Badge tone="error">{result.absents} absents</Badge>
            </div>
            {result.notified.length > 0 && <div className="info-box row" style={{ marginTop: 14, textAlign: 'left' }}><Bell size={18} /><span>Les parents de {result.notified.map((e) => `${e.prenom} ${e.nom}`).join(', ')} ont été prévenus.</span></div>}
            <div className="row row--wrap" style={{ marginTop: 14, justifyContent: 'center' }}>
              <Button onClick={() => setResult(null)}>Nouvel appel</Button>
              <Link className="btn btn--secondary" to="/teacher/rapports">Voir les rapports</Link>
            </div>
          </div>
        </Card>
      </>
    )
  }

  if (!appel) {
    return (
      <>
        <PageHeader title="Faire l'appel" subtitle="Ouvrez la liste de présence d'un de vos cours." />
        <Card title="Ouvrir une liste de présence" style={{ maxWidth: 640 }}>
          <div className="stack">
            <Select label="Cours concerné" value={choice} onChange={(e) => setChoice(Number(e.target.value))}
              options={emploiDuTemps.map((c, i) => { const cl = getClasse(c.classeId); return { value: i, label: `${c.jour} · ${c.creneau} · ${cl.nom} · ${cl.matiere}` } })} />
            <p className="text-sm text-muted">Date de l'appel : {dateLongue()}</p>
            <div><Button onClick={open} loading={busy} disabled={emploiDuTemps.length === 0}>Ouvrir l'appel</Button></div>
          </div>
        </Card>
      </>
    )
  }

  const remaining = appel.session.finValidite - now
  const expired = remaining <= 0
  const manual = getManualCode(appel.session, now)
  return (
    <>
      <PageHeader title="Faire l'appel" subtitle="Ne quittez pas cette page avant de clôturer l'appel." />
      <Card>
        <div className="row row--between row--wrap" style={{ gap: 14 }}>
          <div><h2 style={{ fontSize: 22 }}>{classe.matiere}</h2><p className="text-muted">{classe.nom} · {appel.jour} {appel.creneau} · {appel.salle}</p></div>
          <div className="pt-counters"><Badge tone="success">{counts.present} présents</Badge><Badge tone="warning">{counts.retard} retards</Badge><Badge tone="error">{counts.absent} absents</Badge><Badge tone="neutral">{rest} non marqués</Badge></div>
        </div>
      </Card>

      <Card style={{ marginTop: 18 }}>
        <Segmented value={mode} onChange={setMode} options={[{ value: 'qr', label: 'QR code' }, { value: 'liste', label: 'Liste à cocher' }]} />
        <div style={{ marginTop: 20 }}>
          {mode === 'qr' ? (
            <div className="pt-split">
              {expired ? <div className="pt-placeholder" style={{ width: 216, height: 216 }}>QR code expiré</div> : <QrImage value={appel.session.token} size={216} />}
              <div className="stack stack--sm">
                <span className={`pt-timer ${expired ? 'is-expired' : ''}`} style={{ alignSelf: 'flex-start' }}><Clock size={15} />{expired ? 'Session expirée' : `Valide encore ${mmss(remaining)}`}</span>
                {expired ? <div><Button icon={RefreshCw} onClick={regenerate}>Régénérer le QR code</Button></div> : (
                  <>
                    <p className="text-muted">Les élèves scannent ce QR code depuis leur espace (menu « Scanner »), ou saisissent le code à 6 chiffres :</p>
                    <div className="pt-code">{manual.code}</div>
                    <p className="text-xs text-muted">Le code change toutes les 40 s · prochain changement dans {mmss(manual.expireDans)}</p>
                  </>
                )}
                <div className="info-box text-sm row"><ScanLine size={17} /><span className="grow"><strong>{Object.keys(scans).length}</strong> élève{Object.keys(scans).length > 1 ? 's ont' : ' a'} validé sa présence depuis son espace (mise à jour automatique).</span></div>
              </div>
            </div>
          ) : <p className="text-muted">Cochez le statut de chaque élève dans la liste ci-dessous. Un élève non marqué est compté absent à la clôture.</p>}
        </div>
      </Card>

      <Card style={{ marginTop: 18 }} title={`Liste de présence · ${classe.nom}`} actions={<Button size="sm" variant="secondary" disabled={rest === 0} onClick={markAll}>Tout marquer présent</Button>}>
        <div className="pt-roll">
          {[...classe.etudiants].sort((a, b) => a.nom.localeCompare(b.nom)).map((e) => (
            <div key={e.id} className={`pt-roll__row ${statuts[e.id] ? `is-${statuts[e.id]}` : ''}`}>
              <div className="pt-roll__who"><Avatar name={`${e.prenom} ${e.nom}`} size="sm" /><span className="grow"><span className="fw-700 truncate" style={{ display: 'block' }}>{e.nom} {e.prenom}</span><span className="text-xs text-muted">{e.matricule}</span></span></div>
              <div className="pt-status" role="group" aria-label={`Statut de ${e.prenom} ${e.nom}`}>
                {STATUTS.map(({ value, label, Icon }) => (
                  <button key={value} type="button" data-v={value} aria-pressed={statuts[e.id] === value} className={statuts[e.id] === value ? 'is-on' : ''} onClick={() => mark(e.id, value)}><Icon size={15} />{label}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="row row--wrap" style={{ marginTop: 20 }}>
          <Button icon={Check} loading={busy} onClick={requestClose}>Clôturer l'appel</Button>
          <Button variant="secondary" onClick={cancel}>Annuler l'appel</Button>
        </div>
      </Card>

      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} onConfirm={close} tone="info" confirmLabel="Clôturer quand même" title="Élèves non marqués"
        message={`${rest} élève${rest > 1 ? 's' : ''} non marqué${rest > 1 ? 's' : ''} ser${rest > 1 ? 'ont' : 'a'} compté${rest > 1 ? 's' : ''} absent${rest > 1 ? 's' : ''}. Clôturer l'appel ?`} />
    </>
  )
}
