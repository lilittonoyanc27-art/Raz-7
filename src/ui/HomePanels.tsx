import { useMemo, useState } from 'react';
import { Es } from './Es';
import { Quiz, shuffle } from './Quiz';
import { gameEvent } from '../game/bus';
import { getState, levelOf, reward, setState, toast, useGame } from '../store';
import { MISSIONS } from '../data/missions';
import { sfx, speak } from '../speech';

type It = { es: string; hy: string; emoji: string };
const DAYS: [string, string][] = [['lunes', 'երկուշաբթի'], ['martes', 'երեքշաբթի'], ['miércoles', 'չորեքշաբթի'], ['jueves', 'հինգշաբթի'], ['viernes', 'ուրբաթ'], ['sábado', 'շաբաթ'], ['domingo', 'կիրակի']];
const MONTHS: [string, string][] = [['enero', 'հունվար'], ['febrero', 'փետրվար'], ['marzo', 'մարտ'], ['abril', 'ապրիլ'], ['mayo', 'մայիս'], ['junio', 'հունիս'], ['julio', 'հուլիս'], ['agosto', 'օգոստոս'], ['septiembre', 'սեպտեմբեր'], ['octubre', 'հոկտեմբեր'], ['noviembre', 'նոյեմբեր'], ['diciembre', 'դեկտեմբեր']];

function weatherNow(): 'sun' | 'cloud' | 'rain' {
  const s = getState();
  if (s.settings.weather !== 'auto') return s.settings.weather;
  return (['sun', 'sun', 'cloud', 'rain', 'sun', 'cloud', 'sun'] as const)[(s.day + Math.floor(s.time / 8)) % 7];
}

function Picker({ items, need, title, onOk }: { items: It[]; need: string[]; title: [string, string]; onOk: () => void }) {
  const [sel, setSel] = useState<string[]>([]);
  const [res, setRes] = useState<null | boolean>(null);
  const shuffled = useMemo(() => shuffle(items), [items]);
  const check = () => {
    const ok = need.every((n) => sel.includes(n)) && sel.every((s) => need.includes(s));
    setRes(ok); sfx(ok ? 'win' : 'bad');
    if (ok) setTimeout(onOk, 900);
  };
  return (
    <>
      <div className="line"><Es es={title[0]} hy={title[1]} auto /></div>
      <div className="hy">{title[1]}</div>
      <div className="grid3" style={{ marginTop: 10 }}>
        {shuffled.map((i) => (
          <button key={i.es} className={'item-tile' + (sel.includes(i.es) ? ' on' : '')} onClick={() => { setRes(null); setSel(sel.includes(i.es) ? sel.filter((x) => x !== i.es) : [...sel, i.es]); speak(i.es); }}>
            <div className="em">{i.emoji}</div><b>{i.es}</b><div className="hy">{i.hy}</div>
          </button>))}
      </div>
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn primary" disabled={!sel.length} onClick={check}>✔ <Es es="Listo" hy="Պատրաստ է" /></button>
        {res === false && <span style={{ color: '#ff8080' }}><Es es="Mmm… falta algo o sobra algo. ¡Inténtalo otra vez!" hy="Հըմ… ինչ-որ բան պակասում է կամ ավելորդ է։ Փորձի՛ր նորից։" /></span>}
        {res === true && <span style={{ color: '#39d353' }}><Es es="¡Perfecto!" hy="Կատարյալ է։" /></span>}
      </div>
    </>
  );
}

