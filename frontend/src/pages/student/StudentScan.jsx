import { useEffect, useRef, useState } from 'react'
import api from '../../services/api'

const STATUT_LABEL = { present: 'Présent', retard: 'En retard' }

/** Lit le contenu d'un QR : { seance_id, token }. */
function lireContenu(texte) {
  try {
    const data = JSON.parse(texte)
    if (data && data.seance_id && typeof data.token === 'string') return data
  } catch { /* contenu non JSON */ }
  return null
}

export default function StudentScan() {
  const videoRef = useRef(null)
  const [camera, setCamera] = useState(false)
  const [manual, setManual] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const supported = typeof window !== 'undefined' && 'BarcodeDetector' in window

  const envoyer = async (texte) => {
    const contenu = lireContenu(texte)
    if (!contenu) { setError("Ce QR code n'est pas un code de pointage Horizon Présence."); return }
    setBusy(true)
    setError(null)
    try {
      const { data } = await api.post('/presences/scan', { seance_id: contenu.seance_id, token: contenu.token })
      setResult(data)
      setCamera(false)
    } catch (e) {
      setError(e.response?.data?.message || 'Pointage impossible.')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (!camera) return undefined
    let stream
    let stopped = false
    const detector = new window.BarcodeDetector({ formats: ['qr_code'] })
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      .then((s) => {
        stream = s
        if (stopped) { s.getTracks().forEach((t) => t.stop()); return undefined }
        videoRef.current.srcObject = s
        return videoRef.current.play()
      })
      .then(async function scan() {
        while (!stopped && videoRef.current) {
          const codes = await detector.detect(videoRef.current).catch(() => [])
          if (codes.length) { await envoyer(codes[0].rawValue); return }
          await new Promise((r) => setTimeout(r, 400))
        }
      })
      .catch(() => { setError("Caméra indisponible. Collez le contenu du QR code ci-dessous."); setCamera(false) })
    return () => { stopped = true; stream?.getTracks().forEach((t) => t.stop()) }
  }, [camera])

  return (
    <>
      <h1 className="hp-page-title">Pointer ma présence</h1>
      <p className="hp-page-subtitle">Scannez le QR code affiché par votre enseignant pour enregistrer votre présence.</p>

      {result && (
        <div className="hp-panel">
          <h2 className="hp-panel-title">{result.message}</h2>
          {result.statut && <span className={`hp-badge hp-badge-${result.statut}`}>{STATUT_LABEL[result.statut] || result.statut}</span>}
        </div>
      )}
      {error && <div className="hp-error"><p>{error}</p></div>}

      <div className="hp-panel">
        <h2 className="hp-panel-title" style={{ marginBottom: 12 }}>Scanner avec la caméra</h2>
        {supported ? (
          <>
            {camera && <video ref={videoRef} muted playsInline style={{ width: '100%', maxWidth: 360, borderRadius: 12, marginBottom: 12 }} />}
            <button type="button" className="hp-btn hp-btn-primary" onClick={() => { setResult(null); setError(null); setCamera((c) => !c) }}>
              {camera ? 'Arrêter la caméra' : 'Activer la caméra'}
            </button>
          </>
        ) : (
          <p className="hp-empty-text">Ce navigateur ne sait pas lire les QR codes. Utilisez la saisie manuelle ci-dessous.</p>
        )}
      </div>

      <div className="hp-panel">
        <h2 className="hp-panel-title" style={{ marginBottom: 12 }}>Saisie manuelle</h2>
        <label className="hp-label" htmlFor="qr-manuel">Contenu du QR code</label>
        <textarea id="qr-manuel" className="hp-input" rows={3} value={manual} onChange={(e) => setManual(e.target.value)} placeholder='{"seance_id":…,"token":"…"}' />
        <button type="button" className="hp-btn hp-btn-primary" disabled={busy || !manual.trim()} onClick={() => { setResult(null); envoyer(manual.trim()) }} style={{ marginTop: 12 }}>
          {busy ? 'Envoi...' : 'Valider ma présence'}
        </button>
      </div>
    </>
  )
}
