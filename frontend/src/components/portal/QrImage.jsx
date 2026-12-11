import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

/** QR code généré localement (bibliothèque « qrcode », déjà présente dans le projet). */
export default function QrImage({ value, size = 200, label = 'QR code de présence' }) {
  const [state, setState] = useState({ value: null, src: '' })
  useEffect(() => {
    let alive = true
    QRCode.toDataURL(value, { width: size * 2, margin: 1, color: { dark: '#183B56', light: '#FFFFFF' } })
      .then((src) => { if (alive) setState({ value, src }) })
      .catch(() => { if (alive) setState({ value, src: '' }) })
    return () => { alive = false }
  }, [value, size])
  const ready = state.value === value && state.src
  return ready
    ? <img className="pt-qr" src={state.src} width={size} height={size} alt={label} />
    : <div className="pt-qr pt-qr--loading" style={{ width: size, height: size }} aria-hidden="true" />
}
