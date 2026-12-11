import { Card } from '../../components/portal/ui'
import ProfilePage from '../../components/portal/ProfilePage'
import { useAuth } from '../../context/auth'
import { baseProfile, classes } from '../../services/teacherService'

export default function TeacherProfile() {
  const { user, updateUser } = useAuth()
  const profile = { nom: user.lastName, prenom: user.firstName, email: user.email, telephone: user.phone || baseProfile.telephone }
  return (
    <ProfilePage name={`${user.firstName} ${user.lastName}`} subtitle={baseProfile.departement} badge={baseProfile.matricule} profile={profile}
      onSave={(v) => updateUser({ firstName: v.prenom, lastName: v.nom, email: v.email, phone: v.telephone })}
      editable={[{ name: 'nom', label: 'Nom', required: true }, { name: 'prenom', label: 'Prénom', required: true }, { name: 'email', label: 'E-mail', type: 'email', required: true }, { name: 'telephone', label: 'Téléphone', type: 'tel', required: true }]}
      readOnly={[['Matricule', baseProfile.matricule], ['Département', baseProfile.departement]]}>
      <Card title="Mes classes">
        <div className="stack stack--sm">
          {classes.map((c) => (
            <div key={c.id} className="list-row list-row--static">
              <span className="grow"><span className="fw-700" style={{ display: 'block' }}>{c.nom}</span><span className="text-sm text-muted">{c.matiere}</span></span>
              <span className="text-sm">{c.etudiants.length} élèves</span>
            </div>
          ))}
        </div>
      </Card>
    </ProfilePage>
  )
}
