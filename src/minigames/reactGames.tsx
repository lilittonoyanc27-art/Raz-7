import { useEffect, useMemo, useState } from 'react';
import type { ReactGameProps } from './types';
import { Es } from '../ui/Es';
import { shuffle } from '../ui/Quiz';
import { DICT, numEs } from '../data/dictionary';
import { sfx, speak } from '../speech';

// ------------------------------------------------------------------ 10. Treasure hunt
const OBJ: [string, string, string][] = [['el árbol', 'ծառ', '🌳'], ['la fuente', 'շատրվան', '⛲'], ['el banco', 'նստարան', '🪑'], ['la casa', 'տուն', '🏠'], ['el coche', 'մեքենա', '🚗'], ['la tienda', 'խանութ', '🏪'], ['la estatua', 'արձան', '🗿'], ['la farola', 'լապտերասյուն', '🏮']];
const PREP: { es: string; hy: string; dx: number; dy: number }[] = [
  { es: 'a la derecha de', hy: 'աջ կողմում', dx: 1, dy: 0 }, { es: 'a la izquierda de', hy: 'ձախ կողմում', dx: -1, dy: 0 },
  { es: 'detrás de', hy: 'հետևում', dx: 0, dy: -1 }, { es: 'delante de', hy: 'առջևում', dx: 0, dy: 1 },
];
const deArt = (es: string) => es.replace(/^el /, 'del ').replace(/^la /, 'de la ');
export function TreasureHunt({ diff, say, onScore, onOver }: ReactGameProps) {
  const S = 5 + diff;
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [wrong, setWrong] = useState<number[]>([]);
  const level = useMemo(() => {
    const cells = shuffle(Array.from({ length: S * S }, (_, i) => i));
    const objs = OBJ.slice(0, 4 + diff * 2).map((o, k) => ({ o, cell: cells[k] }));
    // choose a valid clue
    for (let tries = 0; tries < 50; tries++) {
      const ref = objs[Math.floor(Math.random() * objs.length)]; const p = PREP[Math.floor(Math.random() * PREP.length)];
      const x = (ref.cell % S) + p.dx, y = Math.floor(ref.cell / S) + p.dy;
      if (x < 0 || y < 0 || x >= S || y >= S) continue;
      const target = y * S + x; if (objs.some((o) => o.cell === target)) continue;
      let clue = { es: `El tesoro está ${p.es.replace(/ de$/, '')} ${deArt(ref.o[0])}.`.replace(' de del ', ' del '), hy: `Գանձը ${ref.o[1]}ի ${p.hy} է։` };
      clue.es = `El tesoro está ${p.es.slice(0, -3)} ${deArt(ref.o[0])}.`;
      return { objs, target, clue };
    }
    return { objs, target: cells[S * S - 1], clue: { es: 'El tesoro está en una esquina.', hy: 'Գանձը անկյունում է։' } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round, S]);
  useEffect(() => { say(level.clue.es, level.clue.hy); setWrong([]); }, [level]);
  const click = (i: number) => {
    if (i === level.target) {
      const pts = Math.max(5, 20 - wrong.length * 5); const ns = score + pts; setScore(ns); onScore(ns); sfx('win');
      say('¡Has encontrado el tesoro! 💎', 'Գտար գանձը։ 💎');
      if (round + 1 >= 6) setTimeout(onOver, 900); else setTimeout(() => setRound(round + 1), 900);
    } else { setWrong([...wrong, i]); sfx('bad'); say('Aquí no hay nada. Lee la pista otra vez.', 'Այստեղ ոչինչ չկա։ Կրկին կարդա՛ հուշումը։'); }
  };
  return (
    <div className="mg-center"><div style={{ width: 'min(520px, 100%)' }}>
      <div className="card" style={{ marginBottom: 8 }}>🗺️ <b>Pista {round + 1}/6:</b> <Es es={level.clue.es} hy={level.clue.hy} /></div>
      <div className="small" style={{ marginBottom: 6 }}>⬆ = <Es es="detrás" hy="հետևում" /> · ⬇ = <Es es="delante" hy="առջևում" /></div>
      <div className="memory-grid" style={{ gridTemplateColumns: `repeat(${S}, 1fr)` }}>
        {Array.from({ length: S * S }, (_, i) => { const o = level.objs.find((x) => x.cell === i); return (
          <button key={i} className={'mcell' + (wrong.includes(i) ? ' open' : '')} style={{ background: o ? '#1f3a24' : undefined, fontSize: 26 }} onClick={() => !o && click(i)} title={o?.o[0]}>
            {o ? <span onClick={(e) => { e.stopPropagation(); speak(o.o[0]); say(o.o[0], o.o[1]); }}>{o.o[2]}</span> : wrong.includes(i) ? '❌' : ''}
          </button>); })}
      </div>
    </div></div>
  );
}

// ------------------------------------------------------------------ 12. Memory
export function Memory({ diff, say, onScore, onOver }: ReactGameProps) {
  const pairs = [6, 8, 10][diff];
  const deck = useMemo(() => {
    const words = shuffle(DICT.filter((d) => d.emoji && d.es.split(' ').length <= 3)).slice(0, pairs);
    return shuffle(words.flatMap((w, k) => [{ k, face: w.emoji!, w }, { k, face: w.es, w }]));
  }, [pairs]);
  const [open, setOpen] = useState<number[]>([]);
  const [done, setDone] = useState<number[]>([]);
  const [miss, setMiss] = useState(0);
  const flip = (i: number) => {
    if (open.length === 2 || open.includes(i) || done.includes(deck[i].k)) return;
    const o = [...open, i]; setOpen(o); sfx('click');
    if (typeof deck[i].face === 'string' && deck[i].face === deck[i].w.es) speak(deck[i].w.es);
    if (o.length === 2) {
      const [a, b] = o;
      if (deck[a].k === deck[b].k) {
        const nd = [...done, deck[a].k]; setDone(nd); setOpen([]); sfx('coin'); say(deck[a].w.es, deck[a].w.hy);
        const sc = nd.length * 10 - miss * 2; onScore(Math.max(0, sc));
        if (nd.length === pairs) setTimeout(onOver, 700);
      } else { setMiss(miss + 1); setTimeout(() => setOpen([]), 900); }
    }
  };
  const cols = pairs <= 6 ? 4 : pairs <= 8 ? 4 : 5;
  return (
    <div className="mg-center">
      <div className="memory-grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {deck.map((c, i) => { const vis = open.includes(i) || done.includes(c.k); return (
          <button key={i} className={'mcell' + (done.includes(c.k) ? ' done' : vis ? ' open' : '')} onClick={() => flip(i)} style={{ fontSize: c.face === c.w.emoji ? 34 : undefined }}>
            {vis ? c.face : '❓'}
          </button>); })}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ 13. Sliding puzzle
