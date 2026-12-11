import api from './api'
import { createStore } from './mockStore'

/** Notifications de l'utilisateur connecté (espaces Élèves et Parents) : { id, type, title, message, date, read }. */
export function createNotificationStore() {
  const store = createStore([])
  const fromApi = (n) => ({ id: n.id, type: n.type, title: n.title, message: n.message, date: (n.date || n.createdAt || '').slice(0, 19), read: n.read })
  store.load = (list) => store.set(list.map(fromApi))
  store.refresh = async () => store.load(await api.get('/notifications'))
  store.setRead = async (id, read) => {
    store.set((cur) => cur.map((n) => (n.id === id ? { ...n, read } : n)))
    await api.patch(`/notifications/${id}`, { read })
  }
  store.readAll = async () => {
    store.set((cur) => cur.map((n) => ({ ...n, read: true })))
    await api.post('/notifications/read-all')
  }
  return store
}
