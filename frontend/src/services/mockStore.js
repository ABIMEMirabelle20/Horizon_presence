import { useSyncExternalStore } from 'react'

/**
 * Petit magasin réactif en mémoire, partagé par les pages d'un espace.
 * Les services (studentService, teacherService, parentService) le remplissent avec les données de l'API
 * et le mettent à jour après chaque écriture réussie.
 */
export function createStore(initial) {
  let cache = initial
  const listeners = new Set()
  const emit = () => listeners.forEach((l) => l())
  return {
    get: () => cache,
    set(next) {
      cache = typeof next === 'function' ? next(cache) : next
      emit()
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
  }
}

export const useStore = (store) => useSyncExternalStore(store.subscribe, store.get)
