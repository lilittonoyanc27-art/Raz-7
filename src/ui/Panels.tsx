import { useEffect, useMemo, useState } from 'react';
import { Es } from './Es';
import { CheckoutPanel, PayBox, ProductPanel, ScalePanel } from './Shop';
import { Quiz, shuffle } from './Quiz';
import { HomePanel } from './HomePanels';
import { TravelFlow } from './TravelFlow';
import { bus, gameEvent } from '../game/bus';
import type { Engine } from '../game/engine';
import type { FootballLevel, FMode } from '../game/scenes/Football';
import { CAFE_MENU, REST_MENU, type MenuItem } from '../game/scenes/Cafe';
import { BUS_STOPS } from '../data/places';
import { TOPICS } from '../data/grammar';
import { euros } from '../data/products';
import { KITS, BOOTS } from '../game/raz';
import { getState, reward, setState, toast, useGame } from '../store';
import { sfx, speak } from '../speech';

export type PanelState = { type: string; [k: string]: any };

export function Panels({ panel, close, eng }: { panel: PanelState; close: () => void; eng: React.MutableRefObject<Engine | null> }) {
  let body: React.ReactNode = null;
  switch (panel.type) {
    case 'product': body = <ProductPanel p={panel.product} close={close} />; break;
    case 'scale': body = <ScalePanel close={close} />; break;
    case 'checkout': body = <CheckoutPanel close={close} />; break;
    case 'bus': body = <BusPanel from={panel.from} close={close} />; break;
    case 'cafe': body = <CafePanel venue={panel.venue} table={panel.table} close={close} />; break;
    case 'home': body = <HomePanel what={panel.what} close={close} />; break;
    case 'football': body = <FootballMenu level={panel.level} close={close} />; break;
    case 'school': body = <SchoolPanel close={close} />; break;
    case 'shop': body = <SportsShop close={close} />; break;
    case 'airport': body = <TravelFlow mode="avion" close={close} />; break;
    case 'station': body = <TravelFlow mode="tren" close={close} />; break;
  }
  void eng;
  return <div className="overlay" onPointerDown={(e) => e.stopPropagation()}>{body}</div>;
}

// ------------------------------------------------------------------ bus
function BusPanel({ from, close }: { from: string; close: () => void }) {
  const here = BUS_STOPS.find((b) => b.id === from)!;
  return (
    <div className="panel" style={{ maxWidth: 520 }}>
      <button className="close-x" onClick={close}>✕</button>
      <h2>🚌 <Es es={here.es} hy={here.hy} /></h2>
      <div className="small"><Es es="Conductor: ¡Hola! ¿Adónde vas?" hy="Վարորդ՝ Բարև։ Ո՞ւր ես գնում։" auto /></div>
      <div className="opts">
        {BUS_STOPS.filter((b) => b.id !== from).map((b) => (
          <button key={b.id} className="opt" onClick={() => { speak(`Quiero ir a la ${b.es.toLowerCase()}`); bus.emit('teleport', { x: b.x - 2, z: b.z + 2 }); gameEvent({ t: 'bus', to: b.id }); close(); }}>
            🚏 <Es es={`Quiero ir a la ${b.es.toLowerCase()}, por favor.`} hy={`Ուզում եմ գնալ ${b.hy}, խնդրում եմ։`} />
          </button>))}
      </div>
      <p className="small"><Es es="El billete de autobús es gratis para los jugadores de RAZ 7." hy="Ավտոբուսի տոմսն անվճար է RAZ 7-ի խաղացողների համար։" /></p>
    </div>
  );
}

