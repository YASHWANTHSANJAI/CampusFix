import { useState } from 'react';
import { Eye, EyeOff, GraduationCap, HardHat, ShieldCheck, Camera, Timer, Users2 } from 'lucide-react';
import { Logo } from '../components/icons';
import { useApp } from '../context/AppContext';
import { CAMPUS } from '../config';
import { cx } from '../lib/util';

export default function Login() {
  const { signIn, signUp, demoLogin, backend } = useApp();
  const [mode, setMode] = useState('in');
  const [f, setF] = useState({ name: '', email: '', password: '', block: CAMPUS.blocks[0], room: '' });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      if (mode === 'in') await signIn(f.email, f.password);
      else {
        if (!f.name.trim() || !f.room.trim()) throw new Error('Please enter your name and room number.');
        await signUp(f);
      }
    } catch (ex) {
      setErr(ex.message);
    }
    setBusy(false);
  };

  return (
    <div className="login">
      <section className="hero">
        <div className="hero-logo">
          <Logo size={78} />
        </div>
        <h1 className="glitch">CampusFix</h1>
        <p className="lead">Report it. Track it. See the days pending, in public.</p>
        <ul className="feats">
          <li><Camera size={18} /> File a complaint with a photo and your room number in under a minute</li>
          <li><Timer size={18} /> A public days-pending counter keeps every issue visible until it is fixed</li>
          <li><Users2 size={18} /> Students, maintenance staff and wardens each get their own live dashboard</li>
        </ul>
        <p className="muted small">{CAMPUS.name}</p>
      </section>

      <section className="card auth">
        <div className="tabs">
          <button className={cx(mode === 'in' && 'on')} onClick={() => setMode('in')}>Sign in</button>
          <button className={cx(mode === 'up' && 'on')} onClick={() => setMode('up')}>Create account</button>
        </div>
        <form onSubmit={submit}>
          {mode === 'up' && (
            <label>
              Full name
              <input value={f.name} onChange={set('name')} autoComplete="name" required />
            </label>
          )}
          <label>
            Email
            <input type="email" value={f.email} onChange={set('email')} autoComplete="email" required />
          </label>
          <label>
            Password
            <span className="pw">
              <input type={show ? 'text' : 'password'} value={f.password} onChange={set('password')} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} required={backend.mode === 'firebase'} minLength={backend.mode === 'firebase' ? 6 : 0} />
              <button type="button" className="icon-btn" onClick={() => setShow(!show)} aria-label="Show password">
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </span>
          </label>
          {mode === 'up' && (
            <div className="grid2">
              <label>
                Hostel / block
                <select value={f.block} onChange={set('block')}>
                  {CAMPUS.blocks.map((b) => <option key={b}>{b}</option>)}
                </select>
              </label>
              <label>
                Room no.
                <input value={f.room} onChange={set('room')} required />
              </label>
            </div>
          )}
          {err && <p className="error">{err}</p>}
          <button className="btn primary wide" disabled={busy}>{busy ? 'Please wait...' : mode === 'in' ? 'Sign in' : 'Create student account'}</button>
          {mode === 'up' && <p className="muted small">New accounts are students. A warden can promote staff and wardens later.</p>}
        </form>

        {backend.mode === 'demo' && (
          <div className="demo-box">
            <p><b>Demo mode.</b> Explore every role instantly. Data stays in this browser.</p>
            <div className="grid3">
              <button className="btn ghost" onClick={() => demoLogin('student')}><GraduationCap size={16} /> Student</button>
              <button className="btn ghost" onClick={() => demoLogin('staff')}><HardHat size={16} /> Staff</button>
              <button className="btn ghost" onClick={() => demoLogin('warden')}><ShieldCheck size={16} /> Warden</button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
