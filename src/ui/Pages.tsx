import { useMemo, useState } from 'react';
import { Es } from './Es';
import { CATEGORIES, DICT } from '../data/dictionary';
import { MISSIONS } from '../data/missions';
import { CITIES } from '../data/spain';
import { TOPICS } from '../data/grammar';
import { LEVELS, getState, levelOf, resetSave, setState, useGame } from '../store';
import { activate } from '../missions';
import { bus } from '../game/bus';
import { speak } from '../speech';
import { GAMES } from '../minigames/registry';
import type { StartAt } from './GameView';

function Top({ title, hy, onBack }: { title: string; hy: string; onBack: () => void }) {
  return <div className="topbar"><button className="btn" onClick={onBack}>← <Es es="Volver" hy="Հետ" /></button><h1 style={{ margin: 0 }}><Es es={title} hy={hy} /></h1></div>;
}

export function MissionsPage({ onBack, onPlay }: { onBack: () => void; onPlay: () => void }) {
  const st = useGame((s) => s);
  const [cat, setCat] = useState('todas');
  const cats = ['todas', ...new Set(MISSIONS.map((m) => m.cat))];
  return (
    <div className="page"><div className="page-inner">
      <Top title="Misiones" hy="Առաքելություններ" onBack={onBack} />
      <div className="progress" style={{ margin: '8px 0' }}><i style={{ width: (st.done.length / MISSIONS.length) * 100 + '%' }} /></div>
      <div className="small">{st.done.length}/{MISSIONS.length} · <Es es="Elige una misión y sigue la flecha naranja." hy="Ընտրի՛ր առաքելություն և հետևի՛ր նարնջագույն սլաքին։" /></div>
      <div className="tabs">{cats.map((c) => <button key={c} className={'tab' + (cat === c ? ' on' : '')} onClick={() => setCat(c)}>{c}</button>)}</div>
      <div className="grid2">
        {MISSIONS.filter((m) => cat === 'todas' || m.cat === cat).map((m) => {
          const done = st.done.includes(m.id), active = st.active === m.id;
          return (
            <div key={m.id} className="card" style={{ borderColor: active ? 'var(--or)' : done ? '#1f6f35' : undefined }}>
              <div className="between"><b>{done ? '✅' : active ? '🎯' : '⬜'} <Es es={m.es} hy={m.hy} /></b><span className="small">🪙{m.coins} ⭐{m.xp}</span></div>
              <div className="hy">{m.hy}</div>
              <div className="small" style={{ margin: '4px 0' }}><Es es={m.descEs} hy={m.descHy} /></div>
              {m.need && m.need > 1 && <div className="small">{st.progress[m.id] ?? 0}/{m.need}</div>}
              {!done && <button className="btn sm primary" onClick={() => { activate(m.id); onPlay(); }}>▶ <Es es="Empezar" hy="Սկսել" /></button>}
            </div>);
        })}
      </div>
    </div></div>
  );
}

