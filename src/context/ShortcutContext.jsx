import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { SHORTCUTS, tokenOf, keysFor } from '../lib/shortcuts';
import { useSettings } from './SettingsContext';

const Ctx = createContext(null);

export function ShortcutProvider({ children }) {
  const { settings } = useSettings();
  const handlers = useRef(new Map()); // id -> Set<fn>
  const buffer = useRef([]);
  const timer = useRef(null);
  const recording = useRef(false);
  const overrides = useRef(settings.shortcuts);
  const [pending, setPending] = useState('');
  overrides.current = settings.shortcuts;

  const register = useCallback((id, fnRef) => {
    if (!handlers.current.has(id)) handlers.current.set(id, new Set());
    handlers.current.get(id).add(fnRef);
    return () => handlers.current.get(id)?.delete(fnRef);
  }, []);

  useEffect(() => {
    const entries = () => {
      const out = [];
      SHORTCUTS.forEach((s) => {
        const set = handlers.current.get(s.id);
        if (!set || !set.size) return;
        keysFor(s.id, overrides.current).forEach((b) => out.push({ id: s.id, tokens: b.split(' ') }));
      });
      return out;
    };
    const run = (id) => {
      const set = handlers.current.get(id);
      if (!set) return false;
      [...set].forEach((ref) => ref.current?.());
      return true;
    };
    const reset = () => {
      buffer.current = [];
      setPending('');
      clearTimeout(timer.current);
    };

    const onKey = (e) => {
      if (recording.current || e.isComposing) return;
      const tok = tokenOf(e);
      if (!tok) return;
      const el = e.target;
      const typing = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
      if (typing && !tok.startsWith('ctrl') && tok !== 'escape') return;
      if (typing && tok === 'escape') el.blur?.();

      if (document.querySelector('.overlay') && !['ctrl+k', 'escape', '?'].includes(tok)) return;
      const list = entries();
      const tryMatch = (buf) => {
        const exact = list.find((x) => x.tokens.length === buf.length && x.tokens.every((t, i) => t === buf[i]));
        const prefix = list.some((x) => x.tokens.length > buf.length && buf.every((t, i) => t === x.tokens[i]));
        return { exact, prefix };
      };
      let buf = [...buffer.current, tok];
      let { exact, prefix } = tryMatch(buf);
      if (!exact && !prefix && buf.length > 1) {
        buf = [tok];
        ({ exact, prefix } = tryMatch(buf));
      }
      if (exact && (!prefix || buf.length > 1 || true)) {
        e.preventDefault();
        reset();
        run(exact.id);
        return;
      }
      if (prefix) {
        e.preventDefault();
        buffer.current = buf;
        setPending(buf.join(' '));
        clearTimeout(timer.current);
        timer.current = setTimeout(reset, 1000);
        return;
      }
      reset();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return <Ctx.Provider value={{ register, recording, pending }}>{children}</Ctx.Provider>;
}

export const useShortcutCtx = () => useContext(Ctx);

/** Register a handler for a shortcut id for as long as the component is mounted. */
export function useShortcut(id, fn, enabled = true) {
  const { register } = useShortcutCtx();
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!enabled) return undefined;
    return register(id, ref);
  }, [id, enabled, register]);
}
