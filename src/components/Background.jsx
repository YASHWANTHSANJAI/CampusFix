import { useEffect, useRef } from 'react';
import { useSettings } from '../context/SettingsContext';

export default function Background() {
  const { settings } = useSettings();
  const ref = useRef(null);
  const glow = useRef(null);
  const { bg, bgIntensity, motion, theme, customAccent } = settings;

  useEffect(() => {
    const onMove = (e) => {
      if (glow.current) glow.current.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  useEffect(() => {
    const cv = ref.current;
    if (!cv || (bg !== 'swarm' && bg !== 'hex')) return undefined;
    const ctx = cv.getContext('2d');
    const css = getComputedStyle(document.documentElement);
    const A = css.getPropertyValue('--accent-rgb').trim().split(/\s+/).join(',');
    const B = css.getPropertyValue('--accent2-rgb').trim().split(/\s+/).join(',');
    const light = document.documentElement.dataset.mode === 'light';
    const k = bgIntensity / 100;
    const still = motion === 'reduced';
    let w = 0;
    let h = 0;
    let raf = 0;
    const mouse = { x: -999, y: -999 };
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      cv.width = w * dpr;
      cv.height = h * dpr;
      cv.style.width = w + 'px';
      cv.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      init();
    };
    const onMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    const onLeave = () => {
      mouse.x = mouse.y = -999;
    };

    let parts = [];
    let cells = [];
    const S = 36;
    function init() {
      if (bg === 'swarm') {
        const n = Math.round(((w * h) / 16000) * (0.35 + k));
        parts = Array.from({ length: n }, () => ({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          r: 1 + Math.random() * 1.6,
          c: Math.random() < 0.7 ? A : B,
        }));
      } else {
        cells = [];
        const dx = S * 1.5;
        const dy = S * Math.sqrt(3);
        for (let c = -1; c < w / dx + 1; c++) {
          for (let r = -1; r < h / dy + 1; r++) {
            cells.push({ x: c * dx, y: r * dy + (c % 2 ? dy / 2 : 0), p: Math.random() * 6.28 });
          }
        }
      }
    }
    const hexPath = (x, y, s) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const px = x + s * Math.cos(a);
        const py = y + s * Math.sin(a);
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath();
    };
    const baseAlpha = light ? 0.55 : 1;

    function frame(t) {
      ctx.clearRect(0, 0, w, h);
      if (bg === 'swarm') {
        const L = 120;
        for (const p of parts) {
          if (!still) {
            p.x += p.vx;
            p.y += p.vy;
            const dx = mouse.x - p.x;
            const dy = mouse.y - p.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < 22000) {
              const f = (1 - d2 / 22000) * 0.04;
              p.vx += dx * f * 0.02;
              p.vy += dy * f * 0.02;
            }
            p.vx *= 0.995;
            p.vy *= 0.995;
            if (Math.hypot(p.vx, p.vy) < 0.08) {
              p.vx += (Math.random() - 0.5) * 0.02;
              p.vy += (Math.random() - 0.5) * 0.02;
            }
            if (p.x < -10) p.x = w + 10;
            if (p.x > w + 10) p.x = -10;
            if (p.y < -10) p.y = h + 10;
            if (p.y > h + 10) p.y = -10;
          }
          ctx.fillStyle = `rgba(${p.c},${(0.5 + 0.4 * k) * baseAlpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, 6.283);
          ctx.fill();
        }
        for (let i = 0; i < parts.length; i++) {
          for (let j = i + 1; j < parts.length; j++) {
            const a = parts[i];
            const b = parts[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const d = dx * dx + dy * dy;
            if (d < L * L) {
              const al = (1 - Math.sqrt(d) / L) * (0.12 + 0.35 * k) * baseAlpha;
              ctx.strokeStyle = `rgba(${a.c},${al})`;
              ctx.lineWidth = 0.7;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
          const a = parts[i];
          const dx = a.x - mouse.x;
          const dy = a.y - mouse.y;
          const d = Math.hypot(dx, dy);
          if (d < 150) {
            ctx.strokeStyle = `rgba(${B},${(1 - d / 150) * 0.6 * baseAlpha})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.stroke();
          }
        }
      } else {
        ctx.lineWidth = 1;
        const tt = still ? 0 : t / 1000;
        for (const c of cells) {
          const d = Math.hypot(c.x - mouse.x, c.y - mouse.y);
          const near = Math.max(0, 1 - d / 220);
          const wave = 0.5 + 0.5 * Math.sin(c.x * 0.006 + c.y * 0.004 - tt * 0.9 + c.p * 0.15);
          const a = (0.04 + 0.1 * wave * k + near * 0.6 * k) * baseAlpha;
          ctx.strokeStyle = `rgba(${near > 0.35 ? B : A},${a})`;
          hexPath(c.x, c.y, S - 2);
          ctx.stroke();
          if (near > 0.55) {
            ctx.fillStyle = `rgba(${A},${(near - 0.55) * 0.35 * k})`;
            ctx.fill();
          }
        }
      }
      if (!still) raf = requestAnimationFrame(frame);
    }

    resize();
    frame(0);
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
    };
  }, [bg, bgIntensity, motion, theme, customAccent]);

  return (
    <div className="bg-layer" aria-hidden>
      {bg === 'aurora' && (
        <div className="aurora" style={{ opacity: 0.35 + settings.bgIntensity / 160 }}>
          <i />
          <i />
          <i />
        </div>
      )}
      <canvas ref={ref} className="bg-canvas" />
      <div className="bg-vignette" />
      {settings.cursorGlow && motion !== 'reduced' && <div ref={glow} className="cursor-glow" />}
    </div>
  );
}
