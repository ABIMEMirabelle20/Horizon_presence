import { Card } from '../../components/portal/ui'
import ProfilePage from '../../components/portal/ProfilePage'
import { useAuth } from '../../context/auth'
import { baseProfile } from '../../services/studentService'

const age = (iso) => {
  if (!iso) return null
  const b = new Date(iso); const t = new Date()
  let a = t.getFullYear() - b.getFullYear()
  if (t.getMonth() < b.getMonth() || (t.getMonth() === b.getMonth() && t.getDate() < b.getDate())) a -= 1
  return a
}

export default function StudentProfile() {
  const { user, updateUser } = useAuth()
  const profile = { nom: user.lastName, prenom: user.firstName, email: user.email, telephone: user.phone || baseProfile.telephone || '' }
  return (
    <ProfilePage name={`${user.firstName} ${user.lastName}`} subtitle={`${baseProfile.niveau} · ${baseProfile.filiere}`} badge={baseProfile.matricule} profile={profile}
      onSave={(v) => updateUser({ firstName: v.prenom, lastName: v.nom, email: v.email, phone: v.telephone })}
      editable={[{ name: 'nom', label: 'Nom', required: true }, { name: 'prenom', label: 'Prénom', required: true }, { name: 'email', label: 'E-mail', type: 'email', required: true }, { name: 'telephone', label: 'Téléphone', type: 'tel', required: true }]}
      readOnly={[['Matricule', baseProfile.matricule], ["Niveau d'études", baseProfile.niveau], ['Filière', baseProfile.filiere], ['Âge', baseProfile.dateNaissance ? `${age(baseProfile.dateNaissance)} ans` : '-']]}>
      <Card title="Parents / tuteurs">
        <div className="stack stack--sm">
          {baseProfile.parents.map((p) => (
            <div key={p.id} className="list-row list-row--static">
              <span className="grow"><span className="fw-700" style={{ display: 'block' }}>{p.nom}</span><span className="text-sm text-muted">{p.lien}</span></span>
              <span className="text-sm">{p.telephone}</span>
            </div>
          ))}
        </div>
      </Card>
    </ProfilePage>
  )
}
