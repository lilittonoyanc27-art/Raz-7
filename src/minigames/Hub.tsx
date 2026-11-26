import { useEffect, useRef, useState } from 'react';
import { GAMES } from './registry';
import type { Diff, MGDef, MGInstance } from './types';
import { Es } from '../ui/Es';
import { Toasts } from '../ui/GameView';
import { getState, reward, setState, useGame } from '../store';
import { gameEvent } from '../game/bus';
import { sfx, speak } from '../speech';

const DIFFS: [string, string][] = [['Fácil', 'Հեշտ'], ['Normal', 'Միջին'], ['Difícil', 'Դժվար']];

export function MinigameHub({ onClose }: { onClose: () => void }) {
  const st = useGame((s) => s.records);
  const [game, setGame] = useState<MGDef | null>(null);
  if (game) return <Runner def={game} onExit={() => setGame(null)} />;
  return (
    <div className="mg" onPointerDown={(e) => e.stopPropagation()}>
      <div className="mg-head">
        <button className="btn" onClick={onClose}>← <Es es="Salir" hy="Դուրս գալ" /></button>
        <h2 style={{ margin: 0, fontFamily: 'Arial Black' }}>🎮 <Es es="Centro de juegos" hy="Խաղասրահ" /></h2>
      </div>
      <div style={{ overflow: 'auto', padding: 12 }}>
        <div className="grid3" style={{ maxWidth: 1000, margin: '0 auto' }}>
          {GAMES.map((g) => (
            <button key={g.id} className="mcard" onClick={() => { sfx('click'); setGame(g); }}>
              <div className="ic">{g.icon}</div>
              <div className="t">{g.es}</div>
              <div className="s">{g.hy}</div>
              <div className="s" style={{ marginTop: 4 }}>{g.desc[0]}</div>
              <div className="s" style={{ color: '#ffb46b', marginTop: 4 }}>🏅 {st['mg-' + g.id] ?? '—'}</div>
            </button>))}
        </div>
      </div>
    </div>
  );
}

