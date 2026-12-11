import ProfilePage from '../../components/portal/ProfilePage'
import { useAuth } from '../../context/auth'
import { baseProfile } from '../../services/parentService'

export default function MonProfil() {
  const { user, updateUser } = useAuth()
  const profile = { nom: user.lastName, prenom: user.firstName, email: user.email, telephone: user.phone || baseProfile.phone, adresse: user.address || baseProfile.address }
  return (
    <ProfilePage name={`${user.firstName} ${user.lastName}`} subtitle="Parent d'élèves" badge={`Membre depuis le ${baseProfile.memberSince}`} profile={profile}
      onSave={(v) => updateUser({ firstName: v.prenom, lastName: v.nom, email: v.email, phone: v.telephone, address: v.adresse })}
      editable={[{ name: 'nom', label: 'Nom', required: true }, { name: 'prenom', label: 'Prénom', required: true }, { name: 'email', label: 'E-mail', type: 'email', required: true }, { name: 'telephone', label: 'Téléphone', type: 'tel', required: true }, { name: 'adresse', label: 'Adresse' }]}
      readOnly={[['Dernière connexion', baseProfile.lastLogin]]} />
  )
}
