import { useMemo, useState } from 'react';
import { Es } from './Es';
import { shuffle } from './Quiz';
import { bus, gameEvent } from '../game/bus';
import { CITIES, type CityCfg } from '../data/spain';
import { setState, toast, useGame } from '../store';
import { sfx, speak } from '../speech';

type Bag = { es: string; hy: string; emoji: string; hot?: boolean; cold?: boolean; always?: boolean };
const BAG: Bag[] = [
  { es: 'el pasaporte', hy: 'անձնագիր', emoji: '🛂', always: true }, { es: 'el cepillo de dientes', hy: 'ատամի խոզանակ', emoji: '🪥', always: true },
  { es: 'las botas de fútbol', hy: 'բութսեր', emoji: '👟', always: true }, { es: 'el bañador', hy: 'լողազգեստ', emoji: '🩱', hot: true },
  { es: 'las gafas de sol', hy: 'արևային ակնոց', emoji: '🕶️', hot: true }, { es: 'la chaqueta', hy: 'բաճկոն', emoji: '🧥', cold: true },
  { es: 'el paraguas', hy: 'հովանոց', emoji: '☂️', cold: true }, { es: 'la bufanda', hy: 'շարֆ', emoji: '🧣' }, { es: 'el abrigo de nieve', hy: 'ձմեռային վերարկու', emoji: '🥼' },
];

