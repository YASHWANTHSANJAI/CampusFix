import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState } from 'react';
import { applyTheme, THEMES, BACKGROUNDS } from '../lib/themes';

const KEY = 'campusfix.settings.v1';

export const DEFAULTS = {
  theme: 'nano',
  customAccent: null,
  bg: 'swarm',
  bgIntensity: 60,
  blur: 14,
  radius: 14,
  density: 'comfortable',
  font: 'orbitron',
  fontScale: 100,
  motion: 'full',
  cursorGlow: true,
  sidebarCollapsed: false,
  showHints: true,
  dashRange: 14,
  dashboards: {}, // role -> { order: [], hidden: [], span: {} }
  shortcuts: {}, // id -> [bindings]
};

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...DEFAULTS, ...s };
  } catch {
    return { ...DEFAULTS };
  }
}

const Ctx = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(load);

  useLayoutEffect(() => {
    applyTheme(settings);
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {}
  }, [settings]);

  const update = useCallback((patch) => setSettings((s) => ({ ...s, ...(typeof patch === 'function' ? patch(s) : patch) })), []);
  const reset = useCallback(() => setSettings({ ...DEFAULTS }), []);

  const cycleTheme = useCallback(
    () =>
      setSettings((s) => {
        const i = THEMES.findIndex((t) => t.id === s.theme);
        return { ...s, theme: THEMES[(i + 1) % THEMES.length].id, customAccent: null };
      }),
    [],
  );
  const cycleBg = useCallback(
    () =>
      setSettings((s) => {
        const i = BACKGROUNDS.findIndex((t) => t.id === s.bg);
        return { ...s, bg: BACKGROUNDS[(i + 1) % BACKGROUNDS.length].id };
      }),
    [],
  );

  const exportJSON = () => JSON.stringify(settings, null, 2);
  const importJSON = (text) => {
    const obj = JSON.parse(text);
    if (typeof obj !== 'object' || !obj) throw new Error('Invalid settings file');
    setSettings({ ...DEFAULTS, ...obj });
  };

  const value = useMemo(() => ({ settings, update, reset, cycleTheme, cycleBg, exportJSON, importJSON }), [settings, update, reset, cycleTheme, cycleBg]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSettings = () => useContext(Ctx);
