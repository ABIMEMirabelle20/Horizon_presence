import { useCallback, useEffect, useState } from 'react'
import QRCode from 'qrcode'
import api from '../services/api'

/**
 * QR code de pointage d'une séance ouverte. Le serveur génère un jeton à durée limitée :
 * le QR est renouvelé automatiquement à l'expiration, ou à la demande.
 */
export default function QrPanel({ seanceId }) {
  const [qr, setQr] = useState(null)
  const [image, setImage] = useState(null)
  const [error, setError] = useState(null)
  const [secondsLeft, setSecondsLeft] = useState(null)

  const renew = useCallback(async () => {
    try {
      const { data } = await api.post(`/seances/${seanceId}/qr`)
      setImage(await QRCode.toDataURL(data.contenu, { width: 240, margin: 1 }))
      setQr(data)
      setError(null)
    } catch (e) {
      setError(e.response?.data?.message || 'QR code indisponible.')
    }
  }, [seanceId])

  // eslint-disable-next-line react-hooks/set-state-in-effect -- génération du QR au montage (setState après l'appel réseau)
  useEffect(() => { renew() }, [renew])

  useEffect(() => {
    if (!qr) return undefined
    const expire = new Date(qr.expire_le).getTime()
    const tick = () => {
      const left = Math.max(0, Math.round((expire - Date.now()) / 1000))
      setSecondsLeft(left)
      if (left === 0) renew()
    }
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [qr, renew])

  const format = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

  return (
    <div className="hp-panel" style={{ textAlign: 'center' }}>
      <h2 className="hp-panel-title" style={{ marginBottom: 12 }}>QR code de pointage</h2>
      {error && <p className="hp-error-text">{error}</p>}
      {image && <img src={image} alt="QR code de la séance à scanner par les élèves" width={240} height={240} />}
      {secondsLeft != null && <p className="hp-page-subtitle" style={{ marginTop: 8 }}>Valable encore {format(secondsLeft)}</p>}
      <button type="button" className="hp-btn hp-btn-primary" onClick={renew} style={{ marginTop: 8 }}>Nouveau QR code</button>
    </div>
  )
}
