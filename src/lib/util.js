import { CAMPUS, CATEGORIES, STATUSES, PRIORITIES } from '../config';

export const DAY = 86400000;
export const HOUR = 3600000;

export const statusOf = (id) => STATUSES.find((s) => s.id === id) || STATUSES[0];
export const categoryOf = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
export const priorityOf = (id) => PRIORITIES.find((p) => p.id === id) || PRIORITIES[1];

export const isPending = (c) => c.status === 'open' || c.status === 'in_progress';
export const isClosed = (c) => !isPending(c);

/** The public "days pending" number. Freezes once a complaint is closed. */
export function daysPending(c, t = Date.now()) {
  const end = isPending(c) ? t : c.resolvedAt || c.updatedAt || t;
  return Math.max(0, Math.floor((end - c.createdAt) / DAY));
}

export function pendingTone(days) {
  if (days >= CAMPUS.overdueDays) return 'late';
  if (days >= 3) return 'warn';
  return 'ok';
}

export function daysLabel(c) {
  const d = daysPending(c);
  if (isPending(c)) return d === 0 ? 'Today' : `${d}d pending`;
  return d === 0 ? 'Fixed same day' : `Closed in ${d}d`;
}

export function timeAgo(ts) {
  const s = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return fmtDate(ts);
}

export function fmtDate(ts) {
  return new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}
export function fmtDateTime(ts) {
  return new Date(ts).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function initials(name = '?') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

/** Resize a photo client-side so it fits comfortably inside a Firestore document. */
export function compressImage(file, max = 720, quality = 0.62) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      cv.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(cv.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read that image'));
    };
    img.src = url;
  });
}

/** Builds the Firestore/demo patch + timeline entry for a status/assignment change. */
export function buildUpdate(c, change, actor, note) {
  const t = Date.now();
  const patch = { updatedAt: t };
  const bits = [];
  if (change.status && change.status !== c.status) {
    patch.status = change.status;
    patch.resolvedAt = change.status === 'resolved' || change.status === 'rejected' ? t : null;
    bits.push(`Status: ${statusOf(c.status).label} → ${statusOf(change.status).label}`);
  }
  if (change.assignedTo !== undefined && change.assignedTo !== c.assignedTo) {
    patch.assignedTo = change.assignedTo || null;
    patch.assignedToName = change.assignedTo ? change.assignedToName : null;
    bits.push(change.assignedTo ? `Assigned to ${change.assignedToName}` : 'Unassigned');
    if (!change.status && c.status === 'open' && change.assignedTo) {
      /* assignment alone keeps it open until work starts */
    }
  }
  if (change.priority && change.priority !== c.priority) {
    patch.priority = change.priority;
    bits.push(`Priority: ${priorityOf(change.priority).label}`);
  }
  if (!bits.length && !note) return null;
  const entry = {
    at: t,
    by: actor.name,
    role: actor.role,
    text: bits.join(' · ') || 'Note',
    note: note || '',
    status: patch.status || c.status,
  };
  return { patch, entry };
}

export function computeStats(list) {
  const pending = list.filter(isPending);
  const closed = list.filter((c) => c.status === 'resolved');
  const mean = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
  const pendDays = pending.map((c) => daysPending(c));
  const fixDays = closed.map((c) => ((c.resolvedAt || c.updatedAt) - c.createdAt) / DAY);
  return {
    total: list.length,
    open: list.filter((c) => c.status === 'open').length,
    inProgress: list.filter((c) => c.status === 'in_progress').length,
    resolved: closed.length,
    rejected: list.filter((c) => c.status === 'rejected').length,
    pending: pending.length,
    overdue: pending.filter((c) => daysPending(c) >= CAMPUS.overdueDays).length,
    avgPending: mean(pendDays),
    oldest: pendDays.length ? Math.max(...pendDays) : 0,
    avgFix: mean(fixDays),
    unassigned: pending.filter((c) => !c.assignedTo).length,
  };
}

export function countBy(list, fn) {
  const m = new Map();
  list.forEach((c) => {
    const k = fn(c);
    m.set(k, (m.get(k) || 0) + 1);
  });
  return m;
}

/** Daily created/resolved counts for the last `days` days (oldest first). */
export function trendSeries(list, days) {
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  const start = end.getTime() - days * DAY;
  const labels = [];
  const created = Array(days).fill(0);
  const resolved = Array(days).fill(0);
  for (let i = 0; i < days; i++) {
    labels.push(new Date(start + (i + 1) * DAY - 1).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }));
  }
  const idx = (ts) => Math.floor((ts - start - 1) / DAY);
  list.forEach((c) => {
    const i = idx(c.createdAt);
    if (i >= 0 && i < days) created[i]++;
    if (c.status === 'resolved' && c.resolvedAt) {
      const j = idx(c.resolvedAt);
      if (j >= 0 && j < days) resolved[j]++;
    }
  });
  return { labels, created, resolved };
}

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function words(s = '') {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
}

export function cx(...a) {
  return a.filter(Boolean).join(' ');
}