export function DictionaryPage({ onBack }: { onBack: () => void }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState(CATEGORIES[0]);
  const learned = useGame((s) => s.learned);
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (n) return DICT.filter((d) => d.es.toLowerCase().includes(n) || d.hy.toLowerCase().includes(n)).slice(0, 120);
    return DICT.filter((d) => d.cat === cat);
  }, [q, cat]);
  return (
    <div className="page"><div className="page-inner">
      <Top title="Diccionario" hy="Բառարան" onBack={onBack} />
      <input type="search" placeholder="Busca en español o en armenio · Փնտրիր իսպաներեն կամ հայերեն" value={q} onChange={(e) => setQ(e.target.value)} />
      {!q && <div className="tabs">{CATEGORIES.map((c) => <button key={c} className={'tab' + (cat === c ? ' on' : '')} onClick={() => setCat(c)}>{c}</button>)}</div>}
      <div className="small" style={{ margin: '6px 0' }}>{DICT.length} <Es es="palabras" hy="բառ" /> · 🔊 · ✔ <Es es="aprendidas" hy="սովորած" />: {learned.length}</div>
      <div className="grid3">
        {list.map((d) => (
          <button key={d.es + d.cat} className="item-tile" onClick={() => speak(d.es, { force: true })}>
            <div className="em">{d.emoji ?? '🔤'}</div>
            <Es es={d.es} hy={d.hy} /> {learned.includes(d.es) && '✔'}
            <div style={{ color: '#ffd8b0', marginTop: 2 }}>{d.hy}</div>
          </button>))}
      </div>
      <h3 style={{ marginTop: 20 }}><Es es="Frases útiles" hy="Օգտակար արտահայտություններ" /></h3>
      <div className="grid2">
        {[
          ['¿Adónde vas?', 'Ո՞ւր ես գնում։'], ['Tengo que comprar fruta.', 'Ես պետք է միրգ գնեմ։'], ['¿Cuánto cuesta?', 'Որքա՞ն արժե։'], ['Gira a la derecha.', 'Թեքվի՛ր աջ։'],
          ['Pásame el balón.', 'Փոխանցի՛ր ինձ գնդակը։'], ['Estoy preparado.', 'Ես պատրաստ եմ։'], ['¿Me trae la carta?', 'Ճաշացանկը կբերե՞ք։'], ['Quiero un bocadillo.', 'Ես սենդվիչ եմ ուզում։'],
          ['Para mí, un zumo de naranja.', 'Ինձ համար՝ նարնջի հյութ։'], ['¿Qué me recomienda?', 'Ի՞նչ կխորհուրդ տաք։'], ['Tengo hambre.', 'Սոված եմ։'], ['Tengo sed.', 'Ծարավ եմ։'],
          ['¿Me trae la cuenta, por favor?', 'Հաշիվը կբերե՞ք, խնդրում եմ։'], ['Necesito un kilo de manzanas.', 'Ինձ մեկ կիլոգրամ խնձոր է պետք։'], ['¿Algo más?', 'Էլի՞ ինչ-որ բան։'], ['Aquí tiene. Muchas gracias.', 'Ահա, խնդրեմ։ Շատ շնորհակալություն։'],
          ['¡Corre más rápido!', 'Ավելի արա՛գ վազիր։'], ['¡Tira a portería!', 'Հարվածի՛ր դարպասին։'], ['¡Defiende!', 'Պաշտպանվի՛ր։'], ['¡Levanta la cabeza!', 'Բարձրացրո՛ւ գլուխդ։'],
          ['¡No pierdas el balón!', 'Մի՛ կորցրու գնդակը։'], ['¡Calienta primero!', 'Սկզբում նախավարժա՛նք արա։'], ['¡Bien hecho!', 'Ապրե՛ս։'], ['¡Confía en ti mismo!', 'Վստահի՛ր ինքդ քեզ։'], ['¡Sigue jugando!', 'Շարունակի՛ր խաղալ։'],
        ].map(([es, hy]) => <div key={es} className="card"><Es es={es} hy={hy} /><div className="hy">{hy}</div></div>)}
      </div>
    </div></div>
  );
}

