import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { CircleCheck, KeyRound, Lock, Mail, TriangleAlert } from 'lucide-react';
import { Button, Checkbox, Input, LoginIllustration, LogoMark, Modal } from '../../components/ui';
import { useAuth } from '../../context/hooks';
import { useToast } from '../../context/hooks';
import { useForm } from '../../hooks/useForm';
import { DEMO_CREDENTIALS, requestPasswordReset } from '../../services/authService';
import { adminPath, moduleConfig } from '../../config/moduleConfig';

const validate = (v) => {
  const e = {};
  if (!v.email.trim()) e.email = "L'adresse e-mail est obligatoire.";
  else if (!/^\S+@\S+\.\S+$/.test(v.email)) e.email = 'Saisir une adresse e-mail valide.';
  if (!v.password) e.password = 'Le mot de passe est obligatoire.';
  else if (v.password.length < 6) e.password = 'Le mot de passe contient au moins 6 caractères.';
  return e;
};

/**
 * Page de connexion partagée.
 *  - redirectTo(user, from) : renvoie l'adresse où envoyer l'utilisateur après connexion (par rôle). Défaut : tableau de bord admin.
 *  - showDemoCredentials : affiche le bloc « identifiants de démonstration » (à désactiver avec un vrai backend).
 *  - demoAccounts : [{ label, email, password }] comptes de test proposés (un clic remplit le formulaire). Défaut : le compte administrateur du module.
 */
export default function Login({ redirectTo, showDemoCredentials = true, demoAccounts }) {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const form = useForm({ email: '', password: '', remember: true });
  const [success, setSuccess] = useState(false);
  const [forgot, setForgot] = useState(false);
  const reset = useForm({ email: '' });
  const [resetDone, setResetDone] = useState(false);

  const onSubmit = form.submit(async (values) => {
    const errs = validate(values);
    if (Object.keys(errs).length) { const err = new Error('Veuillez corriger les champs indiqués.'); err.fieldErrors = errs; throw err; }
    const session = await login(values);
    return session || true;
  }, {
    onSuccess: (session) => {
      setSuccess(true);
      toast.success('Connexion réussie', 'Bienvenue sur Horizon Présence.');
      const user = session && typeof session === 'object' ? (session.user || session) : null;
      const from = location.state?.from;
      const target = redirectTo
        ? redirectTo(user, from)
        : (from?.pathname?.startsWith(moduleConfig.base) ? from.pathname : adminPath('/dashboard'));
      setTimeout(() => navigate(target, { replace: true }), 650);
    },
  });

  return (
    <div className="login">
      <Motion.section className="login__hero" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
        <div className="login__orb login__orb--1" /><div className="login__orb login__orb--2" />
        <div className="login__brand">
          <LogoMark size={64} cap="#183B56" body="#5B9BD5" tassel="#E9A23B" />
          <h1>Horizon<br />Présence</h1>
          <p>Une école connectée,<br />une présence maîtrisée.</p>
        </div>
        <Motion.div className="login__art" animate={{ y: [0, -8, 0] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}><LoginIllustration /></Motion.div>
      </Motion.section>

      <section className="login__panel">
        <Motion.div className="login__card" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}>
          <div className="login__mobile-brand"><LogoMark size={36} cap="#183B56" body="#5B9BD5" tassel="#E9A23B" /><strong>Horizon Présence</strong></div>
          <h2 className="login__title">Connexion</h2>
          <p className="text-muted" style={{ marginBottom: 24 }}>Accédez à votre espace.</p>

          <AnimatePresence mode="wait">
            {form.formError && (
              <Motion.div key="err" role="alert" className="login__alert login__alert--error" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                <TriangleAlert size={18} /><span>{form.formError}</span>
              </Motion.div>
            )}
            {success && (
              <Motion.div key="ok" role="status" className="login__alert login__alert--success" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
                <CircleCheck size={18} /><span>Connexion réussie, redirection en cours...</span>
              </Motion.div>
            )}
          </AnimatePresence>

          <form className="stack" onSubmit={onSubmit} noValidate>
            <Input label="Adresse e-mail" type="email" icon={Mail} placeholder="exemple@email.com" autoComplete="email" {...form.bind('email')} />
            <Input label="Mot de passe" type="password" icon={Lock} placeholder="Votre mot de passe" autoComplete="current-password" {...form.bind('password')} />
            <div className="row row--between row--wrap">
              <Checkbox label="Se souvenir de moi" checked={form.values.remember} onChange={(e) => form.set('remember', e.target.checked)} />
              <button type="button" className="login__link" onClick={() => { setResetDone(false); reset.reset({ email: form.values.email }); setForgot(true); }}>Mot de passe oublié ?</button>
            </div>
            <Button type="submit" block loading={form.submitting} disabled={success}>Se connecter</Button>
          </form>

          {showDemoCredentials && (
            <div className="login__demo">
              <div className="row" style={{ gap: 10 }}><KeyRound size={18} /><strong>Comptes de démonstration</strong></div>
              <p className="text-sm text-muted" style={{ margin: '6px 0 10px' }}>Comptes créés par le jeu de démonstration de l'API. Un clic remplit le formulaire.</p>
              <div className="login__accounts">
                {(demoAccounts || [{ label: 'Administrateur', email: DEMO_CREDENTIALS.email, password: DEMO_CREDENTIALS.password }]).map((acc) => (
                  <button key={acc.email} type="button" className="login__account"
                    onClick={() => { form.setValues((v) => ({ ...v, email: acc.email, password: acc.password })); form.setErrors({}); form.setFormError(''); }}>
                    <strong>{acc.label}</strong><span>{acc.email}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </Motion.div>
      </section>

      <Modal open={forgot} onClose={() => setForgot(false)} size="sm" title="Mot de passe oublié" subtitle="Saisir l'adresse e-mail du compte pour recevoir un lien de réinitialisation."
        footer={resetDone ? <Button onClick={() => setForgot(false)}>Fermer</Button> : <><Button variant="secondary" onClick={() => setForgot(false)}>Annuler</Button>
          <Button loading={reset.submitting} onClick={reset.submit(async (v) => { await requestPasswordReset(v.email); return true; }, { onSuccess: () => setResetDone(true) })}>Envoyer le lien</Button></>}>
        {resetDone ? (
          <div className="info-box info-box--success"><strong>Demande enregistrée.</strong><p className="text-sm" style={{ marginTop: 6 }}>L'envoi d'e-mail n'est pas encore configuré : contactez l'administration de l'établissement pour obtenir un nouveau mot de passe ({reset.values.email}).</p></div>
        ) : (
          <Input label="Adresse e-mail" type="email" icon={Mail} placeholder="exemple@email.com" {...reset.bind('email')} />
        )}
      </Modal>
    </div>
  );
}
