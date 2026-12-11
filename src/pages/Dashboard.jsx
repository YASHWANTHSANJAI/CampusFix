import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowUp, EyeOff, Eye, Maximize2, SlidersHorizontal, Check, Play, CheckCircle2, AlertOctagon, Flame, Activity, TrendingUp, PieChart, Building2, Wrench, Trophy, ListChecks, Gauge, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useSettings } from '../context/SettingsContext';
import { useShortcut } from '../context/ShortcutContext';
import { Donut, Bars, LineChart, Spark, Ring } from '../components/Charts';
import { Panel, DaysBadge, StatusBadge, Hint, Empty } from '../components/ui';
import { CategoryIcon } from '../components/icons';
import { CAMPUS, CATEGORIES, STATUSES, PRIORITIES } from '../config';
import { computeStats, countBy, daysPending, isPending, priorityOf, categoryOf, trendSeries, timeAgo, cx, DAY } from '../lib/util';

const ROLE_WIDGETS = {
  student: ['kpis', 'queue', 'status', 'trend', 'oldest', 'categories', 'blocks', 'pulse', 'activity'],
  staff: ['kpis', 'queue', 'priority', 'status', 'trend', 'categories', 'oldest', 'activity'],
  warden: ['kpis', 'queue', 'status', 'trend', 'workload', 'categories', 'blocks', 'oldest', 'priority', 'activity'],
};
const DEFAULT_SPAN = { kpis: 12, queue: 7, status: 5, trend: 7, oldest: 5, categories: 6, blocks: 6, pulse: 5, activity: 6, workload: 5, priority: 5 };
const SPANS = [4, 5, 6, 7, 8, 12];

