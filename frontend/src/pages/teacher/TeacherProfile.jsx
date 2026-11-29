import { useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { enseignant, classes } from '../../data/teacherMock';
import './TeacherProfile.css';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const formDepuis = (p) => ({
  nom: p.nom,
  prenom: p.prenom,
  email: p.email,
  telephone: p.telephone,
});

function ReadOnlyField({ label, value, hint }) {
  return (
    <label className="tprofile__field">
      {label}
      <input value={value} readOnly />
      {hint && <span className="tprofile__hint">{hint}</span>}
    </label>
  );
}

function EditableField({ label, type = 'text', value, edition, onChange }) {
  return (
    <label className="tprofile__field">
      {label}
      <input type={type} value={value} readOnly={!edition} onChange={onChange} />
    </label>
  );
}

export default function TeacherProfile() {
  const [profil, setProfil] = useState(enseignant);
  const [edition, setEdition] = useState(false);
  const [form, setForm] = useState(formDepuis(enseignant));
  const [photo, setPhoto] = useState(null);
  const [erreur, setErreur] = useState('');
  const [succes, setSucces] = useState('');

  const initiales = `${profil.prenom[0]}${profil.nom[0]}`.toUpperCase();

  const handlePhoto = (e) => {
    const fichier = e.target.files[0];
    if (!fichier) return;
    setSucces('');
    if (!fichier.type.startsWith('image/')) return setErreur('Le fichier doit être une image.');
    if (fichier.size > 2 * 1024 * 1024) return setErreur('La photo ne doit pas dépasser 2 Mo.');
    setErreur('');
    setPhoto(URL.createObjectURL(fichier));
  };

  const commencerEdition = () => {
    setForm(formDepuis(profil));
    setErreur('');
    setSucces('');
    setEdition(true);
  };

  const annuler = () => {
    setEdition(false);
    setErreur('');
  };

  const enregistrer = (e) => {
    e.preventDefault();
    if (!form.nom.trim() || !form.prenom.trim()) return setErreur('Le nom et le prénom sont obligatoires.');
    if (!EMAIL_REGEX.test(form.email.trim())) return setErreur('Adresse email invalide.');
    if (form.telephone.replace(/\D/g, '').length < 8) return setErreur('Numéro de téléphone invalide.');
    setProfil({
      ...profil,
      nom: form.nom.trim(),
      prenom: form.prenom.trim(),
      email: form.email.trim(),
      telephone: form.telephone.trim(),
    });
    setEdition(false);
    setErreur('');
    setSucces('Profil mis à jour.');
  };

  return (
    <div>
      <section className="tprofile__card">
        <div className="tprofile__header">
          {photo ? (
            <img className="tprofile__avatar" src={photo} alt="Photo de profil" />
          ) : (
            <div className="tprofile__avatar">{initiales}</div>
          )}
          <div className="tprofile__identity">
            <h1>{profil.titre} {profil.prenom} {profil.nom}</h1>
            <p>{profil.departement} · {profil.matricule}</p>
            <div className="tprofile__photo-actions">
              <label className="tprofile__photo-btn">
                <Camera size={16} />
                {photo ? 'Changer la photo' : 'Ajouter une photo'}
                <input type="file" accept="image/*" onChange={handlePhoto} />
              </label>
              {photo && (
                <button className="tprofile__photo-btn" onClick={() => setPhoto(null)}>
                  <Trash2 size={16} /> Retirer
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <form className="tprofile__card" onSubmit={enregistrer}>
        <h2>Informations personnelles</h2>
        <div className="tprofile__grid">
          <ReadOnlyField label="Matricule" value={profil.matricule} hint="Non modifiable" />
          <ReadOnlyField label="Département" value={profil.departement} hint="Non modifiable" />

          <EditableField
            label="Nom"
            value={edition ? form.nom : profil.nom}
            edition={edition}
            onChange={(e) => setForm({ ...form, nom: e.target.value })}
          />
          <EditableField
            label="Prénom"
            value={edition ? form.prenom : profil.prenom}
            edition={edition}
            onChange={(e) => setForm({ ...form, prenom: e.target.value })}
          />
          <EditableField
            label="Email"
            type="email"
            value={edition ? form.email : profil.email}
            edition={edition}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <EditableField
            label="Téléphone"
            type="tel"
            value={edition ? form.telephone : profil.telephone}
            edition={edition}
            onChange={(e) => setForm({ ...form, telephone: e.target.value })}
          />
        </div>

        {erreur && <p className="tprofile__error">{erreur}</p>}
        {succes && <p className="tprofile__success">{succes}</p>}

        <div className="tprofile__actions">
          {edition ? (
            <>
              <button key="save" type="submit" className="tprofile__btn tprofile__btn--primary">
                Enregistrer
              </button>
              <button key="cancel" type="button" className="tprofile__btn tprofile__btn--ghost" onClick={annuler}>
                Annuler
              </button>
            </>
          ) : (
            <button key="edit" type="button" className="tprofile__btn tprofile__btn--primary" onClick={commencerEdition}>
              Modifier mes informations
            </button>
          )}
        </div>
      </form>

      <section className="tprofile__card">
        <h2>Mes classes</h2>
        <div className="tprofile__classes">
          {classes.map((c) => (
            <div key={c.id} className="tprofile__class">
              <div>
                <strong>{c.nom}</strong>
                <span> · {c.matiere}</span>
              </div>
              <span>{c.etudiants.length} élèves</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
