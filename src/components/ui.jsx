import { ThumbsUp, MessageSquare, MapPin, Clock } from 'lucide-react';
import { CategoryIcon } from './icons';
import { statusOf, categoryOf, priorityOf, daysPending, daysLabel, pendingTone, isPending, timeAgo, initials, cx } from '../lib/util';
import { prettyToken } from '../lib/shortcuts';
import { useSettings } from '../context/SettingsContext';
import { keysFor } from '../lib/shortcuts';

export function Kbd({ binding }) {
  if (!binding) return null;
  return (
    <span className="kbd-group">
      {binding.split(' ').map((seq, i) => (
        <kbd key={i}>{prettyToken(seq)}</kbd>
      ))}
    </span>
  );
}

/** Shows the user's current first binding for a shortcut id (respecting remaps). */
export function Hint({ id }) {
  const { settings } = useSettings();
  if (!settings.showHints) return null;
  const k = keysFor(id, settings.shortcuts)[0];
  return k ? <Kbd binding={k} /> : null;
}

export function StatusBadge({ status }) {
  const s = statusOf(status);
  return (
    <span className="badge" style={{ '--c': s.color }}>
      <i /> {s.label}
    </span>
  );
}

export function PriorityDot({ priority }) {
  const p = priorityOf(priority);
  if (p.id === 'normal') return null;
  return <span className={`prio prio-${p.id}`}>{p.label}</span>;
}

export function DaysBadge({ c, big }) {
  const d = daysPending(c);
  const tone = isPending(c) ? pendingTone(d) : 'done';
  return (
    <span className={cx('days', `tone-${tone}`, big && 'big')} title="Days since the complaint was filed">
      <Clock size={big ? 18 : 13} />
      {big ? (
        <>
          <b>{d}</b>
          <small>{isPending(c) ? (d === 1 ? 'day pending' : 'days pending') : d === 1 ? 'day to close' : 'days to close'}</small>
        </>
      ) : (
        daysLabel(c)
      )}
    </span>
  );
}

export function Avatar({ user, size = 34 }) {
  const name = user?.name || user?.createdByName || '?';
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {user?.photo ? <img src={user.photo} alt="" /> : initials(name)}
    </span>
  );
}

export function ComplaintCard({ c, me, selected, onOpen, onUpvote, index = 0 }) {
  const cat = categoryOf(c.category);
  const voted = c.upvotes?.includes(me.id);
  return (
    <article
      className={cx('card complaint', selected && 'selected', isPending(c) && pendingTone(daysPending(c)) === 'late' && 'late')}
      style={{ '--i': Math.min(index, 14) }}
      data-cid={c.id}
      onClick={() => onOpen(c)}
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && e.target === e.currentTarget && onOpen(c)}
    >
      <div className="thumb">{c.photo ? <img src={c.photo} alt="" loading="lazy" /> : <CategoryIcon id={c.category} size={26} />}</div>
      <div className="body">
        <div className="row between wrap">
          <StatusBadge status={c.status} />
          <DaysBadge c={c} />
        </div>
        <h3>{c.title}</h3>
        <p className="meta">
          <MapPin size={13} /> {c.block}, Room {c.room} <span className="dot">·</span> {cat.label} <span className="dot">·</span> {timeAgo(c.createdAt)}
        </p>
        <div className="row between">
          <div className="row gap6">
            <PriorityDot priority={c.priority} />
            {c.assignedToName && <span className="chip small">{c.assignedToName}</span>}
          </div>
          <div className="row gap8">
            <span className="stat" title="Comments">
              <MessageSquare size={14} /> {c.comments?.length || 0}
            </span>
            <button
              className={cx('upvote', voted && 'on')}
              onClick={(e) => {
                e.stopPropagation();
                onUpvote(c);
              }}
              aria-pressed={voted}
              title="Me too, upvote"
            >
              <ThumbsUp size={14} /> {c.upvotes?.length || 0}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function Empty({ icon, title, children }) {
  return (
    <div className="empty">
      {icon}
      <h3>{title}</h3>
      <p className="muted">{children}</p>
    </div>
  );
}

export function Panel({ title, icon, actions, children, className, span }) {
  return (
    <section className={cx('card panel', className)} style={span ? { '--span': span } : undefined}>
      {(title || actions) && (
        <header className="panel-head">
          <h2>
            {icon}
            {title}
          </h2>
          <div className="row gap6">{actions}</div>
        </header>
      )}
      {children}
    </section>
  );
}

export function Spinner() {
  return <div className="spinner" role="progressbar" aria-label="Loading" />;
}
