// Moves a one-off task between "waiting" and "today" with mouse, pen or finger.
import { $ } from './ui.js?v=a4e798fa52';
import { t } from './i18n.js?v=a4e798fa52';
export function enableDrag(root, { find, isToday, drop, onEnd }) {
  let d = null;
  const over = () => { const e = document.elementFromPoint(d.x, d.y); return !!e && (!!e.closest('#dropzone') || e.closest('[data-drop]')?.dataset.drop === d.to); };
  const frame = () => { if (!d) return; $('ghost').style.transform = `translate(${Math.max(8, Math.min(innerWidth - 230, d.x - 110))}px, ${d.y + 12}px)`; $('dropzone').classList.toggle('hot', over()); if (d.y > innerHeight - 90) scrollBy(0, 10); else if (d.y < 60) scrollBy(0, -10); d.raf = requestAnimationFrame(frame); };
  const stop = (ok) => { if (!d) return; const was = d, hit = ok && over(); cancelAnimationFrame(d.raf); d = null; $('ghost').hidden = $('dropzone').hidden = true; document.body.classList.remove('dragging'); if (hit) drop(was.task, was.to); onEnd(); };
  root.addEventListener('pointerdown', (e) => {
    const grip = e.target.closest('[data-grip]'), task = grip && find(grip.dataset.grip); if (!task || e.button) return;
    e.preventDefault(); grip.setPointerCapture(e.pointerId); d = { task, to: isToday(task) ? 'waiting' : 'today', x: e.clientX, y: e.clientY };
    $('ghost').textContent = task.title; $('dropzone').textContent = d.to === 'today' ? t.dropToday : t.dropBack; $('ghost').hidden = $('dropzone').hidden = false; document.body.classList.add('dragging'); frame();
  });
  root.addEventListener('pointermove', (e) => { if (d) { d.x = e.clientX; d.y = e.clientY; } });
  root.addEventListener('pointerup', () => stop(true)); root.addEventListener('pointercancel', () => stop(false));
  return () => !!d;
}
