export const THEMES = [
  { id: 'nano', name: 'Nano Cyan', accent: '#22d3ee', accent2: '#3b82f6', bg0: '#030a12', bg1: '#071827', text: '#e6f4ff', muted: '#7f9bb5', mode: 'dark' },
  { id: 'quantum', name: 'Quantum Violet', accent: '#a78bfa', accent2: '#f472b6', bg0: '#08051a', bg1: '#150d33', text: '#f0eaff', muted: '#9a8fc0', mode: 'dark' },
  { id: 'plasma', name: 'Plasma Red', accent: '#fb7185', accent2: '#fb923c', bg0: '#12050a', bg1: '#2a0c16', text: '#ffeef0', muted: '#b88a92', mode: 'dark' },
  { id: 'cell', name: 'Bio Cell', accent: '#34d399', accent2: '#a3e635', bg0: '#030f0a', bg1: '#08241a', text: '#e8fff4', muted: '#7fb59c', mode: 'dark' },
  { id: 'solar', name: 'Solar Forge', accent: '#fbbf24', accent2: '#f97316', bg0: '#100b02', bg1: '#2a1c06', text: '#fff7e6', muted: '#bba073', mode: 'dark' },
  { id: 'lab', name: 'Lab White', accent: '#0284c7', accent2: '#6366f1', bg0: '#eaf2fa', bg1: '#f7fbff', text: '#0b1b2b', muted: '#5b7288', mode: 'light' },
];

export const FONTS = [
  { id: 'orbitron', name: 'Orbitron + Rajdhani', head: "'Orbitron', sans-serif", body: "'Rajdhani', sans-serif", boost: 1.08 },
  { id: 'exo', name: 'Exo 2', head: "'Exo 2', sans-serif", body: "'Exo 2', sans-serif", boost: 1 },
  { id: 'grotesk', name: 'Space Grotesk', head: "'Space Grotesk', sans-serif", body: "'Space Grotesk', sans-serif", boost: 1 },
  { id: 'inter', name: 'Inter (clean)', head: "'Inter', sans-serif", body: "'Inter', sans-serif", boost: 0.97 },
  { id: 'mono', name: 'JetBrains Mono', head: "'JetBrains Mono', monospace", body: "'JetBrains Mono', monospace", boost: 0.9 },
];

export const BACKGROUNDS = [
  { id: 'swarm', name: 'Nano Swarm', desc: 'Linked particles that follow your cursor' },
  { id: 'hex', name: 'Hex Lattice', desc: 'Reactive hexagon grid' },
  { id: 'aurora', name: 'Fluid Aurora', desc: 'Soft drifting colour fields' },
  { id: 'none', name: 'Plain', desc: 'No animation, lowest battery use' },
];

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function resolveTheme(settings) {
  const base = THEMES.find((t) => t.id === settings.theme) || THEMES[0];
  const accent = settings.customAccent || base.accent;
  const accent2 = settings.customAccent ? mix(settings.customAccent, base.accent2, 0.55) : base.accent2;
  return { ...base, accent, accent2 };
}

function mix(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const c = A.map((v, i) => Math.round(v * (1 - t) + B[i] * t));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}

export function applyTheme(settings) {
  const t = resolveTheme(settings);
  const f = FONTS.find((x) => x.id === settings.font) || FONTS[0];
  const r = document.documentElement;
  const rgb = (h) => hexToRgb(h).join(' ');
  const light = t.mode === 'light';
  const set = (k, v) => r.style.setProperty(k, v);
  set('--accent', t.accent);
  set('--accent2', t.accent2);
  set('--accent-rgb', rgb(t.accent));
  set('--accent2-rgb', rgb(t.accent2));
  set('--bg0', t.bg0);
  set('--bg1', t.bg1);
  set('--text', t.text);
  set('--muted', t.muted);
  set('--panel', light ? 'rgb(255 255 255 / 0.72)' : 'rgb(10 22 38 / 0.55)');
  set('--panel-solid', light ? '#ffffff' : t.bg1);
  set('--panel-hi', light ? 'rgb(255 255 255 / 0.95)' : 'rgb(20 40 66 / 0.7)');
  set('--border', light ? 'rgb(15 40 70 / 0.14)' : `rgb(${rgb(t.accent)} / 0.22)`);
  set('--shadow', light ? '0 10px 30px rgb(30 60 100 / 0.12)' : '0 10px 40px rgb(0 0 0 / 0.45)');
  set('--radius', `${settings.radius}px`);
  set('--blur', `${settings.blur}px`);
  set('--font-head', f.head);
  set('--font-body', f.body);
  set('--fs', `${(settings.fontScale / 100) * f.boost}`);
  set('--pad', settings.density === 'compact' ? '0.65' : '1');
  set('--anim', settings.motion === 'reduced' ? '0' : '1');
  r.dataset.mode = t.mode;
  r.dataset.motion = settings.motion;
  r.dataset.density = settings.density;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.bg0);
}
