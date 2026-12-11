import { useEffect, useState } from 'react'

/** Horloge réactive (ms) : se met à jour toutes les `every` ms. */
export function useNow(every = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), every)
    return () => clearInterval(id)
  }, [every])
  return now
}