export function ProgressPage({ onBack }: { onBack: () => void }) {
  const st = useGame((s) => s);
  const lv = levelOf(st.xp);
  return (
    <div className="page"><div className="page-inner">
      <Top title="Mi progreso" hy="Իմ առաջընթացը" onBack={onBack} />
      <div className="card">
        <div className="between"><b style={{ fontSize: 22 }}>⭐ <Es es={`Nivel ${lv.n} — ${lv.es}`} hy={`Մակարդակ ${lv.n} — ${lv.hy}`} /></b><span>{st.xp} XP</span></div>
        <div className="progress" style={{ marginTop: 8 }}><i style={{ width: (lv.next ? ((st.xp - lv.xp) / (lv.next.xp - lv.xp)) * 100 : 100) + '%' }} /></div>
        <div className="row" style={{ marginTop: 8 }}>{LEVELS.map((l) => <span key={l.n} className={'chip' + (l.n <= lv.n ? ' or' : '')}>{l.n}. <Es es={l.es} hy={l.hy} /> ({l.xp})</span>)}</div>
      </div>
      <div className="grid3" style={{ marginTop: 10 }}>
        {[['🪙', st.coins, 'RAZ Coins', 'մետաղադրամ'], ['🎯', `${st.done.length}/${MISSIONS.length}`, 'Misiones', 'Առաքելություններ'], ['⚽', st.goals, 'Goles', 'Գոլեր'], ['🏟️', `${st.wins}/${st.matches}`, 'Victorias', 'Հաղթանակներ'],
          ['🏆', st.cups.length, 'Copas', 'Գավաթներ'], ['🏅', `${st.medals.length}/7`, 'Medallas', 'Մեդալներ'], ['🔑', st.keys, 'Llaves', 'Բանալիներ'], ['🧰', `${st.chests.length}/6`, 'Cofres', 'Սնդուկներ'], ['📖', st.learned.length, 'Palabras', 'Բառեր'], ['📅', st.day + 1, 'Día', 'Օր']].map(([i, v, es, hy]) => (
          <div key={es as string} className="item-tile"><div className="em">{i}</div><b style={{ fontSize: 22 }}>{v}</b><div><Es es={es as string} hy={hy as string} /></div></div>))}
      </div>
      <h3><Es es="Medallas de España" hy="Իսպանիայի մեդալներ" /></h3>
      <div className="row">{CITIES.map((c) => <span key={c.id} className={'chip' + (st.medals.includes(c.id) ? ' or' : '')}>{st.medals.includes(c.id) ? '🏅' : '⬜'} <Es es={c.es} hy={c.hy} /></span>)}</div>
      <h3><Es es="Gramática" hy="Քերականություն" /></h3>
      <div className="grid3">{TOPICS.map((t) => <div key={t.id} className="card small">{t.icon} <Es es={t.es} hy={t.hy} /> — {st.records['g-' + t.id] ?? 0}/5</div>)}</div>
      <h3><Es es="Récords de minijuegos" hy="Մինի խաղերի ռեկորդներ" /></h3>
      <div className="grid3">{GAMES.map((g) => <div key={g.id} className="card small">{g.icon} {g.es}: <b>{st.records['mg-' + g.id] ?? '—'}</b></div>)}</div>
    </div></div>
  );
}

export function SettingsPage({ onBack }: { onBack: () => void }) {
  const s = useGame((x) => x.settings);
  const set = (p: Partial<typeof s>) => { setState({ settings: { ...getState().settings, ...p } }); bus.emit('quality'); };
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="page"><div className="page-inner">
      <Top title="Configuración" hy="Կարգավորումներ" onBack={onBack} />
      <div className="card" style={{ display: 'grid', gap: 14 }}>
        <label className="between"><span>🔊 <Es es="Voz en español" hy="Իսպաներեն ձայն" /></span><input type="checkbox" checked={s.voice} onChange={(e) => set({ voice: e.target.checked })} /></label>
        <label className="between"><span>🐢 <Es es="Velocidad de la voz" hy="Ձայնի արագություն" /> ({s.rate.toFixed(2)})</span>
          <input type="range" min={0.5} max={1.3} step={0.05} value={s.rate} onChange={(e) => set({ rate: +e.target.value })} onMouseUp={() => speak('Hola, soy Raz. Me gusta el fútbol.', { force: true })} onTouchEnd={() => speak('Hola, soy Raz. Me gusta el fútbol.', { force: true })} /></label>
        <label className="between"><span>🎵 <Es es="Efectos de sonido" hy="Ձայնային էֆեկտներ" /></span><input type="checkbox" checked={s.sfx} onChange={(e) => set({ sfx: e.target.checked })} /></label>
        <label className="between"><span>🏟️ <Es es="Ambiente del estadio" hy="Մարզադաշտի մթնոլորտ" /></span><input type="checkbox" checked={s.music} onChange={(e) => set({ music: e.target.checked })} /></label>
        <div className="between"><span>🖥️ <Es es="Calidad gráfica" hy="Գրաֆիկայի որակ" /></span>
          <div className="row">{(['low', 'medium', 'high'] as const).map((q) => <button key={q} className={'btn sm' + (s.quality === q ? ' primary' : '')} onClick={() => set({ quality: q })}>{q === 'low' ? 'Baja' : q === 'medium' ? 'Media' : 'Alta'}</button>)}</div></div>
        <div className="between"><span>🌦️ <Es es="El tiempo" hy="Եղանակ" /></span>
          <div className="row">{(['auto', 'sun', 'cloud', 'rain'] as const).map((w) => <button key={w} className={'btn sm' + (s.weather === w ? ' primary' : '')} onClick={() => set({ weather: w })}>{{ auto: 'Auto', sun: '☀️', cloud: '☁️', rain: '🌧️' }[w]}</button>)}</div></div>
        <label className="between"><span>🧭 <Es es="Flecha de navegación" hy="Նավիգացիոն սլաք" /></span><input type="checkbox" checked={s.showHints} onChange={(e) => set({ showHints: e.target.checked })} /></label>
        <div className="small">💡 <Es es="La calidad baja es mejor para teléfonos." hy="Ցածր որակը ավելի լավ է հեռախոսների համար։" /> · ⛶ <button className="btn sm" onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}><Es es="Pantalla completa" hy="Ամբողջ էկրան" /></button></div>
      </div>
      <div className="card" style={{ marginTop: 10 }}>
        <b>🎮 <Es es="Controles" hy="Կառավարում" /></b>
        <div className="small" style={{ lineHeight: 1.9 }}>
          <span className="kbd">W A S D</span>/<span className="kbd">⬆⬇⬅➡</span> moverse · <span className="kbd">Shift</span> correr · <span className="kbd">Space</span> saltar / tirar · <span className="kbd">E</span> usar / hablar / entrar · <span className="kbd">F</span> pasar · <span className="kbd">B</span> bicicleta · <span className="kbd">M</span> mapa · <span className="kbd">P</span>/<span className="kbd">Esc</span> pausa · 🖱️ arrastrar = cámara, rueda = zoom · 📱 joystick + botones
        </div>
      </div>
      <div className="card" style={{ marginTop: 10 }}>
        {!confirm ? <button className="btn bad" onClick={() => setConfirm(true)}>🗑️ <Es es="Borrar el progreso" hy="Ջնջել առաջընթացը" /></button>
          : <div className="row"><Es es="¿Seguro? No se puede deshacer." hy="Համոզվա՞ծ ես։ Հնարավոր չէ հետ բերել։" /><button className="btn bad" onClick={() => { resetSave(); setConfirm(false); }}>Sí</button><button className="btn" onClick={() => setConfirm(false)}>No</button></div>}
      </div>
    </div></div>
  );
}

