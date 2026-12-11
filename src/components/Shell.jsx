import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, ClipboardList, UserRound, PlusCircle, Users, Settings as Cog, Search, Keyboard, LogOut, PanelLeftClose, PanelLeftOpen, Palette } from 'lucide-react';
import { Logo } from './icons';
import { Avatar, Hint } from './ui';
import CommandPalette from './CommandPalette';
import ShortcutHelp from './ShortcutHelp';
import { useApp } from '../context/AppContext';
import { useSettings } from '../context/SettingsContext';
import { useShortcut, useShortcutCtx } from '../context/ShortcutContext';
import { CAMPUS, ROLES } from '../config';
import { cx } from '../lib/util';

export default function Shell() {
  const { user, signOut, backend } = useApp();
  const { settings, update, cycleTheme, cycleBg } = useSettings();
  const nav = useNavigate();
  const loc = useLocation();
  const { pending } = useShortcutCtx();
  const [palette, setPalette] = useState(false);
  const [help, setHelp] = useState(false);

  const mineLink = user.role === 'staff' ? '/board?assigned=me' : '/board?mine=1';
  useShortcut('nav.dashboard', () => nav('/'));
  useShortcut('nav.board', () => nav('/board'));
  useShortcut('nav.mine', () => nav(mineLink));
  useShortcut('nav.settings', () => nav('/settings'));
  useShortcut('nav.new', () => nav('/new'), user.role !== 'staff');
  useShortcut('nav.users', () => nav('/users'), user.role === 'warden');
  useShortcut('ui.palette', () => setPalette((p) => !p));
  useShortcut('ui.help', () => setHelp((h) => !h));
  useShortcut('ui.theme', cycleTheme);
  useShortcut('ui.bg', cycleBg);
  useShortcut('ui.sidebar', () => update({ sidebarCollapsed: !settings.sidebarCollapsed }));
  useShortcut('ui.signout', signOut);
  useShortcut('ui.search', () => {
    const el = document.querySelector('[data-search]');
    if (el) el.focus();
    else setPalette(true);
  });

  const items = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, id: 'nav.dashboard', end: true },
    { to: '/board', label: 'Campus board', icon: ClipboardList, id: 'nav.board', end: true },
    { to: mineLink, label: user.role === 'staff' ? 'Assigned to me' : 'My complaints', icon: UserRound, id: 'nav.mine', match: (l) => l.search.includes('mine') || l.search.includes('assigned') },
    ...(user.role !== 'staff' ? [{ to: '/new', label: 'New complaint', icon: PlusCircle, id: 'nav.new' }] : []),
    ...(user.role === 'warden' ? [{ to: '/users', label: 'Users and roles', icon: Users, id: 'nav.users' }] : []),
    { to: '/settings', label: 'Settings', icon: Cog, id: 'nav.settings' },
  ];

  return (
    <div className={cx('shell', settings.sidebarCollapsed && 'collapsed')}>
      <aside className="sidebar">
        <div className="brand" onClick={() => nav('/')}>
          <Logo size={36} />
          <div className="brand-text">
            <b>CampusFix</b>
            <small>{CAMPUS.name}</small>
          </div>
        </div>
        <nav>
          {items.map((it) => {
            const Icon = it.icon;
            const isMineLink = it.id === 'nav.mine';
            const cls = ({ isActive }) =>
              cx('nav-item', (isMineLink ? it.match(loc) : isActive && !(it.to === '/board' && (loc.search.includes('mine') || loc.search.includes('assigned')))) && 'active');
            return (
              <NavLink key={it.to} to={it.to} end={it.end} className={cls} title={it.label}>
                <Icon size={19} />
                <span className="lbl">{it.label}</span>
                <span className="lbl hint">
                  <Hint id={it.id} />
                </span>
              </NavLink>
            );
          })}
        </nav>
        <div className="side-foot">
          <button className="nav-item" onClick={() => update({ sidebarCollapsed: !settings.sidebarCollapsed })} title="Collapse sidebar">
            {settings.sidebarCollapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
            <span className="lbl">Collapse</span>
            <span className="lbl hint">
              <Hint id="ui.sidebar" />
            </span>
          </button>
          <div className="me" onClick={() => nav('/settings#profile')} title="Edit profile">
            <Avatar user={user} size={36} />
            <div className="lbl">
              <b>{user.name}</b>
              <small>{ROLES.find((r) => r.id === user.role)?.label}</small>
            </div>
          </div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button className="search-trigger" onClick={() => setPalette(true)}>
            <Search size={16} />
            <span>Search or jump to...</span>
            <Hint id="ui.palette" />
          </button>
          {backend.mode === 'demo' && <span className="chip demo" title="Data is stored only in this browser">Demo mode</span>}
          <div className="row gap6">
            {pending && <span className="chip pending-keys">{pending}...</span>}
            <button className="icon-btn" onClick={cycleTheme} title="Next theme (T)" aria-label="Next theme">
              <Palette size={18} />
            </button>
            <button className="icon-btn" onClick={() => setHelp(true)} title="Keyboard shortcuts (?)" aria-label="Keyboard shortcuts">
              <Keyboard size={18} />
            </button>
            {user.role !== 'staff' && (
              <button className="btn primary sm" onClick={() => nav('/new')}>
                <PlusCircle size={16} /> <span className="hide-sm">New complaint</span>
              </button>
            )}
            <button className="icon-btn" onClick={signOut} title="Sign out" aria-label="Sign out">
              <LogOut size={18} />
            </button>
          </div>
        </header>
        <main className="page" key={loc.pathname}>
          <Outlet />
        </main>
      </div>

      <CommandPalette open={palette} onClose={() => setPalette(false)} />
      <ShortcutHelp open={help} onClose={() => setHelp(false)} />
    </div>
  );
}
