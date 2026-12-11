import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, X, LayoutGrid, Rows3, ThumbsUp, PlusCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useSettings } from '../context/SettingsContext';
import { useShortcut } from '../context/ShortcutContext';
import { ComplaintCard, DaysBadge, StatusBadge, Empty, Hint, PriorityDot } from '../components/ui';
import { CAMPUS, CATEGORIES, PRIORITIES } from '../config';
import { computeStats, daysPending, isPending, priorityOf, categoryOf, cx } from '../lib/util';

const STATUS_CHIPS = [
  { id: '', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'open', label: 'Open', sc: 'list.f1' },
  { id: 'in_progress', label: 'In progress', sc: 'list.f2' },
  { id: 'resolved', label: 'Resolved', sc: 'list.f3' },
  { id: 'rejected', label: 'Rejected', sc: 'list.f4' },
];

export default function Board() {
  const { user, complaints, ready, upvote } = useApp();
  const { settings, update } = useSettings();
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const [sel, setSel] = useState(0);
  const listRef = useRef(null);
  const view = settings.boardView || 'cards';

  const p = (k) => sp.get(k) || '';
  const setP = (k, v) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v);
    else n.delete(k);
    setSp(n, { replace: true });
  };
  const clearAll = () => setSp({}, { replace: true });
  const status = p('status');

  const stats = useMemo(() => computeStats(complaints), [complaints]);

  const list = useMemo(() => {
    const q = p('q').toLowerCase().trim();
    let l = complaints.filter((c) => {
      if (status === 'pending' ? !isPending(c) : status && c.status !== status) return false;
      if (p('category') && c.category !== p('category')) return false;
      if (p('block') && c.block !== p('block')) return false;
      if (p('priority') && c.priority !== p('priority')) return false;
      if (p('mine') && c.createdBy !== user.id) return false;
      if (p('assigned') && c.assignedTo !== user.id) return false;
      if (p('unassigned') && c.assignedTo) return false;
      if (p('overdue') && !(isPending(c) && daysPending(c) >= CAMPUS.overdueDays)) return false;
      if (q && !`${c.title} ${c.description} ${c.room} ${c.block} ${c.createdByName} ${categoryOf(c.category).label}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const sort = p('sort') || 'oldest';
    const cmp = {
      oldest: (a, b) => (isPending(b) - isPending(a)) || (isPending(a) ? a.createdAt - b.createdAt : b.createdAt - a.createdAt),
      newest: (a, b) => b.createdAt - a.createdAt,
      votes: (a, b) => (b.upvotes?.length || 0) - (a.upvotes?.length || 0),
      priority: (a, b) => priorityOf(b.priority).rank - priorityOf(a.priority).rank || a.createdAt - b.createdAt,
    }[sort];
    return [...l].sort(cmp);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complaints, sp, user.id]);

  useEffect(() => setSel(0), [sp]);
  useEffect(() => {
    listRef.current?.querySelector('.selected')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [sel]);

  const open = (c) => nav(`/complaint/${c.id}`);
  useShortcut('list.next', () => setSel((i) => Math.min(list.length - 1, i + 1)));
  useShortcut('list.prev', () => setSel((i) => Math.max(0, i - 1)));
  useShortcut('list.open', () => list[sel] && open(list[sel]));
  useShortcut('list.upvote', () => list[sel] && upvote(list[sel]));
  useShortcut('list.view', () => update({ boardView: view === 'cards' ? 'table' : 'cards' }));
  const toggleStatus = (s) => setP('status', status === s ? '' : s);
  useShortcut('list.f1', () => toggleStatus('open'));
  useShortcut('list.f2', () => toggleStatus('in_progress'));
  useShortcut('list.f3', () => toggleStatus('resolved'));
  useShortcut('list.f4', () => toggleStatus('rejected'));
  useShortcut('list.clear', clearAll);

  const active = ['category', 'block', 'priority', 'mine', 'assigned', 'unassigned', 'overdue', 'q'].filter((k) => p(k));
  const label = { mine: 'My complaints', assigned: 'Assigned to me', unassigned: 'Unassigned', overdue: `Overdue ${CAMPUS.overdueDays}d+` };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Campus board</h1>
          <p className="muted">Every complaint is public inside the campus, with its days-pending count.</p>
        </div>
        <div className="board-stats">
          <div><b>{stats.pending}</b><span>pending</span></div>
          <div><b>{stats.avgPending.toFixed(1)}d</b><span>avg wait</span></div>
          <div className={stats.oldest >= CAMPUS.overdueDays ? 'late' : ''}><b>{stats.oldest}d</b><span>oldest</span></div>
        </div>
      </div>

      <div className="card filters">
        <div className="chips">
          {STATUS_CHIPS.map((c) => (
            <button key={c.id} className={cx('chip-btn', status === c.id && 'on')} onClick={() => setP('status', c.id)}>
              {c.label}
              {c.sc && <Hint id={c.sc} />}
            </button>
          ))}
        </div>
        <div className="filter-row">
          <label className="search">
            <Search size={16} />
            <input data-search value={p('q')} onChange={(e) => setP('q', e.target.value)} placeholder="Search title, room, name..." />
            <Hint id="ui.search" />
          </label>
          <select value={p('category')} onChange={(e) => setP('category', e.target.value)} aria-label="Category">
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          <select value={p('block')} onChange={(e) => setP('block', e.target.value)} aria-label="Block">
            <option value="">All blocks</option>
            {CAMPUS.blocks.map((b) => <option key={b}>{b}</option>)}
          </select>
          <select value={p('priority')} onChange={(e) => setP('priority', e.target.value)} aria-label="Priority">
            <option value="">Any priority</option>
            {PRIORITIES.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
          </select>
          <select value={p('sort') || 'oldest'} onChange={(e) => setP('sort', e.target.value)} aria-label="Sort">
            <option value="oldest">Longest pending first</option>
            <option value="newest">Newest first</option>
            <option value="votes">Most upvoted</option>
            <option value="priority">Highest priority</option>
          </select>
          <div className="seg">
            <button className={cx(view === 'cards' && 'on')} onClick={() => update({ boardView: 'cards' })} aria-label="Card view"><LayoutGrid size={15} /></button>
            <button className={cx(view === 'table' && 'on')} onClick={() => update({ boardView: 'table' })} aria-label="Table view"><Rows3 size={15} /></button>
          </div>
        </div>
        {active.length > 0 && (
          <div className="row gap6 wrap">
            {active.map((k) => (
              <button key={k} className="chip btn-chip" onClick={() => setP(k, '')}>
                {label[k] || p(k)} <X size={12} />
              </button>
            ))}
            <button className="link" onClick={clearAll}>Clear all <Hint id="list.clear" /></button>
          </div>
        )}
      </div>

      <p className="muted small count">{list.length} complaint{list.length === 1 ? '' : 's'} {settings.showHints && list.length > 0 && <span className="muted">· use <kbd>J</kbd> <kbd>K</kbd> to move, <kbd>Enter</kbd> to open, <kbd>U</kbd> to upvote</span>}</p>

      {!ready ? (
        <p className="muted">Loading...</p>
      ) : !list.length ? (
        <Empty title="No complaints match">
          Try clearing a filter. {user.role !== 'staff' && <button className="btn primary sm" onClick={() => nav('/new')}><PlusCircle size={14} /> File a complaint</button>}
        </Empty>
      ) : view === 'cards' ? (
        <div className="cards" ref={listRef}>
          {list.map((c, i) => (
            <ComplaintCard key={c.id} c={c} me={user} index={i} selected={i === sel} onOpen={open} onUpvote={upvote} />
          ))}
        </div>
      ) : (
        <div className="card table-wrap" ref={listRef}>
          <table className="table">
            <thead>
              <tr><th>Days</th><th>Complaint</th><th>Location</th><th>Category</th><th>Status</th><th>Assigned</th><th></th></tr>
            </thead>
            <tbody>
              {list.map((c, i) => (
                <tr key={c.id} className={cx(i === sel && 'selected')} onClick={() => open(c)}>
                  <td><DaysBadge c={c} /></td>
                  <td><b>{c.title}</b> <PriorityDot priority={c.priority} /></td>
                  <td>{c.block}, {c.room}</td>
                  <td>{categoryOf(c.category).label}</td>
                  <td><StatusBadge status={c.status} /></td>
                  <td>{c.assignedToName || <span className="muted">-</span>}</td>
                  <td>
                    <button className={cx('upvote', c.upvotes?.includes(user.id) && 'on')} onClick={(e) => { e.stopPropagation(); upvote(c); }}>
                      <ThumbsUp size={13} /> {c.upvotes?.length || 0}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
