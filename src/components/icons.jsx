import { Zap, Droplets, Wifi, Armchair, Sparkles, Utensils, ShieldAlert, Wrench } from 'lucide-react';

const MAP = { electrical: Zap, plumbing: Droplets, network: Wifi, furniture: Armchair, cleaning: Sparkles, mess: Utensils, security: ShieldAlert, other: Wrench };
export function CategoryIcon({ id, size = 18 }) {
  const I = MAP[id] || Wrench;
  return <I size={size} />;
}
export function Logo({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="logo-svg">
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--accent2)" />
        </linearGradient>
      </defs>
      <path d="M32 3 58 18v28L32 61 6 46V18z" fill="rgb(var(--accent-rgb) / 0.08)" stroke="url(#lg)" strokeWidth="3" />
      <path d="M22 40 34 28m-3-9a8 8 0 0 0 9 10l-3 3 6 6-4 4-6-6-3 3A8 8 0 0 1 31 19z" fill="none" stroke="url(#lg)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
