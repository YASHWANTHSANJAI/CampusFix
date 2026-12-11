import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ImagePlus, Send, X, Lightbulb, ThumbsUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { useShortcut } from '../context/ShortcutContext';
import { CATEGORIES, CAMPUS, PRIORITIES } from '../config';
import { CategoryIcon } from '../components/icons';
import { Hint, DaysBadge } from '../components/ui';
import { compressImage, isPending, words, cx } from '../lib/util';

export default function NewComplaint() {
  const { user, complaints, createComplaint, upvote } = useApp();
  const toast = useToast();
  const nav = useNavigate();
  const [f, setF] = useState({ title: '', description: '', category: 'electrical', priority: 'normal', block: user.block || CAMPUS.blocks[0], room: user.room || '', photo: '' });
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const file = useRef(null);
  const formRef = useRef(null);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));

  const addPhoto = async (fl) => {
    if (!fl || !fl.type.startsWith('image/')) return toast('Please choose an image file', 'err');
    try {
      set('photo', await compressImage(fl));
    } catch (e) {
      toast(e.message, 'err');
    }
  };

  const similar = useMemo(() => {
    const w = words(f.title);
    if (w.length < 1) return [];
    return complaints
      .filter(isPending)
      .filter((c) => c.block === f.block && (c.category === f.category || words(c.title).some((x) => w.includes(x))))
      .map((c) => ({ c, score: words(c.title).filter((x) => w.includes(x)).length + (c.category === f.category ? 1 : 0) }))
      .filter((x) => x.score >= 2)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((x) => x.c);
  }, [f.title, f.block, f.category, complaints]);

  const submit = async (e) => {
    e?.preventDefault();
    if (busy) return;
    if (f.title.trim().length < 4) return toast('Give the problem a short title', 'err');
    if (!f.room.trim()) return toast('Room number is required', 'err');
    setBusy(true);
    const id = await createComplaint({ ...f, title: f.title.trim(), description: f.description.trim(), room: f.room.trim() });
    setBusy(false);
    if (id) nav(`/complaint/${id}`);
  };
  useShortcut('form.submit', () => submit());

  return (
    <div className="narrow">
      <div className="page-head">
        <div>
          <h1>New complaint</h1>
          <p className="muted">Everyone on campus will see it, along with how many days it stays pending.</p>
        </div>
      </div>
      <form ref={formRef} className="card form" onSubmit={submit}>
        <div className="field">
          <span className="lbl-t">What is the problem?</span>
          <div className="cat-grid">
            {CATEGORIES.map((c) => (
              <button type="button" key={c.id} className={cx('cat', f.category === c.id && 'on')} onClick={() => set('category', c.id)}>
                <CategoryIcon id={c.id} size={22} />
                <b>{c.label}</b>
                <small>{c.hint}</small>
              </button>
            ))}
          </div>
        </div>

        <label className="field">
          <span className="lbl-t">Title</span>
          <input value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Ceiling fan not working" maxLength={90} autoFocus />
        </label>

        {similar.length > 0 && (
          <div className="similar">
            <p><Lightbulb size={15} /> Someone may have reported this already. Upvote instead of filing a duplicate:</p>
            {similar.map((c) => (
              <div key={c.id} className="row between sim-row">
                <span className="grow click" onClick={() => nav(`/complaint/${c.id}`)}><b>{c.title}</b><small>{c.block}, Room {c.room}</small></span>
                <DaysBadge c={c} />
                <button type="button" className="upvote" onClick={() => upvote(c)}><ThumbsUp size={13} /> {c.upvotes?.length || 0}</button>
              </div>
            ))}
          </div>
        )}

        <label className="field">
          <span className="lbl-t">Details <small className="muted">(optional)</small></span>
          <textarea rows={4} value={f.description} onChange={(e) => set('description', e.target.value)} placeholder="Since when? Anything the staff should know before visiting?" />
        </label>

        <div className="grid3">
          <label className="field">
            <span className="lbl-t">Hostel / block</span>
            <select value={f.block} onChange={(e) => set('block', e.target.value)}>
              {CAMPUS.blocks.map((b) => <option key={b}>{b}</option>)}
            </select>
          </label>
          <label className="field">
            <span className="lbl-t">Room number</span>
            <input value={f.room} onChange={(e) => set('room', e.target.value)} placeholder="214" />
          </label>
          <label className="field">
            <span className="lbl-t">Priority</span>
            <select value={f.priority} onChange={(e) => set('priority', e.target.value)}>
              {PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}{p.id === 'urgent' ? ' (safety / health risk)' : ''}</option>)}
            </select>
          </label>
        </div>

        <div className="field">
          <span className="lbl-t">Photo <small className="muted">(strongly recommended)</small></span>
          {f.photo ? (
            <div className="photo-prev">
              <img src={f.photo} alt="Attached" />
              <button type="button" className="icon-btn" onClick={() => set('photo', '')} aria-label="Remove photo"><X size={16} /></button>
            </div>
          ) : (
            <div
              className={cx('drop', drag && 'on')}
              onClick={() => file.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); addPhoto(e.dataTransfer.files?.[0]); }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && file.current?.click()}
            >
              <ImagePlus size={26} />
              <b>Take or drop a photo</b>
              <small>Resized automatically so it uploads fast</small>
            </div>
          )}
          <input ref={file} type="file" accept="image/*" capture="environment" hidden onChange={(e) => addPhoto(e.target.files?.[0])} />
        </div>

        <div className="row between">
          <button type="button" className="btn ghost" onClick={() => nav(-1)}>Cancel</button>
          <button className="btn primary" disabled={busy}><Send size={16} /> {busy ? 'Filing...' : 'File complaint'} <Hint id="form.submit" /></button>
        </div>
      </form>
    </div>
  );
}
