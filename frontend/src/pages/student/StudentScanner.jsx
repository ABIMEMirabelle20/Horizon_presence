import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, CameraOff, Check, CircleCheck, CircleX, Clock, MapPin, RefreshCw, User } from 'lucide-react'
import { Badge, Button, Card, EmptyState, Input, PageHeader, Segmented, useToast } from '../../components/portal/ui'
import { useNow } from '../../components/portal/useNow'
import { fetchActiveSession, verifyPresence } from '../../services/attendanceSession'

const READER_ID = 'qr-reader'

const mmss = (ms) => {
  const total = Math.max(0, Math.ceil(ms / 1000))
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

export default function StudentScanner() {
  const toast = useToast()
  const now = useNow(1000)
  const [session, setSession] = useState(null) // séance ouverte par l'enseignant pour ma classe (API)
  const [checking, setChecking] = useState(true)
  const [mode, setMode] = useState('qr')
  const [cameraOn, setCameraOn] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const busy = useRef(false)
  const handleRef = useRef(null)

  const refresh = useCallback(() => fetchActiveSession()
    .then((s) => setSession((cur) => (cur && s && cur.id === s.id && cur.debut === s.debut ? { ...cur, done: cur.done || s.done } : s)))
    .catch(() => {})
    .finally(() => setChecking(false)), [])

  // Recherche de la séance ouverte, puis vérification régulière (ouverture, régénération ou clôture par l'enseignant).
  useEffect(() => {
    refresh()
    const timer = setInterval(refresh, 5000)
    return () => clearInterval(timer)
  }, [refresh])

  const done = Boolean(session?.done)
  const remaining = session ? session.finValidite - now : 0
  const expired = remaining <= 0

  const handle = async (type, value) => {
    if (busy.current) return
    busy.current = true
    setLoading(true)
    const res = await verifyPresence({ type, value })
    if (res.ok) {
      setSession((s) => (s ? { ...s, done: true } : s))
      toast.success('Présence enregistrée', `${session?.matiere ?? ''} · ${session?.creneau ?? ''}`)
    }
    setResult(res)
    setLoading(false)
    busy.current = false
  }
  useEffect(() => { handleRef.current = handle })

  // Caméra : bibliothèque chargée à la demande, arrêtée dès que le composant se ferme.
  useEffect(() => {
    if (!cameraOn) return undefined
    let scanner = null
    let started = false
    let cancelled = false
    import('html5-qrcode')
      .then(({ Html5Qrcode }) => {
        if (cancelled) return null
        scanner = new Html5Qrcode(READER_ID)
        return scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 220, height: 220 } },
          (text) => { if (!busy.current) { setCameraOn(false); handleRef.current('qr', text) } }, () => {})
          .then(() => { started = true; if (cancelled) scanner.stop().then(() => scanner.clear()).catch(() => {}) })
      })
      .catch(() => {
        if (cancelled) return
        setCameraError("Impossible d'accéder à la caméra. Vérifiez l'autorisation du navigateur ou utilisez le code à 6 chiffres.")
        setCameraOn(false)
      })
    return () => { cancelled = true; if (scanner && started) scanner.stop().then(() => scanner.clear()).catch(() => {}) }
  }, [cameraOn])

  const changeMode = (m) => { setMode(m); setCameraOn(false); setResult(null); setCameraError('') }
  const submitCode = (e) => {
    e.preventDefault()
    if (code.length !== 6) return setResult({ ok: false, message: 'Le code contient 6 chiffres.' })
    handle('code', code)
  }

  const header = <PageHeader title="Scanner ma présence" subtitle="Attestez votre présence au cours en scannant le QR code ou en saisissant le code de l'enseignant." />

  if (!session) {
    return (
      <>
        {header}
        <Card style={{ maxWidth: 640 }}>
          <EmptyState title={checking ? 'Recherche de la séance…' : 'Aucune séance ouverte'}
            text="Votre enseignant n'a pas encore ouvert l'appel pour votre classe. Cette page se met à jour automatiquement."
            action={<Button variant="secondary" icon={RefreshCw} onClick={refresh}>Actualiser</Button>} />
        </Card>
      </>
    )
  }

  return (
    <>
      {header}
      <div className="stack" style={{ maxWidth: 720 }}>
        <Card>
          <div className="row row--between row--wrap" style={{ gap: 14 }}>
            <div>
              <div className="row row--wrap" style={{ gap: 8 }}><h2 style={{ fontSize: 22 }}>{session.matiere}</h2><Badge tone="success" dot={false}>Séance de l'enseignant</Badge></div>
              <p className="text-muted row row--wrap" style={{ gap: 6, marginTop: 6 }}>
                <span className="row" style={{ gap: 5 }}><Clock size={14} />{session.creneau}</span><span className="row" style={{ gap: 5 }}><MapPin size={14} />{session.salle}</span><span className="row" style={{ gap: 5 }}><User size={14} />{session.enseignant}</span>
              </p>
            </div>
            <span className={`pt-timer ${expired ? 'is-expired' : ''}`}><Clock size={15} />{expired ? 'Session expirée' : `Valide encore ${mmss(remaining)}`}</span>
          </div>
        </Card>

        {done || result?.ok ? (
          <Card>
            <div className="pt-success">
              <span className="pt-success__icon"><CircleCheck size={46} /></span>
              <h2>Présence enregistrée</h2>
              <p className="text-muted">{session.matiere} · {session.creneau}</p>
              {result?.status === 'late' && <p className="text-sm text-muted">Arrivée notée en retard.</p>}
            </div>
          </Card>
        ) : (
          <Card>
            <Segmented value={mode} onChange={changeMode} options={[{ value: 'qr', label: 'Scanner un QR code' }, { value: 'code', label: 'Saisir un code' }]} />
            <div style={{ marginTop: 20 }}>
              {expired && <div className="info-box info-box--warning text-sm" style={{ marginBottom: 16 }}>Le QR code a expiré : demandez à l'enseignant de le régénérer.</div>}
              {mode === 'qr' ? (
                <div className="stack" style={{ alignItems: 'center' }}>
                  {cameraOn ? <div id={READER_ID} className="pt-reader" /> : (
                    <div className="pt-placeholder" style={{ width: '100%' }}><CameraOff size={34} /><p>La caméra est désactivée.</p></div>
                  )}
                  {cameraError && <div className="info-box info-box--error text-sm" role="alert">{cameraError}</div>}
                  {cameraOn
                    ? <Button variant="secondary" icon={CameraOff} onClick={() => setCameraOn(false)}>Arrêter la caméra</Button>
                    : <Button icon={Camera} disabled={expired || loading} onClick={() => { setResult(null); setCameraError(''); setCameraOn(true) }}>Activer la caméra</Button>}
                  {loading && <p className="text-muted">Vérification…</p>}
                </div>
              ) : (
                <form className="stack" onSubmit={submitCode} noValidate>
                  <p className="text-muted">Saisissez le code à 6 chiffres affiché par votre enseignant.</p>
                  <Input className="pt-code-wrap" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" aria-label="Code à 6 chiffres"
                    value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
                  <Button type="submit" icon={Check} loading={loading} disabled={expired}>Valider ma présence</Button>
                </form>
              )}
              {result && !result.ok && <div className="info-box info-box--error row" role="alert" style={{ marginTop: 16 }}><CircleX size={20} /><span>{result.message}</span></div>}
            </div>
          </Card>
        )}
      </div>
    </>
  )
}