export function TravelPage({ onBack, onGo }: { onBack: () => void; onGo: (at: StartAt) => void }) {
  const st = useGame((s) => s);
  return (
    <div className="page"><div className="page-inner">
      <Top title="Viajes por España" hy="Ճանապարհորդություններ Իսպանիայում" onBack={onBack} />
      <p className="small"><Es es="Para viajar, ve al aeropuerto o a la estación de tren, compra un billete, haz la maleta y busca tu puerta." hy="Ճանապարհորդելու համար գնա՛ օդանավակայան կամ կայարան, գնի՛ր տոմս, հավաքի՛ր ճամպրուկը և գտի՛ր ելքդ։" /></p>
      <div className="spain-map card">
        <svg viewBox="0 0 100 80" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
          <path d="M8,22 L20,10 L45,8 L62,12 L80,14 L92,24 L86,34 L78,40 L74,52 L64,62 L56,72 L44,76 L30,74 L20,70 L14,60 L18,48 L10,40 Z" fill="#2a2c31" stroke="#ff7a00" strokeWidth="0.6" />
          <text x="62" y="76" fill="#556" fontSize="3">Mar Mediterráneo</text><text x="2" y="8" fill="#556" fontSize="3">Océano Atlántico</text>
        </svg>
        {CITIES.map((c) => (
          <span key={c.id} className={'city-dot' + (st.medals.includes(c.id) ? ' done' : '')} style={{ left: c.mapX + '%', top: c.mapY * 0.95 + '%' }}>
            {st.medals.includes(c.id) ? '🏅' : '📍'} <Es es={c.es} hy={c.hy} />
          </span>))}
      </div>
      <div className="grid2" style={{ marginTop: 10 }}>
        {CITIES.map((c) => <div key={c.id} className="card"><b>{st.medals.includes(c.id) ? '🏅' : '📍'} <Es es={c.es} hy={c.hy} /></b><div className="small"><Es es={c.descEs} hy={c.descHy} /></div></div>)}
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn primary" onClick={() => onGo('aeropuerto')}>✈️ <Es es="Ir al aeropuerto" hy="Գնալ օդանավակայան" /></button>
        <button className="btn" onClick={() => onGo('estacion')}>🚆 <Es es="Ir a la estación de tren" hy="Գնալ կայարան" /></button>
      </div>
    </div></div>
  );
}
