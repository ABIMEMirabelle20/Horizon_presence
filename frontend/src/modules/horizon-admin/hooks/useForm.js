import { useState } from 'react';

/** Petit gestionnaire de formulaire : valeurs, erreurs par champ (chemins "a.b" acceptés), soumission asynchrone. */
export function useForm(initial) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const set = (name, value) => {
    setValues((v) => {
      if (!name.includes('.')) return { ...v, [name]: value };
      const [a, b] = name.split('.');
      return { ...v, [a]: { ...v[a], [b]: value } };
    });
    setErrors((e) => (e[name] ? { ...e, [name]: undefined } : e));
  };
  const get = (name) => (name.includes('.') ? name.split('.').reduce((o, k) => o?.[k], values) : values[name]);
  const bind = (name) => ({
    name,
    value: get(name) ?? '',
    onChange: (e) => set(name, e.target.type === 'checkbox' ? e.target.checked : e.target.value),
    error: errors[name],
  });
  const reset = (next = initial) => { setValues(next); setErrors({}); setFormError(''); };

  const submit = (fn, { onSuccess, onError } = {}) => async (e) => {
    e?.preventDefault();
    setSubmitting(true); setFormError('');
    try {
      const result = await fn(values);
      onSuccess?.(result);
    } catch (err) {
      setErrors(err.fieldErrors || {});
      if (!err.fieldErrors || !Object.keys(err.fieldErrors).filter((k) => k !== 'conflicts').length) setFormError(err.message || 'Une erreur est survenue.');
      onError?.(err);
    } finally { setSubmitting(false); }
  };
  return { values, set, bind, errors, setErrors, submitting, formError, setFormError, submit, reset, setValues };
}