export const WIDGET_TITLES = (role) => ({
  kpis: 'Key numbers',
  queue: role === 'student' ? 'My complaints' : role === 'staff' ? 'My work queue' : 'Needs attention',
  status: 'Status breakdown',
  trend: 'Filed vs resolved',
  oldest: 'Longest pending (public)',
  categories: 'Pending by category',
  blocks: 'Pending by block',
  pulse: 'Campus pulse',
  activity: 'Recent activity',
  workload: 'Staff workload',
  priority: 'Pending by priority',
});

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Working late' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export default function Dashboard() {
  const { user, complaints, users, staff, ready, change } = useApp();
  const { settings, update } = useSettings();
  const nav = useNavigate();
  const [edit, setEdit] = useState(false);
  const role = user.role;
  const range = settings.dashRange;
  const prefs = settings.dashboards[role] || {};

  const savePrefs = (patch) => update((s) => ({ dashboards: { ...s.dashboards, [role]: { ...(s.dashboards[role] || {}), ...patch } } }));

  useShortcut('dash.edit', () => setEdit((e) => !e));
  useShortcut('dash.range', () => update({ dashRange: range === 7 ? 14 : range === 14 ? 30 : 7 }));

  const all = ROLE_WIDGETS[role];
  const order = useMemo(() => {
    const saved = (prefs.order || []).filter((id) => all.includes(id));
    return [...saved, ...all.filter((id) => !saved.includes(id))];
  }, [prefs.order, all]);
  const hidden = prefs.hidden || [];
  const visible = order.filter((id) => !hidden.includes(id));
  const spanOf = (id) => prefs.span?.[id] || DEFAULT_SPAN[id];

  const move = (id, dir) => {
    const i = order.indexOf(id);
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    savePrefs({ order: next });
  };
  const toggleHide = (id) => savePrefs({ hidden: hidden.includes(id) ? hidden.filter((x) => x !== id) : [...hidden, id] });
  const resize = (id) => {
    const cur = spanOf(id);
    const next = SPANS[(SPANS.indexOf(cur) + 1) % SPANS.length] || 6;
    savePrefs({ span: { ...(prefs.span || {}), [id]: next } });
  };
  const resetLayout = () => savePrefs({ order: [], hidden: [], span: {} });

  const mine = useMemo(() => (role === 'student' ? complaints.filter((c) => c.createdBy === user.id) : role === 'staff' ? complaints.filter((c) => c.assignedTo === user.id) : complaints), [complaints, role, user.id]);
  const ctx = { complaints, mine, user, users, staff, range, nav, change, role };
  const titles = WIDGET_TITLES(role);

  const sub = role === 'student' ? 'Here is where your complaints and the whole campus stand right now.' : role === 'staff' ? 'Your assigned work, sorted by what needs you first.' : 'Everything pending across the campus, and who is working on it.';

  return (
    <div className="dash">
      <div className="page-head">
        <div>
          <h1>
            {greeting()}, {user.name.replace(/^(mrs?|ms|dr|prof)\.?\s+/i, '').split(' ')[0]}
          </h1>
          <p className="muted">{sub}</p>
        </div>
        <div className="row gap8 wrap">
          <div className="seg" role="tablist" aria-label="Date range">
            {[7, 14, 30].map((r) => (
              <button key={r} className={cx(range === r && 'on')} onClick={() => update({ dashRange: r })}>
                {r}d
              </button>
            ))}
            <span className="seg-hint"><Hint id="dash.range" /></span>
          </div>
          <button className={cx('btn', edit ? 'primary' : 'ghost')} onClick={() => setEdit(!edit)}>
            {edit ? <Check size={16} /> : <SlidersHorizontal size={16} />} {edit ? 'Done' : 'Customize'} <Hint id="dash.edit" />
          </button>
        </div>
      </div>

      {!ready ? (
        <div className="muted">Loading complaints...</div>
      ) : !complaints.length ? (
        <Empty title="No complaints yet">Be the first to report something. It will show up here for everyone.</Empty>
      ) : (
        <div className={cx('dash-grid', edit && 'editing')}>
          {visible.map((id, idx) => (
            <Panel
              key={id}
              title={titles[id]}
              icon={ICONS[id]}
              className={cx('w-' + id, edit && 'wiggle')}
              span={spanOf(id)}
              actions={
                edit && (
                  <>
                    <button className="icon-btn" onClick={() => move(id, -1)} disabled={idx === 0} aria-label="Move earlier"><ArrowUp size={15} /></button>
                    <button className="icon-btn" onClick={() => move(id, 1)} disabled={idx === visible.length - 1} aria-label="Move later"><ArrowDown size={15} /></button>
                    <button className="icon-btn" onClick={() => resize(id)} aria-label="Change width" title="Change width"><Maximize2 size={15} /></button>
                    <button className="icon-btn" onClick={() => toggleHide(id)} aria-label="Hide widget"><EyeOff size={15} /></button>
                  </>
                )
              }
            >
              <Widget id={id} ctx={ctx} />
            </Panel>
          ))}
        </div>
      )}

      {edit && (
        <div className="card tray">
          <div className="row between wrap">
            <h3>Hidden widgets</h3>
            <button className="btn ghost sm" onClick={resetLayout}><RotateCcw size={14} /> Reset layout</button>
          </div>
          {hidden.filter((h) => all.includes(h)).length ? (
            <div className="row gap8 wrap">
              {hidden.filter((h) => all.includes(h)).map((id) => (
                <button key={id} className="chip btn-chip" onClick={() => toggleHide(id)}>
                  <Eye size={13} /> {titles[id]}
                </button>
              ))}
            </div>
          ) : (
            <p className="muted small">Nothing hidden. Use the arrows to reorder, the expand icon to change width, or the eye to hide a widget.</p>
          )}
        </div>
      )}
    </div>
  );
}

const ICONS = {
  kpis: <Gauge size={17} />,
  queue: <ListChecks size={17} />,
  status: <PieChart size={17} />,
  trend: <TrendingUp size={17} />,
  oldest: <Flame size={17} />,
  categories: <Wrench size={17} />,
  blocks: <Building2 size={17} />,
  pulse: <Trophy size={17} />,
  activity: <Activity size={17} />,
  workload: <Wrench size={17} />,
  priority: <AlertOctagon size={17} />,
};

function Widget({ id, ctx }) {
  const W = { kpis: Kpis, queue: Queue, status: Status, trend: Trend, oldest: Oldest, categories: Categories, blocks: Blocks, pulse: Pulse, activity: ActivityFeed, workload: Workload, priority: Priority }[id];
  return <W {...ctx} />;
}

/* ---------- widgets ---------- */

