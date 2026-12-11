import { X } from 'lucide-react';
import { SHORTCUTS, keysFor } from '../lib/shortcuts';
import { useSettings } from '../context/SettingsContext';
import { Kbd } from './ui';
import { useNavigate } from 'react-router-dom';

export default function ShortcutHelp({ open, onClose }) {
  const { settings } = useSettings();
  const nav = useNavigate();
  if (!open) return null;
  const groups = [...new Set(SHORTCUTS.map((s) => s.group))];
  return (
    <div className="overlay" onMouseDown={onClose}>
      <div className="help card" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Keyboard shortcuts">
        <header className="panel-head">
          <h2>Keyboard shortcuts</h2>
          <div className="row gap8">
            <button
              className="btn ghost sm"
              onClick={() => {
                onClose();
                nav('/settings#shortcuts');
              }}
            >
              Customize
            </button>
            <button className="icon-btn" onClick={onClose} aria-label="Close">
              <X size={18} />
            </button>
          </div>
        </header>
        <div className="help-grid">
          {groups.map((g) => (
            <div key={g}>
              <h4>{g}</h4>
              <ul>
                {SHORTCUTS.filter((s) => s.group === g).map((s) => (
                  <li key={s.id}>
                    <span>{s.label}</span>
                    <span className="row gap6">
                      {keysFor(s.id, settings.shortcuts).map((k) => (
                        <Kbd key={k} binding={k} />
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="muted small">Sequences like <kbd>G</kbd> <kbd>D</kbd> mean press the keys one after another. Shortcuts pause while you type in a field.</p>
      </div>
    </div>
  );
}
