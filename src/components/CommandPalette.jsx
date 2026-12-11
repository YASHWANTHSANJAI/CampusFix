import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, CornerDownLeft } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useSettings } from '../context/SettingsContext';
import { THEMES, BACKGROUNDS } from '../lib/themes';
import { Kbd } from './ui';
import { keysFor } from '../lib/shortcuts';
import { categoryOf, statusOf } from '../lib/util';

export default function CommandPalette({ open, onClose }) {
  const nav = useNavigate();
  const { user, complaints, signOut } = useApp();
  const { settings, update } = useSettings();
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const inp = useRef(null);

  useEffect(() => {
    if (open) {
      setQ('');
      setIdx(0);
      setTimeout(() => inp.current?.focus(), 10);
    }
  }, [open]);

  const commands = useMemo(() => {
    const go = (p) => () => nav(p);
    const k = (id) => keysFor(id, settings.shortcuts)[0];
    const list = [
      { label: 'Go to Dashboard', sub: 'Navigate', run: go('/'), key: k('nav.dashboard') },
      { label: 'Go to Campus board', sub: 'Navigate', run: go('/board'), key: k('nav.board') },
      { label: user.role === 'staff' ? 'Assigned to me' : 'My complaints', sub: 'Navigate', run: go(user.role === 'staff' ? '/board?assigned=me' : '/board?mine=1'), key: k('nav.mine') },
      { label: 'Settings and customization', sub: 'Navigate', run: go('/settings'), key: k('nav.settings') },
      { label: 'Keyboard shortcuts', sub: 'Navigate', run: go('/settings#shortcuts') },
    ];
    if (user.role !== 'staff') list.push({ label: 'File a new complaint', sub: 'Action', run: go('/new'), key: k('nav.new') });
    if (user.role === 'warden') list.push({ label: 'Manage users and roles', sub: 'Navigate', run: go('/users'), key: k('nav.users') });
    THEMES.forEach((t) => list.push({ label: `Theme: ${t.name}`, sub: 'Appearance', run: () => update({ theme: t.id, customAccent: null }) }));
    BACKGROUNDS.forEach((b) => list.push({ label: `Background: ${b.name}`, sub: 'Appearance', run: () => update({ bg: b.id }) }));
    list.push({ label: settings.motion === 'reduced' ? 'Turn animations on' : 'Reduce motion', sub: 'Appearance', run: () => update({ motion: settings.motion === 'reduced' ? 'full' : 'reduced' }) });
    list.push({ label: 'Sign out', sub: 'Account', run: signOut });
    return list;
  }, [nav, user.role, settings, update, signOut]);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return commands.slice(0, 9);
    const cmd = commands.filter((c) => c.label.toLowerCase().includes(s));
    const cs = complaints
      .filter((c) => `${c.title} ${c.room} ${c.block} ${c.createdByName}`.toLowerCase().includes(s))
      .slice(0, 6)
      .map((c) => ({ label: c.title, sub: `${c.block} · Room ${c.room} · ${statusOf(c.status).label} · ${categoryOf(c.category).label}`, run: () => nav(`/complaint/${c.id}`) }));
    return [...cmd, ...cs].slice(0, 12);
  }, [q, commands, complaints, nav]);

  useEffect(() => setIdx(0), [q]);
  if (!open) return null;

  const pick = (r) => {
    onClose();
    r?.run();
  };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIdx((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      pick(results[idx]);
    } else if (e.key === 'Escape') onClose();
  };

  return (
    <div className="overlay" onMouseDown={onClose}>
      <div className="palette card" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Command palette">
        <div className="palette-input">
          <Search size={18} />
          <input ref={inp} autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="Search complaints, jump to a page, switch theme..." />
          <kbd>Esc</kbd>
        </div>
        <ul>
          {results.map((r, i) => (
            <li key={r.label + i} className={i === idx ? 'on' : ''} onMouseEnter={() => setIdx(i)} onClick={() => pick(r)}>
              <div>
                <b>{r.label}</b>
                <small>{r.sub}</small>
              </div>
              {r.key ? <Kbd binding={r.key} /> : i === idx ? <CornerDownLeft size={14} /> : null}
            </li>
          ))}
          {!results.length && <li className="none">No matches</li>}
        </ul>
      </div>
    </div>
  );
}