function Kpis({ complaints, mine, role, range, nav, user }) {
  const since = Date.now() - range * DAY;
  const camp = computeStats(complaints);
  const my = computeStats(mine);
  const t = trendSeries(role === 'warden' ? complaints : mine, range);
  const resolvedInRange = (role === 'warden' ? complaints : mine).filter((c) => c.status === 'resolved' && (c.resolvedAt || 0) >= since).length;
  const f = (n) => (n ? n.toFixed(1) : '0');
  let tiles;
  if (role === 'student') {
    tiles = [
      { label: 'My pending', value: my.pending, sub: `${my.total} filed in total`, to: '/board?mine=1&status=pending', spark: t.created, tone: my.pending ? 'warn' : 'ok' },
      { label: 'My resolved', value: my.resolved, sub: 'fixed so far', to: '/board?mine=1&status=resolved', spark: t.resolved, tone: 'ok' },
      { label: 'My average wait', value: `${f(my.avgFix)}d`, sub: 'filed to fixed', to: '/board?mine=1', tone: 'info' },
      { label: 'Campus average pending', value: `${f(camp.avgPending)}d`, sub: `${camp.pending} complaints open`, to: '/board?status=pending', tone: camp.avgPending > 5 ? 'late' : 'info' },
    ];
  } else if (role === 'staff') {
    const urgent = mine.filter((c) => isPending(c) && ['high', 'urgent'].includes(c.priority)).length;
    tiles = [
      { label: 'In my queue', value: my.pending, sub: `${my.overdue} overdue`, to: '/board?assigned=me&status=pending', spark: t.created, tone: my.overdue ? 'late' : 'info' },
      { label: `Resolved by me (${range}d)`, value: resolvedInRange, sub: `${my.resolved} all time`, to: '/board?assigned=me&status=resolved', spark: t.resolved, tone: 'ok' },
      { label: 'My average fix time', value: `${f(my.avgFix)}d`, sub: 'assigned to resolved', to: '/board?assigned=me', tone: 'info' },
      { label: 'High / urgent', value: urgent, sub: 'do these first', to: '/board?assigned=me&status=pending', tone: urgent ? 'late' : 'ok' },
    ];
  } else {
    tiles = [
      { label: 'Pending', value: camp.pending, sub: `${camp.unassigned} not assigned`, to: '/board?status=pending', spark: t.created, tone: 'warn' },
      { label: `Overdue (${CAMPUS.overdueDays}d+)`, value: camp.overdue, sub: `oldest ${camp.oldest}d`, to: '/board?overdue=1', tone: camp.overdue ? 'late' : 'ok' },
      { label: `Resolved (${range}d)`, value: resolvedInRange, sub: `${camp.resolved} all time`, to: '/board?status=resolved', spark: t.resolved, tone: 'ok' },
      { label: 'Average fix time', value: `${f(camp.avgFix)}d`, sub: `avg pending ${f(camp.avgPending)}d`, to: '/board', tone: 'info' },
    ];
  }
  return (
    <div className="kpis">
      {tiles.map((k) => (
        <button key={k.label} className={cx('kpi', `tone-${k.tone}`)} onClick={() => nav(k.to)}>
          <span className="kpi-label">{k.label}</span>
          <span className="kpi-value">{k.value}</span>
          <span className="kpi-sub">{k.sub}</span>
          {k.spark && <Spark values={k.spark} color="currentColor" />}
        </button>
      ))}
    </div>
  );
}

function Status({ complaints, mine, role, nav }) {
  const list = role === 'staff' ? mine : complaints;
  const m = countBy(list, (c) => c.status);
  const data = STATUSES.map((s) => ({ key: s.id, label: s.label, value: m.get(s.id) || 0, color: s.color }));
  const base = role === 'staff' ? '/board?assigned=me' : '/board?';
  return <Donut data={data} onSelect={(d) => nav(`${base}${role === 'staff' ? '&' : ''}status=${d.key}`)} centerLabel={role === 'staff' ? 'assigned' : 'complaints'} />;
}

