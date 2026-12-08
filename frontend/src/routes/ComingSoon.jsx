import { useAuth } from '../context/auth'

/** Message provisoire affiché tant que la page d'un espace n'est pas encore développée. */
export default function ComingSoon({ title }) {
  const { user, logout } = useAuth()
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
      <div>
        <h1 style={{ fontSize: 26, marginBottom: 8 }}>{title}</h1>
        <p style={{ marginBottom: 20 }}>
          Cet espace est en cours de développement. Connecté en tant que {user?.firstName} {user?.lastName}.
        </p>
        <button type="button" onClick={logout} style={{ padding: '10px 18px', borderRadius: 10, border: '1px solid #334E68', cursor: 'pointer' }}>
          Se déconnecter
        </button>
      </div>
    </main>
  )
}
