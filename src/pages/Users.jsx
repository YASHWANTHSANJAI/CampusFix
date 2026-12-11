import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Avatar, Hint } from '../components/ui';
import { ROLES } from '../config';
import { fmtDate, cx } from '../lib/util';

export default function Users() {
  const { users, user, setRole, complaints } = useApp();
  const [q, setQ] = useState('');
  const [role, setR] = useState('');
  const list = useMemo(
    () => users.filter((u) => (!role || u.role === role) && `${u.name} ${u.email} ${u.block} ${u.room}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.role.localeCompare(b.role) || a.name.localeCompare(b.name)),
    [users, q, role],
  );
  const counts = ROLES.map((r) => ({ ...r, n: users.filter((u) => u.role === r.id).length }));
  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Users and roles</h1>
          <p className="muted">Promote trusted people to maintenance staff so they can be assigned complaints. New sign-ups are always students.</p>
        </div>
      </div>
      <div className="card filters">
        <div className="chips">
          <button className={cx('chip-btn', !role && 'on')} onClick={() => setR('')}>All ({users.length})</button>
          {counts.map((r) => <button key={r.id} className={cx('chip-btn', role === r.id && 'on')} onClick={() => setR(r.id)}>{r.label} ({r.n})</button>)}
        </div>
        <label className="search"><Search size={16} /><input data-search value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, room..." /><Hint id="ui.search" /></label>
      </div>
      <div className="card table-wrap">
        <table className="table">
          <thead><tr><th>Person</th><th>Location</th><th>Filed</th><th>Joined</th><th>Role</th></tr></thead>
          <tbody>
            {list.map((u) => (
              <tr key={u.id}>
                <td><div className="row gap8"><Avatar user={u} size={32} /><span><b>{u.name}</b><br /><small className="muted">{u.email}</small></span></div></td>
                <td>{u.block ? `${u.block}, ${u.room}` : <span className="muted">-</span>}</td>
                <td>{complaints.filter((c) => c.createdBy === u.id).length}</td>
                <td>{u.createdAt ? fmtDate(u.createdAt) : '-'}</td>
                <td>
                  <select value={u.role} disabled={u.id === user.id} onChange={(e) => setRole(u.id, e.target.value)} aria-label={`Role for ${u.name}`}>
                    {ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
