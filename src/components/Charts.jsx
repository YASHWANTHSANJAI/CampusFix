import { useState } from 'react';

/** Interactive donut. Hover a slice to preview, click to drill in. */
export function Donut({ data, size = 170, onSelect, centerLabel = 'total' }) {
  const [hover, setHover] = useState(null);
  const total = data.reduce((a, d) => a + d.value, 0);
  const R = size / 2 - 14;
  const C = 2 * Math.PI * R;
  let offset = 0;
  const active = hover != null ? data[hover] : null;
  return (
    <div className="donut-wrap">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Status breakdown">
        <circle cx={size / 2} cy={size / 2} r={R} fill="none" stroke="rgb(var(--accent-rgb) / 0.08)" strokeWidth="16" />
        {total > 0 &&
          data.map((d, i) => {
            const len = (d.value / total) * C;
            const el = (
              <circle
                key={d.key}
                cx={size / 2}
                cy={size / 2}
                r={R}
                fill="none"
                stroke={d.color}
                strokeWidth={hover === i ? 22 : 16}
                strokeDasharray={`${Math.max(0, len - 2)} ${C - Math.max(0, len - 2)}`}
                strokeDashoffset={-offset}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
                style={{ transition: 'stroke-width .2s', cursor: onSelect ? 'pointer' : 'default', opacity: hover != null && hover !== i ? 0.45 : 1 }}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onClick={() => onSelect?.(d)}
              />
            );
            offset += len;
            return el;
          })}
        <text x="50%" y="48%" textAnchor="middle" className="donut-num">
          {active ? active.value : total}
        </text>
        <text x="50%" y="62%" textAnchor="middle" className="donut-sub">
          {active ? active.label : centerLabel}
        </text>
      </svg>
      <ul className="legend">
        {data.map((d, i) => (
          <li key={d.key} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onClick={() => onSelect?.(d)} className={onSelect ? 'click' : ''}>
            <i style={{ background: d.color }} />
            <span>{d.label}</span>
            <b>{d.value}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Horizontal bars, clickable. */
export function Bars({ items, onSelect, max, empty = 'Nothing here yet' }) {
  const m = max || Math.max(1, ...items.map((i) => i.value));
  if (!items.length || items.every((i) => !i.value)) return <p className="muted small">{empty}</p>;
  return (
    <ul className="bars">
      {items.map((it) => (
        <li key={it.key} className={onSelect ? 'click' : ''} onClick={() => onSelect?.(it)} title={it.title || ''}>
          <span className="bar-label">
            {it.icon}
            {it.label}
          </span>
          <span className="bar-track">
            <span className="bar-fill" style={{ width: `${(it.value / m) * 100}%`, background: it.color || 'linear-gradient(90deg,var(--accent),var(--accent2))' }} />
          </span>
          <b>{it.display ?? it.value}</b>
        </li>
      ))}
    </ul>
  );
}

/** Multi-series line chart with a hover crosshair + tooltip. */
export function LineChart({ labels, series, height = 210 }) {
  const [hi, setHi] = useState(null);
  const W = 640;
  const H = height;
  const pad = { l: 30, r: 12, t: 14, b: 26 };
  const n = labels.length;
  const max = Math.max(3, ...series.flatMap((s) => s.values));
  const x = (i) => pad.l + (i / Math.max(1, n - 1)) * (W - pad.l - pad.r);
  const y = (v) => H - pad.b - (v / max) * (H - pad.t - pad.b);
  const ticks = [0, Math.ceil(max / 2), max];
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    setHi(Math.max(0, Math.min(n - 1, Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (n - 1)))));
  };
  const step = Math.ceil(n / 7);
  return (
    <div className="line-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} onMouseMove={onMove} onMouseLeave={() => setHi(null)} role="img" aria-label="Complaints per day">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="grid-line" />
            <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" className="axis">
              {t}
            </text>
          </g>
        ))}
        {labels.map((l, i) =>
          i % step === 0 || i === n - 1 ? (
            <text key={i} x={x(i)} y={H - 6} textAnchor="middle" className="axis">
              {l}
            </text>
          ) : null,
        )}
        {series.map((s) => {
          const pts = s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
          const area = `${x(0)},${y(0)} ${pts} ${x(n - 1)},${y(0)}`;
          return (
            <g key={s.key}>
              <polygon points={area} fill={s.color} opacity="0.09" />
              <polyline points={pts} fill="none" stroke={s.color} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" className="draw" />
              {hi != null && <circle cx={x(hi)} cy={y(s.values[hi])} r="4.5" fill={s.color} stroke="var(--bg0)" strokeWidth="2" />}
            </g>
          );
        })}
        {hi != null && <line x1={x(hi)} x2={x(hi)} y1={pad.t} y2={H - pad.b} className="cross" />}
      </svg>
      {hi != null && (
        <div className="tip" style={{ left: `${(x(hi) / W) * 100}%` }}>
          <b>{labels[hi]}</b>
          {series.map((s) => (
            <span key={s.key}>
              <i style={{ background: s.color }} />
              {s.label}: {s.values[hi]}
            </span>
          ))}
        </div>
      )}
      <div className="legend row">
        {series.map((s) => (
          <span key={s.key}>
            <i style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function Spark({ values, color = 'var(--accent)', w = 90, h = 28 }) {
  const max = Math.max(1, ...values);
  const n = values.length;
  if (n < 2) return null;
  const pts = values.map((v, i) => `${(i / (n - 1)) * w},${h - 2 - (v / max) * (h - 4)}`).join(' ');
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="spark" aria-hidden>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Ring({ value, size = 120, label, sub }) {
  const R = size / 2 - 10;
  const C = 2 * Math.PI * R;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="ring" style={{ width: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <linearGradient id="ringg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--accent)" />
            <stop offset="1" stopColor="var(--accent2)" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={R} fill="none" stroke="rgb(var(--accent-rgb) / 0.1)" strokeWidth="10" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={R}
          fill="none"
          stroke="url(#ringg)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${C * v} ${C}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dasharray .8s cubic-bezier(.2,.8,.2,1)' }}
        />
        <text x="50%" y="52%" textAnchor="middle" className="donut-num">
          {label}
        </text>
      </svg>
      {sub && <p className="muted small center">{sub}</p>}
    </div>
  );
}
