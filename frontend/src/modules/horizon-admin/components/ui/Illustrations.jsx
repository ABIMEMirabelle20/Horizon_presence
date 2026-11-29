/** Logo et illustrations vectorielles originales (aucune image externe). */
export function LogoMark({ size = 28, cap = '#A9CFE8', body = '#5B9BD5', tassel = '#A9CFE8' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M24 7 3 18l21 11 21-11z" fill={cap} />
      <path d="M12 25v9c0 3 5.4 6 12 6s12-3 12-6v-9l-12 6z" fill={body} />
      <path d="M43 19v12" stroke={tassel} strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="43" cy="33" r="2.4" fill={tassel} />
    </svg>
  );
}

export function LoginIllustration() {
  return (
    <svg viewBox="0 0 420 300" fill="none" role="img" aria-label="Pile de livres et toque universitaire">
      <ellipse cx="210" cy="272" rx="150" ry="16" fill="#183B56" opacity=".08" />
      <path d="M0 250c60-30 120-20 190-4s150 18 230-26v80H0z" fill="#A9CFE8" opacity=".55" />
      <path d="M0 270c80-24 150-10 230 2s130 4 190-18v46H0z" fill="#5B9BD5" opacity=".35" />
      <rect x="92" y="212" width="236" height="34" rx="9" fill="#183B56" />
      <rect x="104" y="220" width="212" height="6" rx="3" fill="#A9CFE8" opacity=".5" />
      <rect x="106" y="178" width="212" height="34" rx="9" fill="#5B9BD5" />
      <rect x="120" y="186" width="184" height="6" rx="3" fill="#EAF4FB" opacity=".6" />
      <rect x="124" y="146" width="178" height="32" rx="9" fill="#2F6C9F" />
      <rect x="138" y="154" width="150" height="6" rx="3" fill="#A9CFE8" opacity=".6" />
      <path d="M212 54 108 104l104 50 104-50z" fill="#183B56" />
      <path d="M150 124v36c0 14 28 26 62 26s62-12 62-26v-36l-62 28z" fill="#2F6C9F" />
      <path d="M212 104 108 104" stroke="#5B9BD5" strokeWidth="2" opacity=".5" />
      <path d="M316 104v52" stroke="#E9A23B" strokeWidth="4" strokeLinecap="round" />
      <circle cx="316" cy="162" r="7" fill="#E9A23B" />
      <rect x="311" y="162" width="10" height="26" rx="5" fill="#E9A23B" />
    </svg>
  );
}

export function EmptyArt() {
  return (
    <svg viewBox="0 0 160 120" fill="none" className="empty__art" aria-hidden="true">
      <ellipse cx="80" cy="106" rx="56" ry="8" fill="#183B56" opacity=".07" />
      <rect x="30" y="28" width="100" height="70" rx="12" fill="#EAF4FB" stroke="#A9CFE8" strokeWidth="2" />
      <rect x="44" y="44" width="48" height="7" rx="3.5" fill="#A9CFE8" />
      <rect x="44" y="58" width="72" height="7" rx="3.5" fill="#CFE4F3" />
      <rect x="44" y="72" width="36" height="7" rx="3.5" fill="#CFE4F3" />
      <circle cx="120" cy="30" r="16" fill="#5B9BD5" />
      <path d="M113 30h14M120 23v14" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".0" />
      <path d="m113 30 5 5 9-10" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
