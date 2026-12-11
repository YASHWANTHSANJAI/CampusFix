import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Check, Download, Upload, RotateCcw, Plus, X, Camera, Keyboard } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useSettings, DEFAULTS } from '../context/SettingsContext';
import { useShortcutCtx } from '../context/ShortcutContext';
import { useToast } from '../context/ToastContext';
import { THEMES, FONTS, BACKGROUNDS } from '../lib/themes';
import { SHORTCUTS, keysFor, tokenOf, conflicts } from '../lib/shortcuts';
import { Avatar, Kbd, Panel } from '../components/ui';
import { CAMPUS } from '../config';
import { compressImage, cx } from '../lib/util';

function Slider({ label, value, min, max, step = 1, unit = '', onChange }) {
  return (
    <label className="slider">
      <span>{label} <b>{value}{unit}</b></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}
function Toggle({ label, desc, value, onChange }) {
  return (
    <button type="button" className="toggle-row" onClick={() => onChange(!value)} role="switch" aria-checked={value}>
      <span><b>{label}</b>{desc && <small>{desc}</small>}</span>
      <i className={cx('switch', value && 'on')}><u /></i>
    </button>
  );
}

function Recorder({ id }) {
  const { settings, update } = useSettings();
  const { recording } = useShortcutCtx();
  const toast = useToast();
  const [rec, setRec] = useState(false);
  const [buf, setBuf] = useState([]);
  const timer = useRef(null);
  const keys = keysFor(id, settings.shortcuts);
  const overridden = Boolean(settings.shortcuts[id]);
  const setKeys = (arr) => update((s) => ({ shortcuts: { ...s.shortcuts, [id]: arr } }));

  const finish = (tokens) => {
    const binding = tokens.join(' ');
    setRec(false);
    setBuf([]);
    recording.current = false;
    if (!binding) return;
    const clash = conflicts(binding, id, settings.shortcuts);
    if (clash.length) return toast(`"${binding}" is already used by "${clash[0].label}"`, 'err');
    if (keys.includes(binding)) return;
    setKeys([...keys, binding]);
  };

  useEffect(() => {
    if (!rec) return undefined;
    recording.current = true;
    let tokens = [];
    const onKey = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const t = tokenOf(e);
      if (!t) return;
      if (t === 'escape' && !tokens.length) {
        setRec(false);
        recording.current = false;
        return;
      }
      tokens = [...tokens, t];
      setBuf(tokens);
      clearTimeout(timer.current);
      if (t.includes('ctrl') || t.includes('alt') || tokens.length >= 3) finish(tokens);
      else timer.current = setTimeout(() => finish(tokens), 900);
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      clearTimeout(timer.current);
      recording.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rec]);

  return (
    <div className="row gap6 wrap rec">
      {keys.map((k) => (
        <span key={k} className="keychip">
          <Kbd binding={k} />
          <button onClick={() => setKeys(keys.filter((x) => x !== k))} aria-label={`Remove ${k}`}><X size={11} /></button>
        </span>
      ))}
      {rec ? (
        <span className="keychip recording">{buf.length ? buf.join(' ') : 'press keys...'}</span>
      ) : (
        <button className="chip btn-chip" onClick={() => setRec(true)}><Plus size={12} /> Add</button>
      )}
      {overridden && (
        <button className="link" onClick={() => update((s) => { const n = { ...s.shortcuts }; delete n[id]; return { shortcuts: n }; })}>
          <RotateCcw size={12} /> Default
        </button>
      )}
    </div>
  );
}

export default function SettingsPage() {
  const { user, updateProfile, backend, resetDemo } = useApp();
  const { settings, update, reset, exportJSON, importJSON } = useSettings();
  const toast = useToast();
  const loc = useLocation();
  const [name, setName] = useState(user.name);
  const [block, setBlock] = useState(user.block || '');
  const [room, setRoom] = useState(user.room || '');
  const fileRef = useRef(null);
  const photoRef = useRef(null);

  useEffect(() => {
    if (loc.hash) document.getElementById(loc.hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [loc.hash]);

  const dl = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([exportJSON()], { type: 'application/json' }));
    a.download = 'campusfix-settings.json';
    a.click();
  };
  const imp = async (f) => {
    try {
      importJSON(await f.text());
      toast('Settings imported');
    } catch (e) {
      toast(e.message || 'Could not read that file', 'err');
    }
  };
  const groups = [...new Set(SHORTCUTS.map((s) => s.group))];
  const sc = settings.shortcuts;

  return (
    <div className="settings">
      <div className="page-head">
        <div>
          <h1>Settings and customization</h1>
          <p className="muted">Changes apply instantly and are saved on this device.</p>
        </div>
        <button className="btn ghost" onClick={() => { reset(); toast('Appearance reset to defaults'); }}><RotateCcw size={15} /> Reset all</button>
      </div>

      <Panel title="Profile" className="sec" id="profile">
        <span id="profile" />
        <div className="profile-row">
          <div className="avatar-edit">
            <Avatar user={user} size={84} />
            <button className="icon-btn" onClick={() => photoRef.current?.click()} aria-label="Change photo"><Camera size={15} /></button>
            <input ref={photoRef} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) updateProfile({ photo: await compressImage(f, 220, 0.8) }); }} />
          </div>
          <div className="grow form-lite">
            <label className="field"><span className="lbl-t">Name</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
            {user.role === 'student' && (
              <div className="grid2">
                <label className="field"><span className="lbl-t">Hostel / block</span><select value={block} onChange={(e) => setBlock(e.target.value)}>{CAMPUS.blocks.map((b) => <option key={b}>{b}</option>)}</select></label>
                <label className="field"><span className="lbl-t">Room</span><input value={room} onChange={(e) => setRoom(e.target.value)} /></label>
              </div>
            )}
            <div className="row gap8">
              <button className="btn primary sm" onClick={() => updateProfile({ name: name.trim() || user.name, block, room })}><Check size={14} /> Save profile</button>
              {user.photo && <button className="btn ghost sm" onClick={() => updateProfile({ photo: '' })}>Remove photo</button>}
            </div>
          </div>
        </div>
      </Panel>

      <Panel title="Colour theme" className="sec">
        <div className="theme-grid">
          {THEMES.map((t) => (
            <button key={t.id} className={cx('theme-card', settings.theme === t.id && !settings.customAccent && 'on')} onClick={() => update({ theme: t.id, customAccent: null })} style={{ '--a': t.accent, '--b': t.accent2, '--bg': t.bg1 }}>
              <span className="swatch"><i /><i /></span>
              <b>{t.name}</b>
              {settings.theme === t.id && !settings.customAccent && <Check size={14} />}
            </button>
          ))}
        </div>
        <div className="row gap12 wrap accent-row">
          <label className="row gap8"><input type="color" value={settings.customAccent || THEMES.find((t) => t.id === settings.theme).accent} onChange={(e) => update({ customAccent: e.target.value })} /> <span><b>Custom accent colour</b><small className="muted block">Overrides the theme accent</small></span></label>
          {settings.customAccent && <button className="btn ghost sm" onClick={() => update({ customAccent: null })}>Use theme colour</button>}
        </div>
      </Panel>

      <Panel title="Animated background" className="sec">
        <div className="bg-grid">
          {BACKGROUNDS.map((b) => (
            <button key={b.id} className={cx('bg-card', settings.bg === b.id && 'on')} onClick={() => update({ bg: b.id })}>
              <b>{b.name}</b><small>{b.desc}</small>
            </button>
          ))}
        </div>
        <div className="grid2">
          <Slider label="Background intensity" value={settings.bgIntensity} min={10} max={100} unit="%" onChange={(v) => update({ bgIntensity: v })} />
          <Slider label="Glass blur" value={settings.blur} min={0} max={32} unit="px" onChange={(v) => update({ blur: v })} />
        </div>
        <Toggle label="Cursor glow" desc="A soft light that follows your pointer" value={settings.cursorGlow} onChange={(v) => update({ cursorGlow: v })} />
      </Panel>

      <Panel title="Interface" className="sec">
        <div className="font-grid">
          {FONTS.map((f) => (
            <button key={f.id} className={cx('font-card', settings.font === f.id && 'on')} onClick={() => update({ font: f.id })} style={{ fontFamily: f.head }}>
              <b>{f.name}</b><span style={{ fontFamily: f.body }}>Fan not working, Room 214</span>
            </button>
          ))}
        </div>
        <div className="grid3">
          <Slider label="Text size" value={settings.fontScale} min={85} max={125} unit="%" onChange={(v) => update({ fontScale: v })} />
          <Slider label="Corner roundness" value={settings.radius} min={2} max={28} unit="px" onChange={(v) => update({ radius: v })} />
          <div className="field">
            <span className="lbl-t">Density</span>
            <div className="seg">
              {['comfortable', 'compact'].map((d) => <button key={d} className={cx(settings.density === d && 'on')} onClick={() => update({ density: d })}>{d}</button>)}
            </div>
          </div>
        </div>
        <Toggle label="Reduce motion" desc="Turns off background animation and transitions" value={settings.motion === 'reduced'} onChange={(v) => update({ motion: v ? 'reduced' : 'full' })} />
        <Toggle label="Show shortcut hints" desc="Little key badges next to buttons and menus" value={settings.showHints} onChange={(v) => update({ showHints: v })} />
      </Panel>

      <Panel title="Keyboard shortcuts" icon={<Keyboard size={17} />} className="sec">
        <span id="shortcuts" />
        <p className="muted small">Click <b>Add</b>, then press a key, a combo like Ctrl+J, or two keys in a row (like G then H). Remove or add as many as you like per action.</p>
        {groups.map((g) => (
          <div key={g} className="sc-group">
            <h4>{g}</h4>
            {SHORTCUTS.filter((s) => s.group === g).map((s) => (
              <div key={s.id} className="sc-row">
                <span>{s.label}</span>
                <Recorder id={s.id} />
              </div>
            ))}
          </div>
        ))}
        {Object.keys(sc).length > 0 && <button className="btn ghost sm" onClick={() => update({ shortcuts: {} })}><RotateCcw size={14} /> Restore all default shortcuts</button>}
      </Panel>

      <Panel title="Backup and data" className="sec">
        <div className="row gap8 wrap">
          <button className="btn ghost" onClick={dl}><Download size={15} /> Export my settings</button>
          <button className="btn ghost" onClick={() => fileRef.current?.click()}><Upload size={15} /> Import settings</button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && imp(e.target.files[0])} />
          {backend.mode === 'demo' && <button className="btn ghost danger" onClick={() => { if (window.confirm('Reset all demo complaints and users?')) { resetDemo(); toast('Demo data reset'); } }}>Reset demo data</button>}
        </div>
        <p className="muted small">Export includes theme, layout, dashboard widgets and shortcuts, so you can carry your setup to another device.</p>
      </Panel>
    </div>
  );
}
