export const PLATFORM_STYLES = {
  YouTube: 'bg-red-500/10 text-red-600 ring-red-500/25 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-500/30',
  TikTok: 'bg-fuchsia-500/10 text-fuchsia-600 ring-fuchsia-500/25 dark:bg-fuchsia-500/15 dark:text-fuchsia-300 dark:ring-fuchsia-500/30',
  Instagram: 'bg-pink-500/10 text-pink-600 ring-pink-500/25 dark:bg-pink-500/15 dark:text-pink-300 dark:ring-pink-500/30',
  Facebook: 'bg-blue-500/10 text-blue-600 ring-blue-500/25 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/30',
  Other: 'bg-slate-500/10 text-slate-600 ring-slate-500/25 dark:bg-slate-500/15 dark:text-slate-300 dark:ring-slate-500/30',
};

export const DOT_COLORS = {
  YouTube: 'bg-red-500',
  TikTok: 'bg-fuchsia-400',
  Instagram: 'bg-pink-500',
  Facebook: 'bg-blue-500',
};

export function PlatformBadge({ name }) {
  const cls = PLATFORM_STYLES[name] || PLATFORM_STYLES.Other;
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ${cls}`}>
      {name}
    </span>
  );
}

export function Logo({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-label="FYTDownloader logo">
      <defs>
        <linearGradient id="fytg" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38BDF8" />
          <stop offset="1" stopColor="#818CF8" />
        </linearGradient>
      </defs>
      <rect x="3" y="3" width="26" height="20" rx="5" stroke="url(#fytg)" strokeWidth="2.4" />
      <path d="M13 9.5v8l7-4-7-4z" fill="url(#fytg)" />
      <path
        d="M16 23v5m0 0l-3-3m3 3l3-3"
        stroke="url(#fytg)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Button({ variant = 'primary', className = '', ...props }) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition disabled:pointer-events-none disabled:opacity-50';
  const variants = {
    primary: 'bg-gradient-to-r from-accent to-accent2 text-onAccent shadow-lg shadow-accent/20 hover:brightness-110',
    ghost: 'bg-panel text-ink ring-1 ring-line hover:bg-card',
    danger: 'bg-bad/10 text-bad ring-1 ring-bad/30 hover:bg-bad/20',
  };
  return <button className={`${base} ${variants[variant]} ${className}`} {...props} />;
}

export function formatDuration(seconds) {
  if (!seconds) return '';
  const s = Math.round(Number(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const p = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(sec)}` : `${m}:${p(sec)}`;
}