export function HomePanel({ what, close }: { what: string; close: () => void }) {
  const st = useGame((s) => s);
  let body: React.ReactNode = null;
  if (what === 'dormir') {
    const night = st.time > 20 || st.time < 6;
    body = <>
      <h2>🛏️ <Es es="La cama" hy="Մահճակալ" /></h2>
      <p><Es es={night ? 'Es tarde. Tienes sueño.' : 'Es de día. ¿Quieres echar una siesta?'} hy={night ? 'Ուշ է։ Քունդ տանում է։' : 'Ցերեկ է։ Ուզո՞ւմ ես մի քիչ քնել։'} auto /></p>
      <button className="btn primary" onClick={() => {
        const bonus = night && st.lastBonusDay !== st.day + 1;
        setState((s) => ({ day: s.day + 1, time: 8, ...(bonus ? { lastBonusDay: s.day + 1 } : {}) }));
        speak('¡Buenos días! Hoy es un nuevo día.');
        toast('¡Buenos días! Hoy es un nuevo día.', 'Բարի լույս։ Այսօր նոր օր է։', 'info');
        if (bonus) reward(15, 10, ['Bonus diario', 'Օրական բոնուս']);
        close();
      }}>😴 <Es es="Dormir hasta mañana" hy="Քնել մինչև վաղը" /></button>
    </>;
  }
  if (what === 'ropa') {
    const w = weatherNow();
    const items: It[] = [
      { es: 'el impermeable', hy: 'անձրևանոց', emoji: '🧥' }, { es: 'el paraguas', hy: 'հովանոց', emoji: '☂️' }, { es: 'la gorra', hy: 'կեպի', emoji: '🧢' },
      { es: 'las gafas de sol', hy: 'արևային ակնոց', emoji: '🕶️' }, { es: 'los pantalones cortos', hy: 'շորտեր', emoji: '🩳' }, { es: 'la chaqueta', hy: 'բաճկոն', emoji: '🧥' },
      { es: 'la sudadera', hy: 'սվիտեր', emoji: '👕' }, { es: 'la bufanda', hy: 'շարֆ', emoji: '🧣' }, { es: 'el bañador', hy: 'լողազգեստ', emoji: '🩱' },
    ];
    const need = w === 'rain' ? ['el impermeable', 'el paraguas'] : w === 'sun' ? ['la gorra', 'las gafas de sol', 'los pantalones cortos'] : ['la chaqueta', 'la sudadera'];
    const wt: [string, string] = w === 'rain' ? ['Hoy llueve. ¿Qué te pones?', 'Այսօր անձրև է գալիս։ Ի՞նչ ես հագնում։'] : w === 'sun' ? ['Hoy hace sol y calor. ¿Qué te pones?', 'Այսօր արևոտ և շոգ է։ Ի՞նչ ես հագնում։'] : ['Hoy está nublado y hace fresco. ¿Qué te pones?', 'Այսօր ամպամած և զով է։ Ի՞նչ ես հագնում։'];
    body = <>
      <h2>👕 <Es es="El armario" hy="Զգեստապահարան" /></h2>
      <Picker items={items} need={need} title={wt} onOk={() => { gameEvent({ t: 'home', action: 'ropa' }); reward(8, 10); if (w === 'sun' && !st.outfit.cap && st.inventory.includes('cap')) setState({ outfit: { ...st.outfit, cap: true } }); close(); }} />
    </>;
  }
  if (what === 'bolsa') {
    const items: It[] = [
      { es: 'las botas', hy: 'բութսեր', emoji: '👟' }, { es: 'la camiseta', hy: 'մարզաշապիկ', emoji: '👕' }, { es: 'la toalla', hy: 'սրբիչ', emoji: '🧺' },
      { es: 'la botella de agua', hy: 'ջրի շիշ', emoji: '🧴' }, { es: 'los calcetines', hy: 'գուլպաներ', emoji: '🧦' }, { es: 'el ordenador', hy: 'համակարգիչ', emoji: '💻' },
      { es: 'la almohada', hy: 'բարձ', emoji: '🛏️' }, { es: 'el libro de matemáticas', hy: 'մաթեմատիկայի գիրք', emoji: '📘' }, { es: 'la pizza', hy: 'պիցցա', emoji: '🍕' },
    ];
    body = <>
      <h2>👜 <Es es="La bolsa de deporte" hy="Մարզապայուսակ" /></h2>
      <div className="card small">📋 <Es es="Mensaje del entrenador: Para el entrenamiento necesitas las botas, la camiseta, los calcetines, la toalla y la botella de agua." hy="Մարզչի հաղորդագրությունը՝ մարզման համար քեզ պետք են բութսերը, մարզաշապիկը, գուլպաները, սրբիչը և ջրի շիշը։" /></div>
      <Picker items={items} need={['las botas', 'la camiseta', 'la toalla', 'la botella de agua', 'los calcetines']} title={['¿Qué metes en la bolsa?', 'Ի՞նչ ես դնում պայուսակի մեջ։']} onOk={() => { gameEvent({ t: 'home', action: 'bolsa' }); reward(8, 10); close(); }} />
    </>;
  }
  if (what === 'desayuno') body = <Breakfast close={close} />;
  if (what === 'calendario') body = <Calendar close={close} />;
  if (what === 'tele') {
    const news: [string, string][] = [
      ['Noticias de deportes: Raz, el número siete, es la nueva estrella de la ciudad.', 'Սպորտային լուրեր՝ Ռազը՝ յոթ համարը, քաղաքի նոր աստղն է։'],
      [`El equipo de Raz ha ganado ${st.wins} partidos esta temporada.`, `Ռազի թիմը այս մրցաշրջանում հաղթել է ${st.wins} խաղում։`],
      ['El tiempo: mañana hará sol por la mañana y lloverá por la tarde.', 'Եղանակ՝ վաղը առավոտյան արևոտ կլինի, իսկ երեկոյան անձրև կգա։'],
      ['El sábado hay un torneo en el Estadio RAZ 7.', 'Շաբաթ օրը RAZ 7 մարզադաշտում մրցաշար կա։'],
    ];
    body = <>
      <h2>📺 <Es es="La televisión" hy="Հեռուստացույց" /></h2>
      {news.map(([es, hy]) => <div key={es} className="card" style={{ marginBottom: 6 }}><Es es={es} hy={hy} /><div className="hy">{hy}</div></div>)}
      <Quiz qs={[{ kind: 'choice', q: ['¿Qué tiempo hará mañana por la tarde?', 'Ինչպիսի՞ եղանակ կլինի վաղը երեկոյան։'], options: [['Lloverá.', 'Անձրև կգա։'], ['Hará sol.', 'Արևոտ կլինի։'], ['Nevará.', 'Ձյուն կգա։']], correct: 0 }]} onDone={(c) => { if (c) reward(5, 10); close(); }} />
    </>;
  }
  if (what === 'ordenador') {
    const lv = levelOf(st.xp);
    const next = MISSIONS.filter((m) => !st.done.includes(m.id)).slice(0, 3);
    body = <>
      <h2>💻 <Es es="El ordenador" hy="Համակարգիչ" /></h2>
      <div className="card"><b>📧 <Es es="Correo del entrenador" hy="Նամակ մարզչից" /></b>
        <p><Es es={`Hola, Raz: Estás en el nivel ${lv.n}, ${lv.es}. ¡Muy bien! Has marcado ${st.goals} goles y has ganado ${st.cups.length} copas.`} hy={`Բարև, Ռազ։ Դու ${lv.n}-րդ մակարդակում ես՝ ${lv.hy}։ Շատ լավ։ Խփել ես ${st.goals} գոլ և նվաճել ${st.cups.length} գավաթ։`} /></p>
        <p><Es es="Esta semana tienes que hacer estas misiones:" hy="Այս շաբաթ պետք է կատարես այս առաքելությունները՝" /></p>
        <ul>{next.map((m) => <li key={m.id}><Es es={m.es} hy={m.hy} /></li>)}</ul>
        <p><Es es="Un abrazo. Tu entrenador." hy="Գրկում եմ։ Քո մարզիչը։" /></p>
      </div>
      <div className="card" style={{ marginTop: 8 }}><b>🌐 <Es es="Mis palabras aprendidas" hy="Իմ սովորած բառերը" /></b>: {st.learned.length}</div>
    </>;
  }
  return <div className="panel"><button className="close-x" onClick={close}>✕</button>{body}</div>;
}

