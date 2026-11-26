import { useEffect, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from 'react';
import { gloss, lookup, registerPhrase } from '../data/dictionary';
import { speak } from '../speech';
import { learn } from '../store';

type Pop = { es: string; hy: string; x: number; y: number } | null;
let pop: Pop = null;
const L = new Set<() => void>();
function setPop(p: Pop) { pop = p; L.forEach((l) => l()); }
export function openTranslation(es: string, hy: string | undefined, x = innerWidth / 2, y = innerHeight / 2) {
  setPop({ es, hy: hy ?? lookup(es) ?? '', x, y });
}

/**
 * Clickable Spanish text. Click/tap → Armenian translation popup + voice.
 * Every Spanish line in the game is rendered through this component.
 */
export function Es({ es, hy, className, style, auto, block }: { es: string; hy?: string; className?: string; style?: CSSProperties; auto?: boolean; block?: boolean }) {
  if (hy) registerPhrase(es, hy);
  useEffect(() => { if (auto) speak(es); }, [auto, es]);
  const onClick = (e: MouseEvent) => {
    e.stopPropagation();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    openTranslation(es, hy, r.left + r.width / 2, r.bottom);
    speak(es);
    learn(es);
  };
  const Tag = block ? 'div' : 'span';
  return <Tag className={'es ' + (className ?? '')} style={style} onClick={onClick} role="button" tabIndex={0} title="Սեղմիր՝ թարգմանության համար">{es}</Tag>;
}

export function TranslationPopup() {
  const p = useSyncExternalStore((cb) => { L.add(cb); return () => L.delete(cb); }, () => pop);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!p) return;
    const close = () => setPop(null);
    const t = setTimeout(() => window.addEventListener('pointerdown', close, { once: true }), 50);
    return () => { clearTimeout(t); window.removeEventListener('pointerdown', close); };
  }, [p]);
  if (!p) return null;
  const words = gloss(p.es).filter((w) => w.hy);
  const W = Math.min(340, innerWidth - 24);
  const left = Math.max(12, Math.min(innerWidth - W - 12, p.x - W / 2));
  const top = p.y + 200 > innerHeight ? Math.max(12, p.y - 210) : p.y + 8;
  return (
    <div className="tpop" style={{ left, top, width: W }} onPointerDown={(e) => e.stopPropagation()}>
      <div className="tpop-es">🇪🇸 {p.es}</div>
      <div className="tpop-hy">🇦🇲 {p.hy || words.map((w) => w.hy).join(' · ') || '—'}</div>
      {words.length > 1 && (
        <div className="tpop-gloss">{words.map((w, i) => <span key={i}><b>{w.w}</b> {w.hy}</span>)}</div>
      )}
      <div className="tpop-btns">
        <button onClick={() => speak(p.es, { force: true })}>🔊 Escuchar</button>
        <button onClick={() => { setSlow(!slow); speak(p.es, { force: true, rate: 0.55 }); }}>🐢 Despacio</button>
        <button onClick={() => setPop(null)}>✕</button>
      </div>
    </div>
  );
}
