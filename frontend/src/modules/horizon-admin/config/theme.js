/**
 * Jetons de couleur côté JavaScript (graphiques, PDF).
 * Les valeurs hexadécimales reflètent EXACTEMENT src/styles/theme.css.
 * Les composants React utilisent de préférence les variables CSS (var(--...)).
 */
export const palette = {
  blueHorizon: '#5B9BD5',
  softBlue: '#A9CFE8',
  white: '#FFFFFF',
  deepNavy: '#183B56',
  lightBlue: '#EAF4FB',
  paleBlue: '#F4F9FD',
  success: '#28A879',
  warning: '#E9A23B',
  error: '#DC5B64',
  neutral: '#718096',
  border: '#E4ECF3',
};

/** Équivalents "var(--...)" pour les attributs SVG (suivent le thème clair/sombre). */
export const cssVar = {
  brand: 'var(--blue-horizon)',
  soft: 'var(--soft-blue)',
  navy: 'var(--text)',
  success: 'var(--success)',
  warning: 'var(--warning)',
  error: 'var(--error)',
  neutral: 'var(--text-muted)',
  border: 'var(--border)',
  surface: 'var(--surface)',
};

export const statusMeta = {
  present: { label: 'Présent', tone: 'success', color: palette.success },
  absent: { label: 'Absent', tone: 'error', color: palette.error },
  late: { label: 'Retard', tone: 'warning', color: palette.warning },
};