// ------------------------------------------------------------------ café / restaurant
function CafePanel({ venue, table, close }: { venue: 'cafe' | 'restaurante'; table: number; close: () => void }) {
  const menu = venue === 'cafe' ? CAFE_MENU : REST_MENU;
  const [step, setStep] = useState<'hola' | 'carta' | 'mas' | 'comer' | 'cuenta' | 'fin'>('hola');
  const [order, setOrder] = useState<MenuItem[]>([]);
  const [log, setLog] = useState<[string, string, string][]>([]);
  const say = (who: string, es: string, hy: string) => { setLog((l) => [...l, [who, es, hy]]); if (who !== 'Raz') speak(es); };
  const total = order.reduce((a, i) => a + i.price, 0);
  const rec = useMemo(() => menu[Math.floor(Math.random() * 4)], [menu]);
  useEffect(() => { if (getState().euros < 10) { setState({ euros: 20 }); toast('Mamá te ha enviado 20 euros.', 'Մայրիկը քեզ 20 եվրո ուղարկեց։', 'coin'); } }, []);
  const art = (es: string) => (es.startsWith('la ') ? 'una ' : es.startsWith('las ') ? 'unas ' : 'un ') + es.replace(/^(el|la|los|las) /, '');
  const choose = (i: MenuItem) => {
    const phr = Math.random() < 0.5 ? `Quiero ${art(i.es)}.` : `Para mí, ${art(i.es)}.`;
    say('Raz', phr, `Ինձ համար՝ ${i.hy}։`); setOrder([...order, i]); sfx('pop');
    setTimeout(() => say('Camarero', '¿Algo más?', 'Էլի՞ ինչ-որ բան։'), 300);
    setStep('mas');
  };
  return (
    <div className="panel">
      <button className="close-x" onClick={close}>✕</button>
      <h2>{venue === 'cafe' ? '☕' : '🍽️'} <Es es={`Mesa ${table}`} hy={`Սեղան ${table}`} /></h2>
      <div className="card" style={{ maxHeight: 220, overflow: 'auto', marginBottom: 8 }}>
        {log.length === 0 && <div><span className="who">Camarero: </span><Es es={venue === 'cafe' ? '¡Hola! ¿Qué vas a tomar?' : 'Buenas tardes. ¿Qué desea comer?'} hy={venue === 'cafe' ? 'Բարև։ Ի՞նչ ես ուզում։' : 'Բարի օր։ Ի՞նչ եք ցանկանում ուտել։'} auto /></div>}
        {log.map(([w, es, hy], k) => <div key={k} style={{ textAlign: w === 'Raz' ? 'right' : 'left', margin: '4px 0' }}><span className="who">{w}: </span><Es es={es} hy={hy} /> <span className="hy">— {hy}</span></div>)}
      </div>
      {step === 'hola' && <div className="opts">
        <button className="opt" onClick={() => { say('Raz', '¿Me trae la carta, por favor?', 'Ճաշացանկը կբերե՞ք, խնդրում եմ։'); setTimeout(() => say('Camarero', 'Claro, aquí tienes la carta.', 'Իհարկե, ահա ճաշացանկը։'), 300); setStep('carta'); }}>💬 <b>¿Me trae la carta, por favor?</b> <span className="hy">— Ճաշացանկը կբերե՞ք։</span></button>
        <button className="opt" onClick={() => { say('Raz', 'Tengo hambre.', 'Սոված եմ։'); setTimeout(() => say('Camarero', `Te recomiendo ${rec.es}. ¡Está muy rico!`, `Խորհուրդ եմ տալիս ${rec.hy}։ Շատ համեղ է։`), 300); setStep('carta'); }}>💬 <b>Tengo hambre.</b> <span className="hy">— Սոված եմ։</span></button>
        <button className="opt" onClick={() => { say('Raz', 'Tengo sed.', 'Ծարավ եմ։'); setTimeout(() => say('Camarero', 'Tenemos agua y zumo de naranja natural.', 'Ունենք ջուր և թարմ նարնջի հյութ։'), 300); setStep('carta'); }}>💬 <b>Tengo sed.</b> <span className="hy">— Ծարավ եմ։</span></button>
      </div>}
      {(step === 'carta' || step === 'mas') && <>
        <h3>📜 <Es es="La carta" hy="Ճաշացանկ" /></h3>
        <div className="grid3">{menu.map((i) => (
          <button key={i.es} className="item-tile" onClick={() => choose(i)}>
            <div className="em">{i.emoji}</div><Es es={i.es} hy={i.hy} /><div className="hy">{i.hy}</div><b>{euros(i.price)}</b>
          </button>))}</div>
        <div className="row" style={{ marginTop: 8 }}>
          {step === 'carta' && <button className="btn" onClick={() => { say('Raz', '¿Qué me recomienda?', 'Ի՞նչ կխորհուրդ տաք։'); setTimeout(() => say('Camarero', `Te recomiendo ${rec.es}.`, `Խորհուրդ եմ տալիս՝ ${rec.hy}։`), 300); }}>💬 ¿Qué me recomienda?</button>}
          {step === 'mas' && <button className="btn primary" onClick={() => { say('Raz', 'Nada más, gracias.', 'Ուրիշ ոչինչ, շնորհակալություն։'); setTimeout(() => say('Camarero', '¡Ahora mismo te lo traigo! … ¡Aquí tienes! ¡Buen provecho!', 'Հիմա կբերեմ… Ահա՛։ Բարի ախորժակ։'), 300); setStep('comer'); }}>💬 Nada más, gracias.</button>}
        </div>
      </>}
      {step === 'comer' && <>
        <div style={{ fontSize: 46, textAlign: 'center' }}>{order.map((o) => o.emoji).join(' ')}</div>
        <button className="btn primary" onClick={() => { say('Raz', '¿Me trae la cuenta, por favor?', 'Հաշիվը կբերե՞ք, խնդրում եմ։'); setTimeout(() => say('Camarero', `Son ${euros(total).replace(' €', '')} euros.`, `${euros(total)} է։`), 300); setStep('cuenta'); }}>💬 ¿Me trae la cuenta, por favor?</button>
      </>}
      {step === 'cuenta' && <>
        <div className="receipt">{order.map((o, k) => <div key={k} className="between"><Es es={o.es} hy={o.hy} /><span>{euros(o.price)}</span></div>)}<hr /><div className="between"><b>TOTAL</b><b>{euros(total)}</b></div></div>
        <PayBox total={total} onPaid={() => {
          setState((s) => ({ euros: Math.round((s.euros - total) * 100) / 100 }));
          gameEvent({ t: 'cafe', items: order.map((o) => o.es) }); reward(10 + order.length * 3, 20);
          say('Camarero', '¡Muchas gracias! ¡Hasta pronto!', 'Շատ շնորհակալություն։ Կհանդիպենք։'); setStep('fin');
        }} />
      </>}
      {step === 'fin' && <button className="btn primary" onClick={close}>👋 <Es es="¡Adiós!" hy="Ցտեսություն։" /></button>}
    </div>
  );
}