function Trend({ complaints, mine, role, range }) {
  const t = trendSeries(role === 'student' ? complaints : role === 'staff' ? mine : complaints, range);
  return (
    <LineChart
      labels={t.labels}
      series={[
        { key: 'c', label: 'Filed', color: 'var(--c-open)', values: t.created },
        { key: 'r', label: 'Resolved', color: 'var(--c-done)', values: t.resolved },
      ]}
    />
  );
}

function Oldest({ complaints, nav }) {
  const top = complaints.filter(isPending).sort((a, b) => daysPending(b) - daysPending(a)).slice(0, 5);
  if (!top.length) return <p className="muted">Nothing pending. Great work!</p>;
  return (
    <ul className="rows">
      {top.map((c) => (
        <li key={c.id} onClick={() => nav(`/complaint/${c.id}`)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && nav(`/complaint/${c.id}`)}>
          <span className="ico"><CategoryIcon id={c.category} /></span>
          <span className="grow">
            <b>{c.title}</b>
            <small>{c.block}, Room {c.room}</small>
          </span>
          <DaysBadge c={c} />
        </li>
      ))}
    </ul>
  );
}

function Categories({ complaints, nav }) {
  const m = countBy(complaints.filter(isPending), (c) => c.category);
  const items = CATEGORIES.map((c) => ({ key: c.id, label: c.label, value: m.get(c.id) || 0, icon: <CategoryIcon id={c.id} size={15} /> })).filter((i) => i.value).sort((a, b) => b.value - a.value);
  return <Bars items={items} onSelect={(i) => nav(`/board?category=${i.key}&status=pending`)} empty="No pending complaints in any category." />;
}

function Priority({ complaints, mine, role, nav }) {
  const list = (role === 'staff' ? mine : complaints).filter(isPending);
  const m = countBy(list, (c) => c.priority);
  const colors = { urgent: 'var(--c-rej)', high: 'var(--c-prog)', normal: 'var(--accent)', low: 'var(--muted)' };
  const items = [...PRIORITIES].reverse().map((p) => ({ key: p.id, label: p.label, value: m.get(p.id) || 0, color: colors[p.id] }));
  return <Bars items={items} onSelect={(i) => nav(`/board?priority=${i.key}&status=pending${role === 'staff' ? '&assigned=me' : ''}`)} />;
}

function Blocks({ complaints, nav }) {
  const pend = complaints.filter(isPending);
  const max = Math.max(1, ...CAMPUS.blocks.map((b) => pend.filter((c) => c.block === b).length));
  return (
    <div className="blocks">
      {CAMPUS.blocks.map((b) => {
        const l = pend.filter((c) => c.block === b);
        const oldest = l.length ? Math.max(...l.map((c) => daysPending(c))) : 0;
        return (
          <button key={b} className="block-tile" style={{ '--heat': l.length / max }} onClick={() => nav(`/board?block=${encodeURIComponent(b)}&status=pending`)}>
            <b>{l.length}</b>
            <span>{b}</span>
            <small>{l.length ? `oldest ${oldest}d` : 'all clear'}</small>
          </button>
        );
      })}
    </div>
  );
}

function Pulse({ complaints, user }) {
  const s = computeStats(complaints);
  const rate = s.resolved / Math.max(1, s.resolved + s.pending);
  const ups = complaints.filter((c) => c.upvotes?.includes(user.id)).length;
  return (
    <div className="pulse">
      <Ring value={rate} label={`${Math.round(rate * 100)}%`} sub="of complaints resolved" />
      <ul className="facts">
        <li><b>{s.avgFix ? s.avgFix.toFixed(1) : '0'}d</b> average time to fix</li>
        <li><b>{s.overdue}</b> overdue right now</li>
        <li><b>{ups}</b> complaints you backed</li>
      </ul>
    </div>
  );
}

function ActivityFeed({ complaints, nav, role, mine }) {
  const src = role === 'staff' ? mine : complaints;
  const ev = src.flatMap((c) => (c.timeline || []).map((e) => ({ c, e }))).sort((a, b) => b.e.at - a.e.at).slice(0, 7);
  if (!ev.length) return <p className="muted">No activity yet.</p>;
  return (
    <ul className="feed">
      {ev.map(({ c, e }, i) => (
        <li key={i} onClick={() => nav(`/complaint/${c.id}`)}>
          <i className={`dot s-${e.status}`} />
          <span className="grow">
            <b>{e.text}</b>
            <small>{c.title} · {e.by}</small>
          </span>
          <small>{timeAgo(e.at)}</small>
        </li>
      ))}
    </ul>
  );
}

