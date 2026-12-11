import { useSearchParams } from 'react-router-dom'

/** Enfant sélectionné, conservé dans l'adresse (?enfant=2). Un identifiant inconnu retombe sur le premier enfant. */
export function useChild(children) {
  const [params, setParams] = useSearchParams()
  const raw = params.get('enfant')
  const found = children.find((c) => c.id === Number(raw))
  const child = found || children[0]
  const select = (id) => { const next = new URLSearchParams(params); next.set('enfant', String(id)); setParams(next) }
  return { child, select, unknown: raw !== null && !found }
}