function puzzleImage(kind: number) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 480; const g = cv.getContext('2d')!;
  if (kind % 2 === 0) {
    for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#3f9a3a' : '#378a33'; g.fillRect(0, i * 48, 480, 48); }
    g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(20, 20, 440, 440); g.beginPath(); g.moveTo(20, 240); g.lineTo(460, 240); g.stroke(); g.beginPath(); g.arc(240, 240, 60, 0, Math.PI * 2); g.stroke();
    g.strokeRect(150, 20, 180, 70); g.strokeRect(150, 390, 180, 70);
    g.fillStyle = '#ff6a00'; g.beginPath(); g.arc(240, 240, 34, 0, Math.PI * 2); g.fill(); g.fillStyle = '#111'; g.font = '900 40px Arial Black'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('7', 240, 242);
    g.fillStyle = '#fff'; g.font = '900 34px Arial Black'; g.fillText('EL ESTADIO', 240, 130); g.fillText('RAZ 7', 240, 350);
  } else {
    const gr = g.createLinearGradient(0, 0, 0, 480); gr.addColorStop(0, '#ff8c4a'); gr.addColorStop(1, '#2a1b3d'); g.fillStyle = gr; g.fillRect(0, 0, 480, 480);
    const cols = ['#1d1e22', '#2a2c31', '#3a3d42'];
    for (let i = 0; i < 9; i++) { g.fillStyle = cols[i % 3]; const h = 120 + ((i * 53) % 200); g.fillRect(i * 55, 480 - h, 50, h); g.fillStyle = '#ffd27a'; for (let y = 480 - h + 10; y < 470; y += 22) g.fillRect(i * 55 + 10, y, 10, 10); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(380, 90, 40, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ff6a00'; g.font = '900 44px Arial Black'; g.textAlign = 'center'; g.fillText('LA CIUDAD', 200, 110);
  }
  return cv.toDataURL();
}
export function Puzzle({ diff, say, onScore, onOver }: ReactGameProps) {
  const S = [3, 3, 4][diff];
  const img = useMemo(() => puzzleImage(Math.floor(Math.random() * 2)), []);
  const solved = useMemo(() => Array.from({ length: S * S }, (_, i) => i), [S]);
  const [tiles, setTiles] = useState<number[]>(() => {
    let t = [...solved]; let e = S * S - 1;
    for (let k = 0; k < (diff === 0 ? 40 : 120); k++) { const ex = e % S, ey = Math.floor(e / S); const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [ex + dx, ey + dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < S && y < S); const [nx, ny] = n[Math.floor(Math.random() * n.length)]; const ni = ny * S + nx; [t[e], t[ni]] = [t[ni], t[e]]; e = ni; }
    return t;
  });
  const [moves, setMoves] = useState(0);
  useEffect(() => { say('Mueve las piezas para formar la imagen.', 'Տեղաշարժի՛ր կտորները՝ նկարը կազմելու համար։'); }, []);
  const click = (pos: number) => {
    const e = tiles.indexOf(S * S - 1); const ex = e % S, ey = Math.floor(e / S), px = pos % S, py = Math.floor(pos / S);
    if (Math.abs(ex - px) + Math.abs(ey - py) !== 1) return;
    const t = [...tiles]; [t[e], t[pos]] = [t[pos], t[e]]; setTiles(t); setMoves(moves + 1); sfx('click');
    if (t.every((v, i) => v === i)) { sfx('win'); say('¡Muy bien! ¡Has completado el puzle!', 'Շատ լավ։ Հավաքեցիր փազլը։'); onScore(Math.max(20, 200 - moves * 2)); setTimeout(onOver, 900); }
  };
  return (
    <div className="mg-center">
      <div>
        <div className="pz" style={{ gridTemplateColumns: `repeat(${S}, 1fr)` }}>
          {tiles.map((v, pos) => v === S * S - 1 ? <div key={pos} style={{ background: '#0b0b0d' }} /> : (
            <button key={pos} onClick={() => click(pos)} style={{ backgroundImage: `url(${img})`, backgroundSize: `${S * 100}% ${S * 100}%`, backgroundPosition: `${((v % S) / (S - 1)) * 100}% ${(Math.floor(v / S) / (S - 1)) * 100}%` }} />))}
        </div>
        <div className="small" style={{ textAlign: 'center', marginTop: 6 }}><Es es={`Movimientos: ${moves}`} hy={`Քայլեր՝ ${moves}`} /> · <img src={img} alt="" style={{ width: 60, verticalAlign: 'middle', borderRadius: 4 }} /></div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ 14. Escape room
export function EscapeRoom({ diff, say, onScore, onOver }: ReactGameProps) {
  const code = useMemo(() => Array.from({ length: 3 + diff }, () => 1 + Math.floor(Math.random() * 9)), [diff]);
  const [found, setFound] = useState<number[]>([]);
  const [hasKey, setHasKey] = useState(false);
  const [entry, setEntry] = useState<number[]>([]);
  const [clicks, setClicks] = useState(0);
  const spots = useMemo(() => {
    const base: { id: string; es: string; hy: string; emoji: string; where: [string, string] }[] = [
      { id: 'alfombra', es: 'la alfombra', hy: 'գորգ', emoji: '🟫', where: ['debajo de la alfombra', 'գորգի տակ'] },
      { id: 'cuadro', es: 'el cuadro', hy: 'նկար', emoji: '🖼️', where: ['detrás del cuadro', 'նկարի հետևում'] },
      { id: 'libro', es: 'el libro azul', hy: 'կապույտ գիրք', emoji: '📘', where: ['dentro del libro azul', 'կապույտ գրքի ներսում'] },
      { id: 'lampara', es: 'la lámpara', hy: 'լամպ', emoji: '💡', where: ['encima de la lámpara', 'լամպի վրա'] },
      { id: 'balon', es: 'el balón', hy: 'գնդակ', emoji: '⚽', where: ['al lado del balón', 'գնդակի կողքին'] },
      { id: 'planta', es: 'la planta', hy: 'բույս', emoji: '🪴', where: ['dentro de la maceta', 'ծաղկամանի ներսում'] },
      { id: 'cajon', es: 'el cajón', hy: 'դարակ', emoji: '🗄️', where: ['dentro del cajón', 'դարակի ներսում'] },
      { id: 'reloj', es: 'el reloj', hy: 'ժամացույց', emoji: '🕰️', where: ['detrás del reloj', 'ժամացույցի հետևում'] },
    ];
    const sh = shuffle(base);
    return { digits: sh.slice(0, code.length), key: sh[code.length], others: sh.slice(code.length + 1) };
  }, [code]);
  useEffect(() => { say(`Estás encerrado. Busca ${numEs(code.length)} números y una llave. ¡El primer número está ${spots.digits[0].where[0]}!`, `Դու փակված ես։ Գտի՛ր ${code.length} թիվ և բանալի։ Առաջին թիվը ${spots.digits[0].where[1]} է։`); }, []);
  const inspect = (id: string) => {
    setClicks(clicks + 1);
    const di = spots.digits.findIndex((d) => d.id === id);
    if (di >= 0) {
      if (di !== found.length) { say('Aquí hay un papel, pero primero busca el número anterior.', 'Այստեղ թուղթ կա, բայց նախ գտի՛ր նախորդ թիվը։'); sfx('bad'); return; }
      const nf = [...found, code[di]]; setFound(nf); sfx('coin');
      const nxt = spots.digits[di + 1] ?? null;
      say(`Número ${numEs(di + 1)}: «${numEs(code[di])}». ${nxt ? `El siguiente está ${nxt.where[0]}.` : `La llave está ${spots.key.where[0]}.`}`, `${di + 1}-րդ թիվը՝ ${code[di]}։ ${nxt ? `Հաջորդը ${nxt.where[1]} է։` : `Բանալին ${spots.key.where[1]} է։`}`);
      return;
    }
    if (id === spots.key.id) { if (found.length < code.length) { say('Está cerrado con un candado. Necesitas todos los números.', 'Փակված է կողպեքով։ Քեզ պետք են բոլոր թվերը։'); sfx('bad'); return; } setHasKey(true); sfx('win'); say('¡Has encontrado la llave! Ahora escribe el código en la puerta.', 'Գտար բանալին։ Հիմա դռան վրա գրի՛ր կոդը։'); return; }
    say('Aquí no hay nada.', 'Այստեղ ոչինչ չկա։'); sfx('click');
  };
  const tryDoor = () => {
    if (!hasKey) { say('La puerta está cerrada. Necesitas la llave.', 'Դուռը փակ է։ Քեզ բանալի է պետք։'); sfx('bad'); return; }
    if (entry.join('') === code.join('')) { sfx('win'); say('¡La puerta se abre! ¡Eres libre!', 'Դուռը բացվում է։ Դու ազատ ես։'); onScore(Math.max(20, 150 - clicks * 4)); setTimeout(onOver, 1000); }
    else { sfx('bad'); say('Código incorrecto.', 'Սխալ կոդ։'); setEntry([]); }
  };
  const all = [...spots.digits, spots.key, ...spots.others].sort((a, b) => a.id.localeCompare(b.id));
  return (
    <div className="mg-center"><div style={{ width: 'min(620px, 100%)' }}>
      <div className="grid3">
        {all.map((s) => <button key={s.id} className="item-tile" onClick={() => inspect(s.id)}><div className="em">{s.emoji}</div><Es es={s.es} hy={s.hy} /></button>)}
      </div>
      <div className="card" style={{ marginTop: 10 }}>
        <div className="between"><b>🚪 <Es es="La puerta" hy="Դուռը" /></b><span>{hasKey ? '🔑✅' : '🔑❌'} · 📝 {found.map((n) => numEs(n)).join(' – ') || '—'}</span></div>
        <div className="row" style={{ marginTop: 8 }}>{Array.from({ length: 9 }, (_, i) => i + 1).map((n) => <button key={n} className="btn sm" onClick={() => { if (entry.length < code.length) { setEntry([...entry, n]); speak(numEs(n)); } }}>{n}</button>)}
          <button className="btn sm" onClick={() => setEntry([])}>↺</button></div>
        <div className="row" style={{ marginTop: 8 }}><span style={{ fontFamily: 'monospace', fontSize: 24 }}>{entry.join(' ') || '_ _ _'}</span><button className="btn primary" onClick={tryDoor}><Es es="Abrir la puerta" hy="Բացել դուռը" /></button></div>
      </div>
    </div></div>
  );
}