function Workload({ complaints, staff }) {
  const items = staff.map((s) => {
    const a = complaints.filter((c) => c.assignedTo === s.id);
    const p = a.filter(isPending).length;
    const st = computeStats(a);
    return { key: s.id, label: s.name, value: p, display: `${p} open · ${st.avgFix ? st.avgFix.toFixed(1) : '-'}d avg` };
  });
  if (!items.length) return <p className="muted">No maintenance staff yet. Promote users from the Users page.</p>;
  return <Bars items={items} />;
}

function Queue({ complaints, mine, role, user, staff, nav, change }) {
  if (role === 'student') {
    const l = [...mine].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5);
    if (!l.length)
      return (
        <Empty title="You have not filed anything">
          <button className="btn primary" onClick={() => nav('/new')}>File your first complaint</button>
        </Empty>
      );
    return (
      <ul className="rows">
        {l.map((c) => (
          <li key={c.id} onClick={() => nav(`/complaint/${c.id}`)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && nav(`/complaint/${c.id}`)}>
            <span className="ico"><CategoryIcon id={c.category} /></span>
            <span className="grow"><b>{c.title}</b><small>{categoryOf(c.category).label} · {c.assignedToName ? `with ${c.assignedToName}` : 'waiting for assignment'}</small></span>
            <StatusBadge status={c.status} />
            <DaysBadge c={c} />
          </li>
        ))}
      </ul>
    );
  }
  if (role === 'staff') {
    const l = mine.filter(isPending).sort((a, b) => priorityOf(b.priority).rank - priorityOf(a.priority).rank || daysPending(b) - daysPending(a)).slice(0, 6);
    if (!l.length) return <p className="muted">Your queue is empty. Nice work! Look at the campus board for unassigned items.</p>;
    return (
      <ul className="rows">
        {l.map((c) => (
          <li key={c.id}>
            <span className="ico" onClick={() => nav(`/complaint/${c.id}`)}><CategoryIcon id={c.category} /></span>
            <span className="grow click" onClick={() => nav(`/complaint/${c.id}`)}>
              <b>{c.title}</b>
              <small>{c.block}, Room {c.room} {['high', 'urgent'].includes(c.priority) && <em className={`prio prio-${c.priority}`}>{priorityOf(c.priority).label}</em>}</small>
            </span>
            <DaysBadge c={c} />
            {c.status === 'open' ? (
              <button className="btn ghost sm" onClick={() => change(c, { status: 'in_progress' })}><Play size={13} /> Start</button>
            ) : (
              <button className="btn primary sm" onClick={() => change(c, { status: 'resolved' }, '')}><CheckCircle2 size={13} /> Resolve</button>
            )}
          </li>
        ))}
      </ul>
    );
  }
  const l = complaints.filter((c) => isPending(c) && (!c.assignedTo || daysPending(c) >= CAMPUS.overdueDays)).sort((a, b) => daysPending(b) - daysPending(a)).slice(0, 6);
  if (!l.length) return <p className="muted">Nothing overdue or unassigned. The campus is on track.</p>;
  return (
    <ul className="rows">
      {l.map((c) => (
        <li key={c.id}>
          <span className="ico" onClick={() => nav(`/complaint/${c.id}`)}><CategoryIcon id={c.category} /></span>
          <span className="grow click" onClick={() => nav(`/complaint/${c.id}`)}>
            <b>{c.title}</b>
            <small>{c.block}, Room {c.room} · {c.assignedToName || 'unassigned'}</small>
          </span>
          <DaysBadge c={c} />
          <select
            className="mini-select"
            value={c.assignedTo || ''}
            aria-label="Assign to"
            onChange={(e) => {
              const s = staff.find((x) => x.id === e.target.value);
              change(c, { assignedTo: s?.id || null, assignedToName: s?.name || null });
            }}
          >
            <option value="">Assign...</option>
            {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </li>
      ))}
    </ul>
  );
}