/** Airport / train station: buy ticket → pack → check-in → find gate/platform → board. */
export function TravelFlow({ mode, close, direct }: { mode: 'avion' | 'tren'; close: () => void; direct?: string }) {
  const st = useGame((s) => s);
  const [city, setCity] = useState<CityCfg | null>(direct ? CITIES.find((c) => c.id === direct)! : null);
  const [step, setStep] = useState(direct ? 1 : 0);
  const [packed, setPacked] = useState<string[]>([]);
  const [err, setErr] = useState('');
  const plane = mode === 'avion';
  const gate = useMemo(() => (plane ? ['A3', 'B7', 'C2', 'D5'] : ['1', '2', '3', '4'])[Math.floor(Math.random() * 4)], [plane, city]);
  const gates = plane ? ['A3', 'B7', 'C2', 'D5'] : ['1', '2', '3', '4'];
  const gateWord = plane ? 'la puerta' : 'el andén';
  const cost = city ? (plane ? city.cost : Math.round(city.cost * 0.7)) : 0;
  const bagItems = useMemo(() => shuffle(BAG), []);
  const needBag = city ? BAG.filter((b) => b.always || (city.hot ? b.hot : b.cold)).map((b) => b.es) : [];

  const buy = (c: CityCfg) => {
    const price = plane ? c.cost : Math.round(c.cost * 0.7);
    if (st.coins < price) { sfx('bad'); toast('No tienes bastantes RAZ Coins para el billete.', 'Տոմսի համար բավարար RAZ մետաղադրամ չունես։', 'bad'); return; }
    setState((s) => ({ coins: s.coins - price })); setCity(c); setStep(1); sfx('coin');
    speak(`Un billete de ida y vuelta a ${c.es}, por favor.`);
  };
  return (
    <div className="panel">
      <button className="close-x" onClick={close}>✕</button>
      <h2>{plane ? '✈️' : '🚆'} <Es es={plane ? 'El aeropuerto' : 'La estación de tren'} hy={plane ? 'Օդանավակայան' : 'Երկաթուղային կայարան'} /></h2>
      <div className="row small" style={{ marginBottom: 8 }}>
        {[['Billete', 'Տոմս'], ['Maleta', 'Ճամպրուկ'], [plane ? 'Facturación' : 'Revisor', plane ? 'Գրանցում' : 'Վերահսկիչ'], [plane ? 'Puerta' : 'Andén', plane ? 'Ելք' : 'Կառամատույց'], ['¡Viaje!', 'Ճանապարհ']].map(([es, hy], i) => (
          <span key={es} className={'chip' + (i === step ? ' or' : '')}>{i < step ? '✅' : i + 1} {es} · {hy}</span>))}
      </div>
      {step === 0 && <>
        <div className="small"><Es es="Empleada: ¡Hola! ¿Adónde quieres viajar?" hy="Աշխատակցուհի՝ Բարև։ Ո՞ւր ես ուզում մեկնել։" auto /></div>
        <div className="grid3" style={{ marginTop: 8 }}>{CITIES.map((c) => (
          <button key={c.id} className={'item-tile' + (st.medals.includes(c.id) ? ' on' : '')} onClick={() => buy(c)}>
            <div className="em">{st.medals.includes(c.id) ? '🏅' : '📍'}</div>
            <b><Es es={c.es} hy={c.hy} /></b><div className="hy">{c.hy}</div>
            <div className="small">🪙 {plane ? c.cost : Math.round(c.cost * 0.7)}</div>
          </button>))}</div>
        <p className="small"><Es es="Di: «Un billete de ida y vuelta a Madrid, por favor.»" hy="Ասա՝ «Մեկ տոմս Մադրիդ և հետ, խնդրում եմ»։" /></p>
      </>}
      {step === 1 && city && <>
        <div className="card"><Es es={`Vas a ${city.es}. ${city.weatherEs}`} hy={`Գնում ես ${city.hy}։ ${city.weatherHy}`} auto /></div>
        <div className="line" style={{ fontSize: 17, marginTop: 8 }}><Es es="Haz la maleta. ¿Qué necesitas?" hy="Հավաքի՛ր ճամպրուկը։ Ի՞նչ է քեզ պետք։" /></div>
        <div className="grid3" style={{ marginTop: 8 }}>{bagItems.map((b) => (
          <button key={b.es} className={'item-tile' + (packed.includes(b.es) ? ' on' : '')} onClick={() => { setErr(''); setPacked(packed.includes(b.es) ? packed.filter((x) => x !== b.es) : [...packed, b.es]); speak(b.es); }}>
            <div className="em">{b.emoji}</div><b>{b.es}</b><div className="hy">{b.hy}</div>
          </button>))}</div>
        <div className="row" style={{ marginTop: 8 }}>
          <button className="btn primary" onClick={() => {
            const ok = needBag.every((n) => packed.includes(n)) && packed.every((p) => needBag.includes(p));
            if (ok) { sfx('win'); setStep(2); } else { sfx('bad'); setErr(packed.includes('el abrigo de nieve') ? 'No va a nevar. ¡No necesitas el abrigo de nieve!' : `Piensa en el tiempo de ${city.es} y no olvides el pasaporte.`); }
          }}>🧳 <Es es="La maleta está lista" hy="Ճամպրուկը պատրաստ է" /></button>
          {err && <span style={{ color: '#ff8080' }}><Es es={err} hy="Մտածի՛ր եղանակի մասին և մի՛ մոռացիր անձնագիրը։" /></span>}
        </div>
      </>}
      {step === 2 && city && <CheckIn plane={plane} onOk={() => setStep(3)} />}
      {step === 3 && city && <>
        <div className="card">📢 <Es es={plane ? `Atención: el vuelo a ${city.es} sale por la puerta ${gate}.` : `Atención: el tren a ${city.es} sale del andén ${gate}.`} hy={plane ? `Ուշադրություն՝ ${city.hy} չվերթը մեկնում է ${gate} ելքից։` : `Ուշադրություն՝ ${city.hy} գնացքը մեկնում է ${gate} կառամատույցից։`} auto /></div>
        <button className="btn sm" style={{ marginTop: 6 }} onClick={() => speak(plane ? `Atención: el vuelo a ${city.es} sale por la puerta ${gate}.` : `Atención: el tren a ${city.es} sale del andén ${gate}.`, { force: true })}>🔊 <Es es="Escuchar otra vez" hy="Նորից լսել" /></button>
        <div className="line" style={{ fontSize: 17, marginTop: 8 }}><Es es={`Busca ${gateWord}. ¿Adónde vas?`} hy="Գտի՛ր ելքը։ Ո՞ւր ես գնում։" /></div>
        <div className="row" style={{ marginTop: 6 }}>{gates.map((g) => (
          <button key={g} className="btn" style={{ fontSize: 22, minWidth: 80 }} onClick={() => { if (g === gate) { sfx('win'); setStep(4); } else { sfx('bad'); toast(`No, ${gateWord} ${g} es para otro destino.`, `Ոչ, ${g}-ը այլ ուղղության համար է։`, 'bad'); } }}>{plane ? '🚪' : '🛤️'} {g}</button>))}</div>
      </>}
      {step === 4 && city && <>
        <div style={{ fontSize: 60, textAlign: 'center' }}>{plane ? '🛫' : '🚄'}</div>
        <p style={{ textAlign: 'center' }}><Es es={plane ? 'Azafata: ¡Bienvenido a bordo! Abróchate el cinturón.' : 'Revisor: ¡Buen viaje! Siéntate en tu asiento.'} hy={plane ? 'Ուղեկցորդուհի՝ Բարի գալուստ ինքնաթիռ։ Ամրացրո՛ւ ամրագոտին։' : 'Վերահսկիչ՝ Բարի ճանապարհ։ Նստի՛ր քո տեղը։'} auto /></p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <button className="btn primary" onClick={() => { gameEvent({ t: 'travel', city: city.id }); close(); bus.emit('travelTo', { city: city.id }); }}>
            {plane ? '✈️' : '🚆'} <Es es={`¡Vamos a ${city.es}!`} hy={`Գնացինք ${city.hy}։`} />
          </button>
        </div>
      </>}
    </div>
  );
}