// ------------------------------------------------------------------ football
function FootballMenu({ level, close }: { level: FootballLevel; close: () => void }) {
  const st = useGame((s) => s);
  const modes: { m: FMode; icon: string; es: string; hy: string; d: [string, string]; only?: 'estadio' }[] = [
    { m: 'match', icon: '🏟️', es: 'Partido amistoso', hy: 'Ընկերական խաղ', d: ['Raz + 2 compañeros contra el rival. 90 minutos (2,5 min reales).', 'Ռազ + 2 թիմակից մրցակցի դեմ։'] },
    { m: 'tournament', icon: '🏆', es: 'Torneo RAZ 7', hy: 'RAZ 7 մրցաշար', d: ['Cuartos, semifinal y final. ¡Gana la copa!', 'Քառորդ, կիսաեզրափակիչ, եզրափակիչ։ Նվաճի՛ր գավաթը։'], only: 'estadio' },
    { m: 'penalty', icon: '🎯', es: 'Penaltis', hy: '11-մետրանոցներ', d: ['Cinco penaltis contra el portero.', 'Հինգ 11-մետրանոց դարպասապահի դեմ։'] },
    { m: 'freekick', icon: '🦶', es: 'Tiro libre', hy: 'Տուգանային հարված', d: ['Pasa el balón por encima de la barrera.', 'Գնդակն անցկացրու պատնեշի վրայով։'] },
    { m: 'training', icon: '📋', es: 'Entrenamiento con órdenes', hy: 'Մարզում հրամաններով', d: ['Escucha al entrenador y haz lo que dice.', 'Լսի՛ր մարզչին և արա՛ այն, ինչ ասում է։'] },
    { m: 'slalom', icon: '🔶', es: 'Slalom', hy: 'Սլալոմ', d: ['Regatea entre los conos y marca. Límite: 40 s.', 'Անցի՛ր կոների միջով և գոլ խփի՛ր։'] },
    { m: 'obstaculos', icon: '🚧', es: 'Obstáculos', hy: 'Խոչընդոտներ', d: ['Salta las vallas, pasa los conos y marca. Límite: 35 s.', 'Ցատկի՛ր արգելքների վրայով և գոլ խփի՛ր։'] },
  ];
  return (
    <div className="panel">
      <button className="close-x" onClick={close}>✕</button>
      <h2>⚽ <Es es={level.nameEs} hy={level.nameHy} /></h2>
      <div className="small"><Es es="Entrenador: ¿Qué quieres hacer hoy?" hy="Մարզիչ՝ Ի՞նչ ես ուզում անել այսօր։" auto /> · ⚽ {st.goals} · 🏆 {st.cups.length} · ✅ {st.wins}/{st.matches}</div>
      <div className="grid2" style={{ marginTop: 10 }}>
        {modes.filter((m) => !m.only || level.id === m.only).map((m) => (
          <button key={m.m} className="item-tile" style={{ textAlign: 'left' }} onClick={() => { close(); level.start(m.m); sfx('whistle'); }}>
            <div style={{ fontSize: 26 }}>{m.icon} <b><Es es={m.es} hy={m.hy} /></b></div>
            <div className="hy">{m.hy}</div>
            <div className="small"><Es es={m.d[0]} hy={m.d[1]} /></div>
            {st.records['drill-' + m.m] && <div className="small">🏅 Récord: {st.records['drill-' + m.m]} s</div>}
          </button>))}
      </div>
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn" onClick={() => { close(); level.exit(); }}>🚪 <Es es="Salir a la ciudad" hy="Դուրս գալ քաղաք" /></button>
        <button className="btn ghost" onClick={close}>⚽ <Es es="Jugar libre con el balón" hy="Ազատ խաղալ գնդակով" /></button>
      </div>
      <p className="small">⌨️ Space/K = tiro (mantén para más fuerza) · F = pase · Shift = sprint · 📱 botones en pantalla</p>
    </div>
  );
}

