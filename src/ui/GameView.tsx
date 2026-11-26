import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Engine, type Interactable, type Level } from '../game/engine';
import { bus } from '../game/bus';
import { CityLevel } from '../game/scenes/City';
import { SupermarketLevel } from '../game/scenes/Supermarket';
import { FootballLevel } from '../game/scenes/Football';
import { CafeLevel } from '../game/scenes/Cafe';
import { HomeLevel } from '../game/scenes/Home';
import { TravelCityLevel } from '../game/scenes/TravelCity';
import { cityById } from '../data/spain';
import { placeById, PLACES, BUS_STOPS } from '../data/places';
import { missionById } from '../data/missions';
import { getState, levelOf, saveNow, toast, useGame, useToasts } from '../store';
import { timer, tickTimer } from '../missions';
import { Es } from './Es';
import { Panels, type PanelState } from './Panels';
import { DialogRunner, type DialogReq } from './Dialogs';
import { MinigameHub } from '../minigames/Hub';
import { speak } from '../speech';

export type StartAt = 'city' | 'casa' | 'estadio' | 'entrenamiento' | 'aeropuerto' | 'estacion' | 'juegos';

function makeLevel(id: string): Level | null {
  switch (id) {
    case 'supermercado': return new SupermarketLevel();
    case 'cafe': return new CafeLevel('cafe');
    case 'restaurante': return new CafeLevel('restaurante');
    case 'casa': return new HomeLevel();
    case 'estadio': return new FootballLevel('estadio');
    case 'entrenamiento': return new FootballLevel('entrenamiento');
  }
  return null;
}
const UI_PLACES: Record<string, string> = { escuela: 'school', tienda: 'shop', juegos: 'gamecenter', aeropuerto: 'airport', estacion: 'station' };