function Breakfast({ close }: { close: () => void }) {
  const recipes = useMemo(() => shuffle([
    { es: 'una tortilla de patatas', hy: 'կարտոֆիլով ձվածեղ', need: ['los huevos', 'la patata', 'la cebolla'], steps: 'Primero corto las patatas y después frío los huevos', stepsHy: 'Սկզբում կտրատում եմ կարտոֆիլը, հետո տապակում ձվերը' },
    { es: 'pan con tomate', hy: 'հաց լոլիկով', need: ['el pan', 'el tomate', 'el aceite'], steps: 'Primero tuesto el pan y después pongo tomate', stepsHy: 'Սկզբում թխում եմ հացը, հետո լոլիկ դնում' },
    { es: 'un batido de fresa', hy: 'ելակի կոկտեյլ', need: ['la leche', 'la fresa', 'el plátano'], steps: 'Pongo la fruta y la leche en la batidora', stepsHy: 'Միրգն ու կաթը դնում եմ հարիչի մեջ' },
  ])[0], []);
  const all: It[] = [
    { es: 'los huevos', hy: 'ձվեր', emoji: '🥚' }, { es: 'la patata', hy: 'կարտոֆիլ', emoji: '🥔' }, { es: 'la cebolla', hy: 'սոխ', emoji: '🧅' },
    { es: 'el pan', hy: 'հաց', emoji: '🍞' }, { es: 'el tomate', hy: 'լոլիկ', emoji: '🍅' }, { es: 'el aceite', hy: 'ձեթ', emoji: '🫒' },
    { es: 'la leche', hy: 'կաթ', emoji: '🥛' }, { es: 'la fresa', hy: 'ելակ', emoji: '🍓' }, { es: 'el plátano', hy: 'բանան', emoji: '🍌' }, { es: 'el chocolate', hy: 'շոկոլադ', emoji: '🍫' },
  ];
  const [stage, setStage] = useState(0);
  return <>
    <h2>🍳 <Es es="La cocina" hy="Խոհանոց" /></h2>
    <div className="card small">👩 <Es es={`Mamá: Hoy preparamos ${recipes.es}. Necesitas: ${recipes.need.join(', ')}.`} hy={`Մայրիկ՝ Այսօր պատրաստում ենք ${recipes.hy}։ Քեզ պետք է՝ ${recipes.need.length} մթերք։`} auto /></div>
    {stage === 0 && <Picker items={all} need={recipes.need} title={['Abre la nevera y coge los ingredientes.', 'Բացի՛ր սառնարանը և վերցրո՛ւ բաղադրիչները։']} onOk={() => setStage(1)} />}
    {stage === 1 && <Quiz qs={[{ kind: 'build', q: ['¿Cómo lo preparas? Ordena la frase.', 'Ինչպե՞ս ես պատրաստում։ Դասավորի՛ր նախադասությունը։'], answer: recipes.steps, hy: recipes.stepsHy }]} onDone={() => { sfx('win'); gameEvent({ t: 'home', action: 'desayuno' }); reward(10, 15, ['¡Qué rico! ¡Buen provecho!', 'Ի՜նչ համեղ է։ Բարի ախորժակ։']); close(); }} />}
  </>;
}