// ------------------------------------------------------------------ school
function SchoolPanel({ close }: { close: () => void }) {
  const st = useGame((s) => s);
  const [topic, setTopic] = useState<string | null>(null);
  const t = TOPICS.find((x) => x.id === topic);
  const qs = useMemo(() => (t ? shuffle(t.qs).slice(0, 5) : []), [t]);
  if (t) return (
    <div className="panel">
      <button className="close-x" onClick={() => setTopic(null)}>←</button>
      <h2>{t.icon} <Es es={t.es} hy={t.hy} /></h2>
      <div className="small">🎬 <Es es={t.scene[0]} hy={t.scene[1]} /></div>
      <div style={{ marginTop: 10 }}><Quiz qs={qs} who="Profesora" onDone={(c, n) => {
        const best = st.records['g-' + t.id] ?? 0;
        if (c > best) setState((s) => ({ records: { ...s.records, ['g-' + t.id]: c } }));
        gameEvent({ t: 'quiz', topic: t.id, correct: c });
        reward(c * 4, c * 6, c === n ? ['¡Perfecto! ¡Sobresaliente!', 'Կատարյալ է։ Գերազանց։'] : undefined);
        setTopic(null);
      }} /></div>
    </div>
  );
  return (
    <div className="panel">
      <button className="close-x" onClick={close}>✕</button>
      <h2>🏫 <Es es="La escuela" hy="Դպրոց" /></h2>
      <div className="small"><Es es="Profesora: ¡Hola, Raz! ¿Qué clase quieres hoy?" hy="Ուսուցչուհի՝ Բարև, Ռազ։ Ո՞ր դասն ես ուզում այսօր։" auto /></div>
      <div className="grid3" style={{ marginTop: 10 }}>
        {TOPICS.map((x) => (
          <button key={x.id} className="item-tile" onClick={() => setTopic(x.id)}>
            <div className="em">{x.icon}</div><b>{x.es}</b><div className="hy">{x.hy}</div>
            <div className="small">{st.records['g-' + x.id] ? `⭐ ${st.records['g-' + x.id]}/5` : '—'}</div>
          </button>))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ sports shop
type ShopItem = { id: string; es: string; hy: string; emoji: string; price: number; kind: 'kit' | 'boots' | 'bike' | 'ball' | 'acc' | 'decor' };
const SHOP: ShopItem[] = [
  ...Object.entries(BOOTS).filter(([id]) => id !== 'boots-black').map(([id, b], i) => ({ id, es: b.name[0], hy: b.name[1], emoji: '👟', price: 60 + i * 30, kind: 'boots' as const })),
  ...Object.entries(KITS).filter(([id]) => id !== 'kit-orange').map(([id, k], i) => ({ id, es: k.name[0], hy: k.name[1], emoji: '👕', price: 80 + i * 25, kind: 'kit' as const })),
  { id: 'bike-basic', es: 'Bicicleta urbana', hy: 'Քաղաքային հեծանիվ', emoji: '🚲', price: 100, kind: 'bike' },
  { id: 'bike-pro', es: 'Bicicleta deportiva naranja', hy: 'Նարնջագույն սպորտային հեծանիվ', emoji: '🚴', price: 220, kind: 'bike' },
  { id: 'bike-neon', es: 'Bicicleta neón', hy: 'Նեոնային հեծանիվ', emoji: '🚵', price: 320, kind: 'bike' },
  { id: 'ball-gold', es: 'Balón dorado', hy: 'Ոսկե գնդակ', emoji: '🟡', price: 120, kind: 'ball' },
  { id: 'ball-neon', es: 'Balón naranja neón', hy: 'Նեոնային նարնջագույն գնդակ', emoji: '🟠', price: 90, kind: 'ball' },
  { id: 'cap', es: 'La gorra naranja', hy: 'Նարնջագույն կեպի', emoji: '🧢', price: 40, kind: 'acc' },
  { id: 'gafas', es: 'Las gafas de sol', hy: 'Արևային ակնոց', emoji: '🕶️', price: 35, kind: 'acc' },
  { id: 'reloj', es: 'El reloj deportivo', hy: 'Սպորտային ժամացույց', emoji: '⌚', price: 70, kind: 'acc' },
  { id: 'sofa-naranja', es: 'Un sofá naranja', hy: 'Նարնջագույն բազմոց', emoji: '🛋️', price: 80, kind: 'decor' },
  { id: 'lampara', es: 'Una lámpara', hy: 'Լամպ', emoji: '💡', price: 50, kind: 'decor' },
  { id: 'planta', es: 'Una planta', hy: 'Բույս', emoji: '🪴', price: 30, kind: 'decor' },
  { id: 'poster-estadio', es: 'Un póster del estadio', hy: 'Մարզադաշտի պաստառ', emoji: '🖼️', price: 40, kind: 'decor' },
  { id: 'porteria', es: 'Una mini portería', hy: 'Մինի դարպաս', emoji: '🥅', price: 120, kind: 'decor' },
];
function SportsShop({ close }: { close: () => void }) {
  const st = useGame((s) => s);
  const [cat, setCat] = useState<ShopItem['kind'] | 'all'>('all');
  const owned = (id: string) => st.inventory.includes(id) || st.homeDecor.includes(id);
  const equipped = (it: ShopItem) => (it.kind === 'kit' && st.outfit.kit === it.id) || (it.kind === 'boots' && st.outfit.boots === it.id) || (it.kind === 'bike' && st.outfit.bike === it.id) || (it.kind === 'ball' && st.outfit.ball === it.id) || (it.id === 'cap' && st.outfit.cap);
  const equip = (it: ShopItem) => {
    const o = { ...getState().outfit };
    if (it.kind === 'kit') o.kit = it.id; if (it.kind === 'boots') o.boots = it.id; if (it.kind === 'bike') o.bike = it.id; if (it.kind === 'ball') o.ball = it.id; if (it.id === 'cap') o.cap = !o.cap;
    setState({ outfit: o }); bus.emit('outfit');
  };
  const buy = (it: ShopItem) => {
    if (st.coins < it.price) { sfx('bad'); toast('No tienes bastantes RAZ Coins.', 'Բավարար RAZ մետաղադրամ չունես։', 'bad'); return; }
    setState((s) => it.kind === 'decor' ? { coins: s.coins - it.price, homeDecor: [...s.homeDecor, it.id] } : { coins: s.coins - it.price, inventory: [...s.inventory, it.id] });
    sfx('coin'); speak(`Me llevo ${it.es.toLowerCase()}`);
    toast(`¡Has comprado: ${it.es}!`, `Գնեցիր՝ ${it.hy}։`, 'coin');
    gameEvent({ t: 'shop', item: it.id });
    if (it.kind !== 'decor') equip(it);
  };
  const cats: [ShopItem['kind'] | 'all', string, string][] = [['all', 'Todo', 'Բոլորը'], ['boots', 'Botas', 'Բութսեր'], ['kit', 'Equipaciones', 'Համազգեստներ'], ['bike', 'Bicicletas', 'Հեծանիվներ'], ['ball', 'Balones', 'Գնդակներ'], ['acc', 'Accesorios', 'Աքսեսուարներ'], ['decor', 'Casa', 'Տուն']];
  return (
    <div className="panel">
      <button className="close-x" onClick={close}>✕</button>
      <h2>👟 <Es es="Tienda de deportes" hy="Սպորտային խանութ" /></h2>
      <div className="between"><span className="small"><Es es="Vendedor: ¡Hola! ¿Qué buscas?" hy="Վաճառող՝ Բարև։ Ի՞նչ ես փնտրում։" auto /></span><b>🪙 {st.coins}</b></div>
      <div className="tabs">{cats.map(([k, es, hy]) => <button key={k} className={'tab' + (cat === k ? ' on' : '')} onClick={() => setCat(k)}>{es} · {hy}</button>)}</div>
      <div className="grid3">
        {SHOP.filter((i) => cat === 'all' || i.kind === cat).map((it) => (
          <div key={it.id} className={'item-tile' + (equipped(it) ? ' on' : '')}>
            <div className="em">{it.emoji}</div>
            {it.kind === 'kit' && <div style={{ height: 8, borderRadius: 4, background: KITS[it.id].body, margin: '4px 20px' }} />}
            <Es es={it.es} hy={it.hy} /><div className="hy">{it.hy}</div>
            {owned(it.id)
              ? it.kind === 'decor' ? <div className="small">✅ <Es es="En tu casa" hy="Քո տանը" /></div>
                : <button className="btn sm" style={{ marginTop: 6 }} onClick={() => equip(it)}>{equipped(it) ? '✅ ' : ''}<Es es={it.id === 'cap' ? (st.outfit.cap ? 'Quitarme' : 'Ponerme') : 'Usar'} hy={it.id === 'cap' ? (st.outfit.cap ? 'Հանել' : 'Դնել') : 'Օգտագործել'} /></button>
              : <button className="btn sm primary" style={{ marginTop: 6 }} disabled={st.coins < it.price} onClick={() => buy(it)}>🪙 {it.price}</button>}
          </div>))}
      </div>
      <div className="card" style={{ marginTop: 10 }}>
        <b><Es es="Mis botas y equipaciones" hy="Իմ բութսերն ու համազգեստները" /></b>
        <div className="row" style={{ marginTop: 6 }}>
          {[...Object.keys(KITS), ...Object.keys(BOOTS)].filter((id) => st.inventory.includes(id)).map((id) => (
            <button key={id} className={'btn sm' + (st.outfit.kit === id || st.outfit.boots === id ? ' primary' : '')} onClick={() => { const o = { ...getState().outfit }; if (id.startsWith('kit')) o.kit = id; else o.boots = id; setState({ outfit: o }); bus.emit('outfit'); }}>
              {(KITS[id]?.name ?? BOOTS[id]?.name)[0]}
            </button>))}
        </div>
      </div>
    </div>
  );
}