export function GameView({ startAt, onQuit }: { startAt: StartAt; onQuit: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const eng = useRef<Engine | null>(null);
  const ret = useRef<THREE.Vector3 | null>(null);
  const [level, setLevel] = useState<Level | null>(null);
  const [panel, setPanel] = useState<PanelState | null>(null);
  const [dialog, setDialog] = useState<DialogReq | null>(null);
  const [paused, setPaused] = useState(false);
  const [fade, setFade] = useState<string | null>(null);
  const [mg, setMg] = useState(false);
  const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;

  const transition = (label: string, fn: () => void) => {
    setFade(label);
    setTimeout(() => { fn(); setTimeout(() => setFade(null), 250); }, 380);
  };

  useEffect(() => {
    const e = new Engine(canvas.current!);
    eng.current = e;
    if (import.meta.env.DEV) (window as any).__eng = e;
    const city = () => new CityLevel();
    if (startAt === 'city') e.setLevel(city());
    else if (startAt === 'aeropuerto' || startAt === 'estacion' || startAt === 'juegos') {
      const p = placeById(startAt); e.setLevel(city(), new THREE.Vector3(p.door[0] - (startAt === 'juegos' ? 2 : 3), 0, p.door[1] + (startAt === 'estacion' ? 3 : 0)), startAt === 'estacion' ? Math.PI : Math.PI / 2);
      setTimeout(() => { if (startAt === 'juegos') setMg(true); else setPanel({ type: UI_PLACES[startAt] }); }, 400);
    } else {
      const p = placeById(startAt);
      ret.current = new THREE.Vector3(p.door[0], 0, p.door[1] + (p.door[1] > p.z ? 2.5 : -2.5));
      if (startAt === 'entrenamiento') ret.current.set(p.door[0] - 3, 0, p.door[1] - 3);
      e.setLevel(makeLevel(startAt)!);
    }
    setLevel(e.level);
    const offs = [
      bus.on('level', (l) => setLevel(l)),
      bus.on('enter', ({ id, x, z }) => {
        const p = PLACES.find((pp) => pp.id === id);
        if (UI_PLACES[id]) { if (id === 'juegos') setMg(true); else setPanel({ type: UI_PLACES[id] }); return; }
        const lv = makeLevel(id); if (!lv) return;
        const out = p ? new THREE.Vector3(x + Math.sign(x - p.x) * (Math.abs(x - p.x) > Math.abs(z - p.z) ? 2.5 : 0), 0, z + Math.sign(z - p.z) * (Math.abs(z - p.z) >= Math.abs(x - p.x) ? 2.5 : 0)) : new THREE.Vector3(x, 0, z + 2);
        ret.current = out;
        if (e.raz.riding) { e.raz.setRiding(false); }
        transition(lv.nameEs, () => e.setLevel(lv));
      }),
      bus.on('exit', () => {
        const r = ret.current ?? new THREE.Vector3(-70, 0, -58);
        transition('La ciudad', () => { const c = city(); e.setLevel(c, r, Math.atan2(0, 1)); e.camYaw = Math.PI; });
      }),
      bus.on('travelTo', ({ city: id }: { city: string }) => {
        const cfg = cityById(id);
        transition(`✈️ ${cfg.es}`, () => { e.setLevel(new TravelCityLevel(cfg)); speak(`Bienvenido a ${cfg.es}`); });
      }),
      bus.on('travelHome', () => {
        const a = placeById('aeropuerto');
        transition('🏠 La ciudad', () => e.setLevel(city(), new THREE.Vector3(a.door[0] - 4, 0, a.door[1]), -Math.PI / 2));
      }),
      bus.on('teleport', ({ x, z }: { x: number; z: number }) => { transition('🚌', () => { e.pos.set(x, 0, z); e.vel.set(0, 0, 0); }); }),
      bus.on('panel', (p) => setPanel(p)),
      bus.on('dialog', (d) => setDialog(d)),
      bus.on('pauseToggle', () => setPaused((v) => !v)),
      bus.on('toast', ([es, hy]: [string, string]) => toast(es, hy)),
      bus.on('outfit', () => { const s = getState(); e.raz.setOutfit(s.outfit.kit, s.outfit.boots, s.outfit.cap); }),
      bus.on('quality', () => e.applyQuality()),
    ];
    const iv = setInterval(() => { if (!e.paused) tickTimer(0.25); }, 250);
    const onVis = () => { if (document.hidden) { saveNow(); setPaused(true); } };
    document.addEventListener('visibilitychange', onVis);
    return () => { offs.forEach((o) => o()); clearInterval(iv); document.removeEventListener('visibilitychange', onVis); e.destroy(); eng.current = null; saveNow(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { if (eng.current) { eng.current.paused = !!(panel || dialog || paused || mg); eng.current.raz.talking = !!dialog; } }, [panel, dialog, paused, mg]);

  const isFootball = level instanceof FootballLevel;
  const isTravel = level instanceof TravelCityLevel;

  return (
    <div className="game">
      <canvas ref={canvas} className="gl" />
      {level && <TopHud level={level} onPause={() => setPaused(true)} />}
      {level?.outdoor && !isFootball && <Minimap eng={eng} level={level} />}
      {isFootball && <FootballHud level={level as FootballLevel} />}
      {isTravel && <TravelHud level={level as TravelCityLevel} />}
      <Prompt />
      <PlaceName />
      <Toasts />
      <TimedHud />
      {touch && <TouchControls football={isFootball} outdoor={!!level?.outdoor} />}
      {panel && <Panels panel={panel} close={() => setPanel(null)} eng={eng} />}
      {dialog && <DialogRunner req={dialog} close={() => setDialog(null)} />}
      {mg && <MinigameHub onClose={() => setMg(false)} />}
      {paused && <PauseMenu onResume={() => setPaused(false)} onQuit={onQuit} onRestart={() => { setPaused(false); bus.emit('exit'); }} level={level} />}
      <div className="fade" style={{ opacity: fade ? 1 : 0 }}>{fade}</div>
    </div>
  );
}

// ------------------------------------------------------------------ HUD
function TopHud({ level, onPause }: { level: Level; onPause: () => void }) {
  const st = useGame((s) => s);
  const m = st.active ? missionById(st.active) : null;
  const lv = levelOf(st.xp);
  const h = Math.floor(st.time), mm = Math.floor((st.time % 1) * 60);
  const fs = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); };
  const wIcon = { sun: '☀️', cloud: '☁️', rain: '🌧️' };
  const [w, setW] = useState<'sun' | 'cloud' | 'rain'>('sun');
  useEffect(() => { const i = setInterval(() => { const ws = st.settings.weather === 'auto' ? (['sun', 'sun', 'cloud', 'rain', 'sun', 'cloud', 'sun'] as const)[(getState().day + Math.floor(getState().time / 8)) % 7] : st.settings.weather; setW(ws); }, 1000); return () => clearInterval(i); }, [st.settings.weather]);
  return (
    <div className="hud-top">
      <button className="hud-btn" onClick={onPause} title="Pausa (P)">⏸</button>
      {m && !st.done.includes(m.id) && !(level instanceof FootballLevel) && (
        <div className="hud-box hud-mission">
          <div className="t">🎯 <Es es={m.es} hy={m.hy} /></div>
          <div className="small"><Es es={m.descEs} hy={m.descHy} /></div>
          {m.need && m.need > 1 && <div className="small">{st.progress[m.id] ?? 0}/{m.need}</div>}
        </div>
      )}
      <div className="hud-stats">
        <span className="hud-box">🪙 {st.coins}</span>
        <span className="hud-box">⭐ {lv.n}</span>
        {level.outdoor && <span className="hud-box">{wIcon[w]} {String(h).padStart(2, '0')}:{String(mm).padStart(2, '0')}</span>}
        {st.keys > 0 && <span className="hud-box">🔑 {st.keys}</span>}
        <button className="hud-btn" onClick={fs} title="Pantalla completa">⛶</button>
      </div>
    </div>
  );
}

function Minimap({ eng, level }: { eng: React.MutableRefObject<Engine | null>; level: Level }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [full, setFull] = useState(false);
  const [nav, setNav] = useState<string>('');
  useEffect(() => bus.on('toggleMap', () => setFull((f) => !f)), []);
  useEffect(() => {
    let raf = 0; let lastNav = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const c = ref.current, e = eng.current; if (!c || !e) return;
      const size = full ? Math.min(innerWidth, innerHeight) * 0.85 : innerWidth < 640 ? 120 : 170;
      if (c.width !== size) { c.width = c.height = size; }
      const g = c.getContext('2d')!;
      const scale = full ? size / 320 : size / 90;
      const cx = full ? 0 : e.pos.x, cz = full ? 0 : e.pos.z;
      g.clearRect(0, 0, size, size);
      g.save();
      if (!full) { g.beginPath(); g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2); g.clip(); }
      g.fillStyle = '#1e3a1e'; g.fillRect(0, 0, size, size);
      g.translate(size / 2, size / 2); g.scale(scale, scale); g.translate(-cx, -cz);
      if (level instanceof CityLevel) {
        g.fillStyle = '#1e6fa8'; g.fillRect(-300, -170, 150, 340);
        g.fillStyle = '#d8c48f'; g.fillRect(-150, -170, 36, 340);
        g.fillStyle = '#444'; for (const v of [-100, -40, 40, 100]) { g.fillRect(-105, v - 5, 210, 10); g.fillRect(v - 5, -105, 10, 210); }
        g.fillRect(100, -4, 20, 8);
      }
      for (const it of level.mapItems) {
        g.fillStyle = it.color; g.globalAlpha = 0.9; g.fillRect(it.x - it.w / 2, it.z - it.d / 2, it.w, it.d); g.globalAlpha = 1;
        if (it.label) { g.font = `${(full ? 9 : 7) / scale * (full ? 2 : 1.6)}px sans-serif`; g.textAlign = 'center'; g.fillText(it.label, it.x, it.z + 3 / scale); }
      }
      if (level instanceof CityLevel && full) {
        g.fillStyle = '#fff'; g.font = `${8 / scale * 1.2}px sans-serif`;
        for (const p of PLACES) g.fillText(p.es, p.x, p.z + p.d / 2 + 9 / scale);
        g.fillStyle = '#1d4ed8'; for (const b of BUS_STOPS) { g.beginPath(); g.arc(b.x, b.z, 3, 0, Math.PI * 2); g.fill(); }
      }
      const t = level.navTarget();
      if (t) { g.fillStyle = '#ff7a00'; g.beginPath(); g.arc(t.x, t.z, 5 / scale * 1.6, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#ff7a00'; g.setLineDash([4 / scale, 4 / scale]); g.lineWidth = 1.5 / scale; g.beginPath(); g.moveTo(e.pos.x, e.pos.z); g.lineTo(t.x, t.z); g.stroke(); g.setLineDash([]); }
      // player arrow
      g.save(); g.translate(e.pos.x, e.pos.z); g.rotate(-e.facing + Math.PI);
      g.fillStyle = '#fff'; g.beginPath(); const a = 6 / scale * (full ? 2 : 1.3); g.moveTo(0, -a); g.lineTo(a * 0.7, a); g.lineTo(-a * 0.7, a); g.closePath(); g.fill();
      g.restore(); g.restore();
      // navigator text
      const now = performance.now();
      if (now - lastNav > 500) {
        lastNav = now;
        if (t) {
          const d = Math.hypot(t.x - e.pos.x, t.z - e.pos.z);
          const ang = Math.atan2(t.x - e.pos.x, t.z - e.pos.z);
          const camF = Math.atan2(-Math.sin(e.camYaw), -Math.cos(e.camYaw));
          let rel = ang - camF; while (rel > Math.PI) rel -= Math.PI * 2; while (rel < -Math.PI) rel += Math.PI * 2;
          const dir = d < 8 ? 'aquí' : Math.abs(rel) < 0.5 ? 'recto' : Math.abs(rel) > 2.5 ? 'atras' : rel > 0 ? 'izq' : 'der';
          setNav(`${dir}|${Math.round(d)}`);
        } else setNav('');
      }
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [eng, level, full]);
  const [dir, dist] = nav.split('|');
  const D: Record<string, [string, string, string]> = {
    recto: ['⬆️', 'Sigue todo recto', 'Շարունակի՛ր ուղիղ'], izq: ['⬅️', 'Gira a la izquierda', 'Թեքվի՛ր ձախ'], der: ['➡️', 'Gira a la derecha', 'Թեքվի՛ր աջ'],
    atras: ['⬇️', 'Da la vuelta', 'Ետ դարձի՛ր'], 'aquí': ['📍', '¡Has llegado!', 'Հասար։'],
  };
  return (
    <>
      {nav && D[dir] && <div className="hud-box navinfo">{D[dir][0]} <Es es={D[dir][1]} hy={D[dir][2]} /> · {dist} m</div>}
      <canvas ref={ref} className={'minimap' + (full ? ' full' : '')} onClick={() => setFull(!full)} />
    </>
  );
}

function Prompt() {
  const [p, setP] = useState<Interactable | null>(null);
  useEffect(() => bus.on('prompt', setP), []);
  if (!p) return null;
  return (
    <div className="prompt" onClick={() => bus.emit('action', { a: 'use', down: true })} style={{ cursor: 'pointer' }}>
      <kbd>E</kbd> <span>{p.icon}</span> <Es es={p.es} hy={p.hy} />
    </div>
  );
}

function PlaceName() {
  const [p, setP] = useState<{ es: string; hy: string; k: number } | null>(null);
  useEffect(() => bus.on('placeName', (pl) => { setP({ es: pl.es, hy: pl.hy, k: Date.now() }); speak(pl.es); }), []);
  if (!p) return null;
  return <div className="placename" key={p.k}>{p.es}<div style={{ fontSize: '0.5em', color: '#ffb46b' }}>{p.hy}</div></div>;
}

export function Toasts() {
  const ts = useToasts();
  return <div className="toasts">{ts.map((t) => <div key={t.id} className={'toast ' + (t.kind ?? '')}><Es es={t.es} hy={t.hy} /></div>)}</div>;
}

function TimedHud() {
  const [, force] = useState(0);
  useEffect(() => { const i = setInterval(() => force((x) => x + 1), 250); return () => clearInterval(i); }, []);
  if (!timer.id) return null;
  return <div className="timer-big">⏱ {Math.ceil(timer.left)}</div>;
}

function FootballHud({ level }: { level: FootballLevel }) {
  const [s, setS] = useState<any>(null);
  useEffect(() => bus.on('football', setS), []);
  if (!s || s.mode === 'menu') return s?.msg ? <div className="comment">🎙️ <Es es={s.msg[0]} hy={s.msg[1]} /></div> : null;
  const min = Math.min(90, Math.floor((s.clock / s.duration) * 90));
  const match = s.mode === 'match' || s.mode === 'tournament';
  return (
    <>
      <div className="scoreboard">
        <div className="us">RAZ 7 {match || s.mode === 'training' ? s.score.A : s.goalsInSet}</div>
        <div className="clk">{match ? `${min}'` : s.mode === 'penalty' || s.mode === 'freekick' ? `${s.shots}/5` : `${s.drillT.toFixed(1)}s`}</div>
        <div className="them">{match ? s.score.B : s.mode === 'penalty' ? 'PEN' : s.mode === 'freekick' ? 'T.L.' : s.mode === 'training' ? '🏃' : '⏱'}</div>
      </div>
      {s.mode === 'tournament' && <div className="hud-box" style={{ position: 'absolute', top: 56, left: '50%', transform: 'translateX(-50%)' }}><Es es={s.roundName[0]} hy={s.roundName[1]} /></div>}
      {s.msg && <div className="comment">🎙️ <Es es={s.msg[0]} hy={s.msg[1]} /></div>}
      {s.coach && <div className="coach">📋 <Es es={s.coach[0]} hy={s.coach[1]} /><div className="small">{s.coach[1]}</div></div>}
      {s.charge > 0 && <div className="charge"><i style={{ width: s.charge * 100 + '%' }} /></div>}
      <div className="hud-box" style={{ position: 'absolute', left: 10, bottom: matchMedia('(pointer: coarse)').matches ? 160 : 10, maxWidth: 330 }}>
        {(s.mode === 'penalty' || s.mode === 'freekick')
          ? <>🎯 <span className="kbd">WASD</span> apuntar · mantén <span className="kbd">Space</span> y suelta para tirar{s.mode === 'freekick' && <div className="small"><Es es="Tira más suave para pasar por encima de la barrera." hy="Ավելի թույլ հարվածիր՝ պատնեշի վրայով անցնելու համար։" /></div>}</>
          : <>⚽ mantén <span className="kbd">Space</span>/<span className="kbd">K</span> tirar · <span className="kbd">F</span> pasar / pedir / robar · <span className="kbd">Shift</span> sprint{s.mode === 'obstaculos' && <> · <span className="kbd">Space</span> saltar</>}</>}
        <div><button className="btn sm" style={{ marginTop: 6 }} onClick={() => { (level as any).endToMenu?.(level.mode); }}>⏹ <Es es="Terminar" hy="Ավարտել" /></button></div>
      </div>
    </>
  );
}

function TravelHud({ level }: { level: TravelCityLevel }) {
  const [t, setT] = useState(level.tasks);
  useEffect(() => bus.on('travelTasks', (x) => setT({ ...x })), []);
  const c = level.cfg;
  const done = getState().medals.includes(c.id);
  return (
    <div className="hud-box" style={{ position: 'absolute', top: 64, left: 10, maxWidth: 300 }}>
      <b>🏅 <Es es={`Medalla de ${c.es}`} hy={`${c.hy}ի մեդալ`} /></b> {done && '✅'}
      <div className="check">{t.hotel ? '✅' : '⬜'} <Es es="Regístrate en el hotel" hy="Գրանցվի՛ր հյուրանոցում" /></div>
      <div className="check">{t.landmarks.length >= c.landmarks.length ? '✅' : '⬜'} <Es es="Visita los monumentos" hy="Այցելի՛ր տեսարժան վայրերը" /> {t.landmarks.length}/{c.landmarks.length}</div>
      <div className="check">{t.found.length >= c.hidden.length ? '✅' : '⬜'} <Es es="Encuentra los objetos escondidos" hy="Գտի՛ր թաքնված իրերը" /> {t.found.length}/{c.hidden.length}</div>
      {c.hidden.filter((h) => !t.found.includes(h.es)).slice(0, 1).map((h) => <div key={h.es} className="small">🔎 <Es es={`${h.es[0].toUpperCase() + h.es.slice(1)} está ${h.whereEs}.`} hy={`${h.hy}ը ${h.whereHy} է։`} /></div>)}
      <div className="check">{t.quiz ? '✅' : '⬜'} <Es es={`Habla con ${c.local.name}`} hy={`Խոսի՛ր ${c.local.name}-ի հետ`} /></div>
    </div>
  );
}

function TouchControls({ football, outdoor }: { football: boolean; outdoor: boolean }) {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const id = useRef(-1);
  const move = (e: React.PointerEvent) => {
    if (e.pointerId !== id.current) return;
    const r = base.current!.getBoundingClientRect();
    let x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    setKnob({ x, y }); bus.emit('joy', { x, y: -y });
  };
  const end = (e: React.PointerEvent) => { if (e.pointerId !== id.current) return; id.current = -1; setKnob({ x: 0, y: 0 }); bus.emit('joy', { x: 0, y: 0 }); };
  const B = ({ a, label, hold }: { a: string; label: string; hold?: boolean }) => {
    const [on, setOn] = useState(false);
    return <button className={'tbtn' + (on ? ' act' : '')}
      onPointerDown={(e) => { e.stopPropagation(); setOn(true); if (a === 'sprint') bus.emit('sprint', true); else bus.emit('action', { a, down: true }); }}
      onPointerUp={(e) => { e.stopPropagation(); setOn(false); if (a === 'sprint') bus.emit('sprint', false); else if (hold) bus.emit('action', { a, down: false }); }}
      onPointerCancel={() => { setOn(false); if (a === 'sprint') bus.emit('sprint', false); }}>{label}</button>;
  };
  return (
    <>
      <div className="joy" ref={base} onPointerDown={(e) => { id.current = e.pointerId; (e.target as HTMLElement).setPointerCapture(e.pointerId); move(e); }} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
        <div className="joy-knob" style={{ transform: `translate(${knob.x * 40}px, ${knob.y * 40}px)` }} />
      </div>
      <div className="tbtns">
        {football ? <><B a="shoot" label="⚽ TIRO" hold /><B a="pass" label="↗ PASE" /><B a="jump" label="⤴" hold /><B a="sprint" label="⚡" /></>
          : <><B a="use" label="E" /><B a="jump" label="⤴" hold /><B a="sprint" label="⚡" />{outdoor && <B a="bike" label="🚲" />}</>}
      </div>
    </>
  );
}

function PauseMenu({ onResume, onQuit, onRestart, level }: { onResume: () => void; onQuit: () => void; onRestart: () => void; level: Level | null }) {
  return (
    <div className="overlay">
      <div className="panel" style={{ maxWidth: 420, textAlign: 'center' }}>
        <h2><Es es="Pausa" hy="Դադար" /></h2>
        <p className="small">{level ? <Es es={level.nameEs} hy={level.nameHy} /> : null}</p>
        <div style={{ display: 'grid', gap: 8 }}>
          <button className="btn primary" onClick={onResume}>▶ <Es es="Continuar" hy="Շարունակել" /></button>
          {level?.id !== 'city' && <button className="btn" onClick={onRestart}>🌆 <Es es="Volver a la ciudad" hy="Վերադառնալ քաղաք" /></button>}
          <button className="btn" onClick={() => { saveNow(); toast('Partida guardada.', 'Խաղը պահպանված է։', 'info'); }}>💾 <Es es="Guardar" hy="Պահպանել" /></button>
          <button className="btn" onClick={() => { saveNow(); location.reload(); }}>🔄 <Es es="Reiniciar" hy="Վերագործարկել" /></button>
          <button className="btn bad" onClick={() => { saveNow(); onQuit(); }}>🏠 <Es es="Menú principal" hy="Գլխավոր մենյու" /></button>
        </div>
        <p className="small" style={{ marginTop: 12 }}>WASD/⬆⬇⬅➡ · Shift · Space · E · F · B · M · P</p>
      </div>
    </div>
  );
}