function Runner({ def, onExit }: { def: MGDef; onExit: () => void }) {
  const [diff, setDiff] = useState<Diff | null>(null);
  const [phase, setPhase] = useState<'pick' | 'play' | 'end'>('pick');
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(0);
  const [msg, setMsg] = useState<[string, string] | null>(null);
  const [hud, setHud] = useState('');
  const [runId, setRunId] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const scoreRef = useRef(0);
  const endedRef = useRef(false);
  const say = (es: string, hy: string) => { setMsg([es, hy]); speak(es); };

  const finish = () => {
    if (endedRef.current) return; endedRef.current = true;
    const s = scoreRef.current; setScore(s);
    const d = diff ?? 0; const won = s >= def.target[d];
    const key = 'mg-' + def.id; const rec = getState().records[key] ?? 0;
    if (s > rec) setState((x) => ({ records: { ...x.records, [key]: s } }));
    if (won) { reward(15 + d * 10, 25 + d * 10, [`¡Has ganado ${def.es}!`, `Հաղթեցիր՝ ${def.hy}։`]); sfx('win'); }
    else reward(3, 8);
    gameEvent({ t: 'minigame', id: def.id, score: s, won });
    setPhase('end');
  };

  // canvas games loop
  useEffect(() => {
    if (phase !== 'play' || diff === null) return;
    endedRef.current = false; scoreRef.current = 0; setScore(0);
    setLeft(def.time[diff]);
    const timerStart = performance.now();
    let raf = 0; let inst: MGInstance | null = null; const keys = new Set<string>();
    const tick = setInterval(() => {
      const l = Math.max(0, def.time[diff] - (performance.now() - timerStart) / 1000);
      setLeft(l); if (l <= 0) { clearInterval(tick); finish(); }
    }, 250);
    let cleanup = () => {};
    if (def.create && canvas.current) {
      const cv = canvas.current; const g = cv.getContext('2d')!;
      const size = () => { const r = body.current!.getBoundingClientRect(); const dpr = Math.min(2, devicePixelRatio); cv.width = r.width * dpr; cv.height = r.height * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); return { w: r.width, h: r.height }; };
      let { w, h } = size();
      const ctx = { g, w, h, diff, say, sfx, keys } as any;
      inst = def.create(ctx);
      const onResize = () => { const s = size(); ctx.w = s.w; ctx.h = s.h; inst?.resize?.(s.w, s.h); };
      let last = performance.now(); let hudT = 0;
      const loop = () => {
        raf = requestAnimationFrame(loop);
        const now = performance.now(); const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (!inst || endedRef.current) return;
        inst.update(dt); inst.draw();
        scoreRef.current = inst.score;
        hudT -= dt; if (hudT <= 0) { hudT = 0.2; setScore(inst.score); setHud(inst.hud?.() ?? ''); }
        if (inst.over) finish();
      };
      loop();
      const pos = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
      const pd = (e: PointerEvent) => { cv.setPointerCapture(e.pointerId); const [x, y] = pos(e); inst?.pointer?.('down', x, y); };
      const pm = (e: PointerEvent) => { const [x, y] = pos(e); inst?.pointer?.('move', x, y); };
      const pu = (e: PointerEvent) => { const [x, y] = pos(e); inst?.pointer?.('up', x, y); };
      const kd = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (!keys.has(k)) inst?.key?.(k, true); keys.add(k); if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault(); };
      const ku = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); keys.delete(k); inst?.key?.(k, false); };
      cv.addEventListener('pointerdown', pd); cv.addEventListener('pointermove', pm); cv.addEventListener('pointerup', pu);
      addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('resize', onResize);
      cleanup = () => { cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', pd); cv.removeEventListener('pointermove', pm); cv.removeEventListener('pointerup', pu); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('resize', onResize); };
    }
    return () => { clearInterval(tick); cleanup(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, diff, runId]);

  const d = diff ?? 0;
  const rec = getState().records['mg-' + def.id];
  return (
    <div className="mg" onPointerDown={(e) => e.stopPropagation()}>
      <div className="mg-head">
        <button className="btn" onClick={onExit}>←</button>
        <b style={{ fontSize: 18 }}>{def.icon} <Es es={def.es} hy={def.hy} /></b>
        {phase === 'play' && <>
          <span className="chip or">⏱ {Math.ceil(left)}</span>
          <span className="chip">⭐ {score} / {def.target[d]}</span>
          {hud && <span className="chip">{hud}</span>}
          <span className="chip">🏅 {rec ?? '—'}</span>
          <button className="btn sm" onClick={() => { setRunId((r) => r + 1); setMsg(null); }}>↺</button>
        </>}
      </div>
      <div className="mg-body" ref={body}>
        {phase === 'pick' && (
          <div className="mg-center"><div className="panel" style={{ maxWidth: 480, textAlign: 'center' }}>
            <div style={{ fontSize: 56 }}>{def.icon}</div>
            <h2><Es es={def.es} hy={def.hy} /></h2>
            <p><Es es={def.desc[0]} hy={def.desc[1]} /></p>
            <p className="small">🎮 {def.how}</p>
            <p className="small">🏅 <Es es="Récord" hy="Ռեկորդ" />: {rec ?? '—'}</p>
            <div style={{ display: 'grid', gap: 8 }}>
              {DIFFS.map(([es, hy], i) => (
                <button key={es} className={'btn' + (i === 1 ? ' primary' : '')} onClick={() => { setDiff(i as Diff); setPhase('play'); setMsg(null); }}>
                  <Es es={es} hy={hy} /> · ⏱ {def.time[i]} s · 🎯 {def.target[i]}
                </button>))}
            </div>
          </div></div>
        )}
        {phase === 'play' && def.create && <canvas ref={canvas} key={runId} />}
        {phase === 'play' && def.Comp && <def.Comp key={runId} diff={d} say={say} onScore={(s) => { scoreRef.current = s; setScore(s); }} onOver={finish} />}
        {phase === 'end' && (
          <div className="mg-center"><div className="panel" style={{ maxWidth: 440, textAlign: 'center' }}>
            <div style={{ fontSize: 56 }}>{score >= def.target[d] ? '🏆' : '💪'}</div>
            <h2><Es es={score >= def.target[d] ? '¡Has ganado!' : '¡Casi! Inténtalo otra vez.'} hy={score >= def.target[d] ? 'Հաղթեցիր։' : 'Գրեթե։ Փորձի՛ր նորից։'} auto /></h2>
            <p style={{ fontSize: 22 }}><Es es={`Puntuación: ${score}`} hy={`Միավորներ՝ ${score}`} /></p>
            <p className="small">🎯 {def.target[d]} · 🏅 {getState().records['mg-' + def.id] ?? score}</p>
            <div className="row" style={{ justifyContent: 'center' }}>
              <button className="btn primary" onClick={() => { setPhase('play'); setRunId((r) => r + 1); setMsg(null); }}>↺ <Es es="Otra vez" hy="Նորից" /></button>
              <button className="btn" onClick={() => { setPhase('pick'); setMsg(null); }}><Es es="Cambiar nivel" hy="Փոխել մակարդակը" /></button>
              <button className="btn" onClick={onExit}><Es es="Otros juegos" hy="Այլ խաղեր" /></button>
            </div>
          </div></div>
        )}
        {msg && phase === 'play' && <div className="comment" style={{ bottom: 40 }}><Es es={msg[0]} hy={msg[1]} /> <span className="hy">— {msg[1]}</span></div>}
      </div>
      <Toasts />
    </div>
  );
}
