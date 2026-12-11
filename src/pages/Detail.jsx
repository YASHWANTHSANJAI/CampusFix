import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ThumbsUp, Play, CheckCircle2, XCircle, RotateCcw, UserCheck, Send, Trash2, MapPin, UserRound, CalendarDays, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useShortcut } from '../context/ShortcutContext';
import { StatusBadge, DaysBadge, PriorityDot, Avatar, Hint, Empty, Panel } from '../components/ui';
import { CategoryIcon } from '../components/icons';
import { categoryOf, fmtDate, fmtDateTime, timeAgo, cx, isPending } from '../lib/util';
import { PRIORITIES } from '../config';

export default function Detail() {
  const { id } = useParams();
  const { user, complaints, ready, staff, change, comment, upvote, remove } = useApp();
  const nav = useNavigate();
  const c = complaints.find((x) => x.id === id);
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [zoom, setZoom] = useState(false);
  const box = useRef(null);

  const manage = user.role === 'staff' || user.role === 'warden';
  const owner = c && c.createdBy === user.id;
  const mineAssigned = c && c.assignedTo === user.id;

  useShortcut('item.back', () => nav('/board'), !zoom);
  useShortcut('item.upvote', () => c && upvote(c), !!c);
  useShortcut('item.comment', () => box.current?.focus(), !!c);
  useShortcut('item.start', () => c && c.status === 'open' && change(c, { status: 'in_progress' }, note).then(() => setNote('')), manage && !!c);
  useShortcut('item.resolve', () => c && isPending(c) && change(c, { status: 'resolved' }, note).then(() => setNote('')), manage && !!c);
  useShortcut('item.assign', () => c && change(c, { assignedTo: user.id, assignedToName: user.name }), user.role === 'staff' && !!c);

  useEffect(() => {
    if (!zoom) return undefined;
    const h = (e) => e.key === 'Escape' && setZoom(false);
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [zoom]);

  if (!ready) return <p className="muted">Loading...</p>;
  if (!c)
    return (
      <Empty title="Complaint not found">
        It may have been deleted. <button className="btn primary sm" onClick={() => nav('/board')}>Back to the board</button>
      </Empty>
    );

  const run = async (change_) => {
    await change(c, change_, note);
    setNote('');
  };
  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    await comment(c, text.trim());
    setText('');
  };
  const voted = c.upvotes?.includes(user.id);

  return (
    <div className="detail">
      <button className="btn ghost sm back" onClick={() => nav('/board')}>
        <ArrowLeft size={15} /> Board <Hint id="item.back" />
      </button>

      <div className="detail-grid">
        <div className="col">
          <Panel className="d-main">
            <div className="row gap8 wrap">
              <StatusBadge status={c.status} />
              <PriorityDot priority={c.priority} />
              <span className="chip"><CategoryIcon id={c.category} size={13} /> {categoryOf(c.category).label}</span>
            </div>
            <h1 className="d-title">{c.title}</h1>
            <ul className="meta-list">
              <li><MapPin size={15} /> {c.block}, Room {c.room}</li>
              <li><UserRound size={15} /> {c.createdByName}</li>
              <li><CalendarDays size={15} /> Filed {fmtDate(c.createdAt)}</li>
            </ul>
            {c.photo && (
              <button className="photo" onClick={() => setZoom(true)} aria-label="Enlarge photo">
                <img src={c.photo} alt="Complaint" />
              </button>
            )}
            {c.description && <p className="desc">{c.description}</p>}
          </Panel>

          <Panel title="Timeline">
            <ol className="timeline">
              {[...(c.timeline || [])].reverse().map((e, i) => (
                <li key={i} className={`s-${e.status}`}>
                  <i className="dot" />
                  <div>
                    <b>{e.text}</b>
                    {e.note && <p className="note">{e.note}</p>}
                    <small>{e.by} · {fmtDateTime(e.at)}</small>
                  </div>
                </li>
              ))}
            </ol>
          </Panel>

          <Panel title={`Comments (${c.comments?.length || 0})`}>
            <ul className="comments">
              {(c.comments || []).map((m, i) => (
                <li key={i}>
                  <Avatar user={{ name: m.name }} size={30} />
                  <div>
                    <b>{m.name}</b> {m.role !== 'student' && <span className="chip small">{m.role}</span>} <small className="muted">{timeAgo(m.at)}</small>
                    <p>{m.text}</p>
                  </div>
                </li>
              ))}
              {!c.comments?.length && <li className="muted">No comments yet.</li>}
            </ul>
            <form className="comment-form" onSubmit={send}>
              <textarea ref={box} rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a comment or extra detail..." onKeyDown={(e) => (e.ctrlKey || e.metaKey) && e.key === 'Enter' && send(e)} />
              <button className="btn primary" disabled={!text.trim()}><Send size={15} /> Post <Hint id="item.comment" /></button>
            </form>
          </Panel>
        </div>

        <div className="col">
          <Panel className="d-side">
            <DaysBadge c={c} big />
            <button className={cx('btn wide', voted ? 'primary' : 'ghost')} onClick={() => upvote(c)}>
              <ThumbsUp size={16} /> {voted ? 'You backed this' : 'Me too'} · {c.upvotes?.length || 0} <Hint id="item.upvote" />
            </button>
            <dl className="kv">
              <dt>Assigned to</dt><dd>{c.assignedToName || 'Not assigned yet'}</dd>
              <dt>Last update</dt><dd>{timeAgo(c.updatedAt)}</dd>
              {c.resolvedAt && <><dt>Closed</dt><dd>{fmtDate(c.resolvedAt)}</dd></>}
            </dl>
            {owner && c.status === 'resolved' && (
              <button className="btn ghost wide" onClick={() => change(c, { status: 'open' }, 'Reopened: the problem is still there.')}>
                <RotateCcw size={15} /> Not fixed? Reopen
              </button>
            )}
          </Panel>

          {manage && (
            <Panel title="Manage">
              <label className="field">
                <span className="lbl-t">Note for the timeline <small className="muted">(optional)</small></span>
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Replaced capacitor" />
              </label>
              <div className="actions">
                {c.status === 'open' && <button className="btn ghost" onClick={() => run({ status: 'in_progress' })}><Play size={15} /> Start work <Hint id="item.start" /></button>}
                {isPending(c) && <button className="btn primary" onClick={() => run({ status: 'resolved' })}><CheckCircle2 size={15} /> Mark resolved <Hint id="item.resolve" /></button>}
                {isPending(c) && user.role === 'warden' && <button className="btn ghost danger" onClick={() => run({ status: 'rejected' })}><XCircle size={15} /> Reject</button>}
                {!isPending(c) && <button className="btn ghost" onClick={() => run({ status: 'open' })}><RotateCcw size={15} /> Reopen</button>}
              </div>
              {user.role === 'staff' ? (
                <button className="btn ghost wide" onClick={() => run(mineAssigned ? { assignedTo: null } : { assignedTo: user.id, assignedToName: user.name })}>
                  <UserCheck size={15} /> {mineAssigned ? 'Unassign me' : 'Assign to me'} <Hint id="item.assign" />
                </button>
              ) : (
                <label className="field">
                  <span className="lbl-t">Assign to</span>
                  <select
                    value={c.assignedTo || ''}
                    onChange={(e) => {
                      const s = staff.find((x) => x.id === e.target.value);
                      run({ assignedTo: s?.id || null, assignedToName: s?.name || null });
                    }}
                  >
                    <option value="">Unassigned</option>
                    {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </label>
              )}
              <label className="field">
                <span className="lbl-t">Priority</span>
                <select value={c.priority} onChange={(e) => run({ priority: e.target.value })}>
                  {PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                </select>
              </label>
              {user.role === 'warden' && (
                <button
                  className="btn ghost danger wide"
                  onClick={async () => {
                    if (window.confirm('Delete this complaint permanently?')) {
                      await remove(c);
                      nav('/board');
                    }
                  }}
                >
                  <Trash2 size={15} /> Delete complaint
                </button>
              )}
            </Panel>
          )}
        </div>
      </div>

      {zoom && (
        <div className="overlay" onClick={() => setZoom(false)}>
          <img className="zoom" src={c.photo} alt="Complaint enlarged" />
          <button className="icon-btn close-zoom" aria-label="Close"><X size={20} /></button>
        </div>
      )}
    </div>
  );
}