function Calendar({ close }: { close: () => void }) {
  const st = useGame((s) => s);
  const real = new Date();
  const dow = (st.day + 0) % 7;
  const month = real.getMonth();
  const parts: [string, string][] = [['Por la mañana', 'Առավոտյան'], ['Por la tarde', 'Կեսօրից հետո'], ['Por la noche', 'Երեկոյան']];
  const acts: [string, string][] = [['iré a la escuela', 'կգնամ դպրոց'], ['entrenaré en el estadio', 'կմարզվեմ մարզադաշտում'], ['compraré fruta', 'միրգ կգնեմ'], ['jugaré a los dardos', 'դարթս կխաղամ'], ['leeré un libro', 'գիրք կկարդամ'], ['dormiré', 'կքնեմ']];
  const [plan, setPlan] = useState<number[]>([-1, -1, -1]);
  const ok = plan.every((p) => p >= 0);
  return <>
    <h2>📅 <Es es="El calendario" hy="Օրացույց" /></h2>
    <p><Es es={`Hoy es ${DAYS[dow][0]}. Estamos en ${MONTHS[month][0]}.`} hy={`Այսօր ${DAYS[dow][1]} է։ Հիմա ${MONTHS[month][1]} ամիսն է։`} auto /></p>
    <div className="row">{DAYS.map(([es, hy], i) => <span key={es} className={'chip' + (i === dow ? ' or' : '')}><Es es={es} hy={hy} /></span>)}</div>
    <h3><Es es="Planifica tu día de mañana" hy="Պլանավորի՛ր վաղվա օրդ" /></h3>
    {parts.map(([es, hy], pi) => (
      <div key={es} style={{ marginBottom: 6 }}>
        <b><Es es={es} hy={hy} /></b>
        <div className="row">{acts.map(([a, ah], ai) => <button key={a} className={'btn sm' + (plan[pi] === ai ? ' primary' : '')} onClick={() => { const p = [...plan]; p[pi] = ai; setPlan(p); speak(`${es.toLowerCase()} ${a}`); }}>{a} <span className="hy">({ah})</span></button>)}</div>
      </div>))}
    {ok && <div className="card" style={{ marginTop: 8 }}>{plan.map((a, i) => <div key={i}><Es es={`Mañana ${parts[i][0].toLowerCase()} ${acts[a][0]}.`} hy={`Վաղը ${parts[i][1].toLowerCase()} ${acts[a][1]}։`} /></div>)}</div>}
    <button className="btn primary" style={{ marginTop: 8 }} disabled={!ok} onClick={() => { gameEvent({ t: 'home', action: 'plan' }); reward(8, 12, ['¡Buen plan! (Futuro Simple)', 'Լավ պլան է (ապառնի ժամանակ)։']); close(); }}>✔ <Es es="Guardar el plan" hy="Պահպանել պլանը" /></button>
  </>;
}
