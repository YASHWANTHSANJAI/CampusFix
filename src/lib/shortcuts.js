// Single source of truth for every keyboard shortcut. Users can remap any of them in Settings.
export const SHORTCUTS = [
  // Navigation
  { id: 'nav.dashboard', group: 'Go to', label: 'Dashboard', keys: ['g d'] },
  { id: 'nav.board', group: 'Go to', label: 'Campus board', keys: ['g b'] },
  { id: 'nav.mine', group: 'Go to', label: 'My complaints / assigned to me', keys: ['g m'] },
  { id: 'nav.users', group: 'Go to', label: 'Users (warden)', keys: ['g u'] },
  { id: 'nav.settings', group: 'Go to', label: 'Settings', keys: ['g s'] },
  { id: 'nav.new', group: 'Actions', label: 'New complaint', keys: ['n'] },
  // Global
  { id: 'ui.palette', group: 'Global', label: 'Command palette', keys: ['ctrl+k'] },
  { id: 'ui.help', group: 'Global', label: 'Show shortcut cheat-sheet', keys: ['?'] },
  { id: 'ui.search', group: 'Global', label: 'Focus search', keys: ['/'] },
  { id: 'ui.theme', group: 'Global', label: 'Next theme', keys: ['t'] },
  { id: 'ui.bg', group: 'Global', label: 'Next background style', keys: ['b'] },
  { id: 'ui.sidebar', group: 'Global', label: 'Collapse / expand sidebar', keys: ['['] },
  { id: 'ui.signout', group: 'Global', label: 'Sign out', keys: ['ctrl+alt+q'] },
  // Board
  { id: 'list.next', group: 'Board', label: 'Next complaint', keys: ['j', 'arrowdown'] },
  { id: 'list.prev', group: 'Board', label: 'Previous complaint', keys: ['k', 'arrowup'] },
  { id: 'list.open', group: 'Board', label: 'Open selected complaint', keys: ['enter', 'o'] },
  { id: 'list.upvote', group: 'Board', label: 'Upvote selected complaint', keys: ['u'] },
  { id: 'list.view', group: 'Board', label: 'Toggle card / table view', keys: ['v'] },
  { id: 'list.f1', group: 'Board', label: 'Filter: Open', keys: ['1'] },
  { id: 'list.f2', group: 'Board', label: 'Filter: In progress', keys: ['2'] },
  { id: 'list.f3', group: 'Board', label: 'Filter: Resolved', keys: ['3'] },
  { id: 'list.f4', group: 'Board', label: 'Filter: Rejected', keys: ['4'] },
  { id: 'list.clear', group: 'Board', label: 'Clear all filters', keys: ['0'] },
  // Complaint
  { id: 'item.upvote', group: 'Complaint', label: 'Upvote', keys: ['u'] },
  { id: 'item.comment', group: 'Complaint', label: 'Write a comment', keys: ['c'] },
  { id: 'item.start', group: 'Complaint', label: 'Mark in progress (staff)', keys: ['i'] },
  { id: 'item.resolve', group: 'Complaint', label: 'Mark resolved (staff)', keys: ['r'] },
  { id: 'item.assign', group: 'Complaint', label: 'Assign to me (staff)', keys: ['a'] },
  { id: 'item.back', group: 'Complaint', label: 'Back to board', keys: ['escape', 'backspace'] },
  // Dashboard
  { id: 'dash.edit', group: 'Dashboard', label: 'Customize dashboard', keys: ['e'] },
  { id: 'dash.range', group: 'Dashboard', label: 'Cycle 7 / 14 / 30 day range', keys: ['d'] },
  // Form
  { id: 'form.submit', group: 'Forms', label: 'Submit form', keys: ['ctrl+enter'] },
];

export function tokenOf(e) {
  let k = e.key;
  if (!k) return null;
  if (k === ' ') k = 'space';
  k = k.toLowerCase();
  if (['control', 'meta', 'alt', 'shift', 'altgraph', 'capslock'].includes(k)) return null;
  const m = [];
  if (e.ctrlKey || e.metaKey) m.push('ctrl');
  if (e.altKey) m.push('alt');
  if (e.shiftKey && k.length > 1) m.push('shift');
  return [...m, k].join('+');
}

export function prettyToken(t) {
  const map = { arrowdown: '↓', arrowup: '↑', arrowleft: '←', arrowright: '→', enter: 'Enter', escape: 'Esc', backspace: 'Bksp', space: 'Space' };
  return t
    .split('+')
    .map((p) => map[p] || (p.length === 1 ? p.toUpperCase() : p[0].toUpperCase() + p.slice(1)))
    .join('+');
}

export function keysFor(id, overrides) {
  return overrides?.[id] || SHORTCUTS.find((s) => s.id === id)?.keys || [];
}

/** Returns ids that already use `binding` (excluding `exceptId`), only counting same-context clashes. */
export function conflicts(binding, exceptId, overrides) {
  const ctx = (id) => id.split('.')[0];
  const myCtx = ctx(exceptId);
  const contextual = ['list', 'item', 'dash', 'form'];
  return SHORTCUTS.filter((s) => {
    if (s.id === exceptId) return false;
    const a = ctx(s.id);
    const clash = !contextual.includes(a) || !contextual.includes(myCtx) || a === myCtx;
    return clash && keysFor(s.id, overrides).includes(binding);
  });
}
