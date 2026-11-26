import { useMemo, useState } from 'react';
import type { GQ } from '../data/grammar';
import { Es } from './Es';
import { sfx, speak } from '../speech';

export function shuffle<T>(a: T[]): T[] { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }

/** Runs a list of grammar questions (multiple choice or sentence building). */
export function Quiz({ qs, onDone, who }: { qs: GQ[]; onDone: (correct: number, total: number) => void; who?: string }) {
  const [i, setI] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [answered, setAnswered] = useState<null | boolean>(null);
  const q = qs[i];
  const next = (ok: boolean) => {
    const c = correct + (ok ? 1 : 0);
    setCorrect(c);
    setTimeout(() => {
      setAnswered(null);
      if (i + 1 >= qs.length) onDone(c, qs.length); else setI(i + 1);
    }, ok ? 900 : 1900);
  };
  if (!q) return null;
  return (
    <div>
      <div className="between"><span className="who">{who ?? 'Pregunta'} {i + 1}/{qs.length}</span><span className="small">✅ {correct}</span></div>
      {q.ctx && <div className="small"><Es es={q.ctx[0]} hy={q.ctx[1]} /></div>}
      <div className="line"><Es es={q.q[0]} hy={q.q[1]} auto /></div>
      <div className="hy">{q.q[1]}</div>
      {q.kind === 'choice' ? <Choice key={i} q={q} answered={answered} onAnswer={(ok) => { setAnswered(ok); sfx(ok ? 'coin' : 'bad'); next(ok); }} />
        : <Build key={i} q={q} answered={answered} onAnswer={(ok) => { setAnswered(ok); sfx(ok ? 'coin' : 'bad'); next(ok); }} />}
    </div>
  );
}

function Choice({ q, answered, onAnswer }: { q: Extract<GQ, { kind: 'choice' }>; answered: boolean | null; onAnswer: (ok: boolean) => void }) {
  const opts = useMemo(() => shuffle(q.options.map((o, idx) => ({ o, idx }))), [q]);
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <>
      <div className="opts">
        {opts.map(({ o, idx }) => (
          <button key={idx} disabled={answered !== null} className={'opt' + (answered !== null && idx === q.correct ? ' right' : '') + (picked === idx && idx !== q.correct ? ' wrong' : '')}
            onClick={() => { setPicked(idx); speak(o[0]); onAnswer(idx === q.correct); }}>
            <b>{o[0]}</b> <span className="hy">— {o[1]}</span>
          </button>
        ))}
      </div>
      {answered === false && q.explain && <div className="small" style={{ marginTop: 6 }}>💡 <Es es={q.explain[0]} hy={q.explain[1]} /></div>}
    </>
  );
}

function Build({ q, answered, onAnswer }: { q: Extract<GQ, { kind: 'build' }>; answered: boolean | null; onAnswer: (ok: boolean) => void }) {
  const words = useMemo(() => shuffle([...q.answer.split(' '), ...(q.extra ?? [])].map((w, i) => ({ w, i }))), [q]);
  const [sel, setSel] = useState<number[]>([]);
  const sentence = sel.map((i) => words.find((x) => x.i === i)!.w).join(' ');
  const norm = (s: string) => s.toLowerCase().replace(/[¡!¿?.,]/g, '').trim();
  return (
    <>
      <div className="small">🧩 Սեղմիր բառերը ճիշտ հերթականությամբ · <Es es="Construye la frase" hy="Կազմի՛ր նախադասությունը" /></div>
      <div className="words">{sel.map((i) => { const w = words.find((x) => x.i === i)!; return <button key={i} className="word sel" onClick={() => answered === null && setSel(sel.filter((x) => x !== i))}>{w.w}</button>; })}</div>
      <div className="words" style={{ borderStyle: 'solid' }}>{words.filter((w) => !sel.includes(w.i)).map((w) => <button key={w.i} className="word" onClick={() => answered === null && setSel([...sel, w.i])}>{w.w}</button>)}</div>
      <div className="row">
        <button className="btn primary" disabled={!sel.length || answered !== null} onClick={() => { speak(sentence); onAnswer(norm(sentence) === norm(q.answer)); }}>✔ <Es es="Comprobar" hy="Ստուգել" /></button>
        <button className="btn" disabled={answered !== null} onClick={() => setSel([])}>↺</button>
      </div>
      {answered === false && <div style={{ marginTop: 8 }}>✅ <Es es={q.answer} hy={q.hy} /></div>}
      {answered === true && <div style={{ marginTop: 8, color: '#39d353' }}>¡Correcto! · Ճիշտ է։ — {q.hy}</div>}
    </>
  );
}