function CheckIn({ plane, onOk }: { plane: boolean; onOk: () => void }) {
  const [i, setI] = useState(0);
  const lines = plane ? [
    { s: ['Buenos días. ¿Me enseñas tu pasaporte y tu billete?', 'Բարի օր։ Ցույց կտա՞ս անձնագիրդ և տոմսդ։'], o: [['Sí, aquí tiene.', 'Այո, ահա։', true], ['No tengo hambre.', 'Սոված չեմ։', false]] },
    { s: ['¿Cuántas maletas facturas?', 'Քանի՞ ճամպրուկ ես հանձնում։'], o: [['Una maleta.', 'Մեկ ճամպրուկ։', true], ['A las tres.', 'Ժամը երեքին։', false]] },
    { s: ['¿Prefieres ventanilla o pasillo?', 'Նախընտրում ես պատուհանի՞ մոտ, թե՞ միջանցքում։'], o: [['Ventanilla, por favor.', 'Պատուհանի մոտ, խնդրում եմ։', true], ['Pasillo, por favor.', 'Միջանցքում, խնդրում եմ։', true]] },
  ] : [
    { s: ['¡Hola! Billete, por favor.', 'Բարև։ Տոմսը, խնդրում եմ։'], o: [['Aquí tiene mi billete.', 'Ահա իմ տոմսը։', true], ['Me gusta el fútbol.', 'Ինձ դուր է գալիս ֆուտբոլը։', false]] },
    { s: ['¿Viajas solo?', 'Մենա՞կ ես ճանապարհորդում։'], o: [['Sí, viajo solo. Tengo un partido.', 'Այո, մենակ եմ։ Խաղ ունեմ։', true], ['Sí, mañana fui.', '(սխալ)', false]] },
  ];
  const L = lines[i];
  return <>
    <div className="who">{plane ? 'Facturación' : 'Revisor'}</div>
    <div className="line"><Es es={L.s[0]} hy={L.s[1]} auto /></div>
    <div className="hy">{L.s[1]}</div>
    <div className="opts">{L.o.map(([es, hy, ok]) => (
      <button key={es as string} className="opt" onClick={() => { speak(es as string); if (ok) { sfx('coin'); if (i + 1 >= lines.length) onOk(); else setI(i + 1); } else { sfx('bad'); toast('Esa respuesta no tiene sentido aquí.', 'Այդ պատասխանն այստեղ իմաստ չունի։', 'bad'); } }}>
        💬 <b>{es}</b> <span className="hy">— {hy}</span>
      </button>))}</div>
  </>;
}
