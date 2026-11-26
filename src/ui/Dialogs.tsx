import { useEffect, useMemo, useState } from 'react';
import { Es } from './Es';
import { Quiz, shuffle } from './Quiz';
import { gameEvent } from '../game/bus';
import { basket } from '../game/basket';
import { cityById } from '../data/spain';
import { TOPICS, type GQ } from '../data/grammar';
import { numEs } from '../data/dictionary';
import { getState, reward, setState, toast } from '../store';
import { sfx, speak } from '../speech';

type Opt = { es: string; hy: string; next?: number | 'end'; ok?: boolean; act?: () => void };
type Node = { who: string; es: string; hy: string; options?: Opt[]; quiz?: GQ[]; onQuiz?: (c: number) => void; build?: { answer: string; hy: string; extra?: string[] } };
export type DialogReq = { script?: string; nodes?: Node[]; stats?: any; city?: string; onDone?: (x?: any) => void };

function script(req: DialogReq): Node[] {
  const st = getState();
  switch (req.script) {
    case 'turista': return [
      { who: 'Turista', es: '¡Hola! Perdona, ¿hablas español? Estoy perdido.', hy: 'Բարև՛։ Ներողություն, իսպաներեն խոսո՞ւմ ես։ Ես մոլորվել եմ։', options: [{ es: 'Sí, claro. ¿Adónde vas?', hy: 'Այո, իհարկե։ Ո՞ւր ես գնում։', next: 1 }] },
      { who: 'Turista', es: 'Voy a la estación de tren. ¿Dónde está?', hy: 'Գնում եմ երկաթուղային կայարան։ Որտե՞ղ է այն։', options: [
        { es: 'Está al lado del estadio, a la derecha.', hy: 'Մարզադաշտի կողքին է՝ աջ կողմում։', next: 2, ok: true },
        { es: 'Está dentro del supermercado.', hy: 'Սուպերմարկետի ներսում է։', next: 3 },
        { es: 'Está debajo de la playa.', hy: 'Լողափի տակ է։', next: 3 },
      ] },
      { who: 'Turista', es: '¡Muchas gracias! Eres muy amable. Toma, un regalo.', hy: 'Շատ շնորհակալ եմ։ Դու շատ բարի ես։ Վերցրու, նվեր։', options: [{ es: '¡De nada! ¡Buen viaje!', hy: 'Չարժե։ Բարի ճանապարհ։', next: 'end', act: () => gameEvent({ t: 'talk', id: 'turista-ok' }) }] },
      { who: 'Turista', es: 'Mmm... no creo. Mira el mapa (tecla M). ¿Dónde está la estación?', hy: 'Հըմ... չեմ կարծում։ Նայի՛ր քարտեզին (M ստեղն)։ Որտե՞ղ է կայարանը։', options: [{ es: 'Perdón, déjame pensar.', hy: 'Ներողություն, թույլ տուր մտածեմ։', next: 1 }] },
    ];
    case 'coach': {
      return [
        { who: 'Entrenador', es: '¡Hola, Raz! ¿Estás preparado para el entrenamiento?', hy: 'Բարև, Ռազ։ Պատրա՞ստ ես մարզմանը։', options: [
          { es: 'Sí, estoy preparado.', hy: 'Այո, պատրաստ եմ։', next: 1, ok: true }, { es: 'No, estoy cansado.', hy: 'Ոչ, հոգնած եմ։', next: 4 }] },
        { who: 'Entrenador', es: '¿En qué posición juegas?', hy: 'Ո՞ր դիրքում ես խաղում։', options: [
          { es: 'Juego de centrocampista.', hy: 'Խաղում եմ որպես կիսապաշտպան։', next: 2 }, { es: 'Juego de delantero.', hy: 'Խաղում եմ որպես հարձակվող։', next: 2 }, { es: 'Juego de portero.', hy: 'Խաղում եմ որպես դարպասապահ։', next: 2 }] },
        { who: 'Entrenador', es: '¿Has entrenado hoy?', hy: 'Այսօր մարզվե՞լ ես։', build: { answer: 'Sí he entrenado esta mañana', hy: 'Այո, այսօր առավոտյան մարզվել եմ', extra: ['entrené', 'mañana'] } },
        { who: 'Entrenador', es: '¡Muy bien! Entra en la base de entrenamiento. ¡Confía en ti mismo!', hy: 'Շատ լավ։ Մտի՛ր մարզաբազա։ Վստահի՛ր ինքդ քեզ։', options: [{ es: '¡Vamos!', hy: 'Գնացինք։', next: 'end' }] },
        { who: 'Entrenador', es: 'Pues bebe agua y descansa un poco. ¡Luego calienta primero!', hy: 'Ուրեմն ջուր խմիր և մի քիչ հանգստացիր։ Հետո սկզբում նախավարժանք արա։', options: [{ es: 'Vale, entrenador.', hy: 'Լավ, մարզիչ։', next: 'end' }] },
      ];
    }
    case 'frutero': {
      const add = (es: string, n: number) => () => { basket.get().has ? (basket.add(es, n, true), sfx('pop')) : toast('Primero coge una cesta.', 'Նախ վերցրո՛ւ զամբյուղ։', 'bad'); };
      return [
        { who: 'Frutero', es: 'Buenos días, ¿qué necesitas?', hy: 'Բարի օր, ի՞նչ է քեզ պետք։', options: [
          { es: 'Necesito un kilo de manzanas.', hy: 'Ինձ մեկ կիլոգրամ խնձոր է պետք։', next: 1, act: add('la manzana', 5) },
          { es: 'Necesito medio kilo de fresas.', hy: 'Ինձ կես կիլոգրամ ելակ է պետք։', next: 1, act: add('la fresa', 2) },
          { es: 'Solo estoy mirando, gracias.', hy: 'Ուղղակի նայում եմ, շնորհակալություն։', next: 'end' }] },
        { who: 'Frutero', es: '¿Algo más?', hy: 'Էլի՞ ինչ-որ բան։', options: [
          { es: 'Sí, también quiero dos tomates.', hy: 'Այո, նաև երկու լոլիկ եմ ուզում։', next: 2, act: add('el tomate', 2) },
          { es: 'Sí, una lechuga, por favor.', hy: 'Այո, մեկ հազար, խնդրում եմ։', next: 2, act: () => basket.get().has && basket.add('la lechuga', 1, true) },
          { es: 'No, nada más. Gracias.', hy: 'Ոչ, ուրիշ ոչինչ։ Շնորհակալություն։', next: 3 }] },
        { who: 'Frutero', es: 'Muy bien. Ya está pesado. Paga en la caja, por favor.', hy: 'Շատ լավ։ Արդեն կշռված է։ Վճարի՛ր դրամարկղում, խնդրում եմ։', options: [{ es: 'Aquí tiene. Muchas gracias.', hy: 'Ահա, խնդրեմ։ Շատ շնորհակալություն։', next: 'end' }] },
        { who: 'Frutero', es: '¡A ti! Que tengas un buen día.', hy: 'Քեզ։ Լավ օր ունեցիր։', options: [{ es: '¡Adiós!', hy: 'Ցտեսություն։', next: 'end' }] },
      ];
    }
    case 'camarero': case 'camarero-rest': return [
      { who: 'Camarero', es: '¡Hola! Siéntate a una mesa, por favor. Ahora voy.', hy: 'Բարև։ Նստի՛ր սեղանի մոտ, խնդրում եմ։ Հիմա կգամ։', options: [{ es: 'Vale, gracias.', hy: 'Լավ, շնորհակալություն։', next: 'end' }] },
    ];
    case 'mama': {
      const h = st.time;
      const greet: [string, string] = h < 12 ? ['¡Buenos días, cariño!', 'Բարի լույս, սիրելիս։'] : h < 20 ? ['¡Buenas tardes, Raz!', 'Բարի օր, Ռազ։'] : ['¡Buenas noches, Raz! Es tarde.', 'Բարի գիշեր, Ռազ։ Ուշ է։'];
      return [
        { who: 'Mamá', es: greet[0], hy: greet[1], options: [
          { es: '¿Qué tengo que hacer hoy?', hy: 'Ի՞նչ պետք է անեմ այսօր։', next: 1 },
          { es: 'Mamá, ¿me das dinero para la compra?', hy: 'Մամ, գումար կտա՞ս գնումների համար։', next: 2 },
          { es: 'Tengo hambre.', hy: 'Սոված եմ։', next: 3 }] },
        { who: 'Mamá', es: 'Tienes que preparar la bolsa de deporte y desayunar. ¡Y después tienes que ir al entrenamiento!', hy: 'Պետք է հավաքես մարզապայուսակը և նախաճաշես։ Իսկ հետո պետք է գնաս մարզման։', options: [{ es: 'Vale, mamá.', hy: 'Լավ, մամ։', next: 'end' }] },
        { who: 'Mamá', es: 'Toma veinte euros. Compra fruta y verdura, por favor.', hy: 'Վերցրու քսան եվրո։ Միրգ և բանջարեղեն գնիր, խնդրում եմ։', options: [{ es: '¡Gracias, mamá!', hy: 'Շնորհակալություն, մամ։', next: 'end', act: () => { setState((s) => ({ euros: Math.max(s.euros, 20) })); sfx('coin'); } }] },
        { who: 'Mamá', es: 'En la cocina hay pan, huevos y leche. ¡Prepara el desayuno!', hy: 'Խոհանոցում հաց, ձու և կաթ կա։ Պատրաստի՛ր նախաճաշը։', options: [{ es: '¡Ahora mismo!', hy: 'Հենց հիմա։', next: 'end' }] },
      ];
    }
    case 'hotel': {
      const c = cityById(req.city!);
      return [
        { who: 'Recepcionista', es: `¡Bienvenido al Hotel Naranja de ${c.es}! ¿Tienes una reserva?`, hy: `Բարի գալուստ ${c.hy}ի «Նարինջ» հյուրանոց։ Ամրագրում ունե՞ս։`, options: [
          { es: 'Sí, tengo una reserva a nombre de Raz.', hy: 'Այո, ամրագրում ունեմ Ռազի անունով։', next: 1, ok: true }, { es: 'Quiero comprar un helado.', hy: 'Ուզում եմ պաղպաղակ գնել։', next: 4 }] },
        { who: 'Recepcionista', es: '¿Me enseñas tu pasaporte, por favor?', hy: 'Ցույց կտա՞ս անձնագիրդ, խնդրում եմ։', options: [{ es: 'Sí, aquí tiene mi pasaporte.', hy: 'Այո, ահա իմ անձնագիրը։', next: 2 }] },
        { who: 'Recepcionista', es: '¿Cuántas noches vas a estar?', hy: 'Քանի՞ գիշեր ես մնալու։', options: [
          { es: 'Dos noches, por favor.', hy: 'Երկու գիշեր, խնդրում եմ։', next: 3 }, { es: 'Tres noches.', hy: 'Երեք գիշեր։', next: 3 }] },
        { who: 'Recepcionista', es: 'Perfecto. Tu habitación es la número siete, en el segundo piso. Aquí tienes la llave.', hy: 'Հիանալի է։ Քո սենյակը յոթերորդն է՝ երկրորդ հարկում։ Ահա բանալին։', options: [{ es: '¡Muchas gracias!', hy: 'Շատ շնորհակալություն։', next: 'end', ok: true, act: () => { req.onDone?.(); sfx('coin'); } }] },
        { who: 'Recepcionista', es: 'Esto es un hotel, no una heladería. 😄', hy: 'Սա հյուրանոց է, ոչ թե պաղպաղակի սրահ։ 😄', options: [{ es: 'Perdón. Tengo una reserva.', hy: 'Ներողություն։ Ամրագրում ունեմ։', next: 1 }] },
      ];
    }
    case 'cityquiz': {
      const c = cityById(req.city!);
      return [
        { who: c.local.name, es: `¡Hola! Soy ${c.local.name}. ${c.descEs}`, hy: `Բարև։ Ես ${c.local.name}ն եմ։ ${c.descHy}`, options: [{ es: '¡Encantado! ¿Me haces unas preguntas?', hy: 'Շատ հաճելի է։ Մի քանի հարց կտա՞ս։', next: 1 }] },
        { who: c.local.name, es: c.weatherEs, hy: c.weatherHy, quiz: c.local.quiz.map((q) => ({ kind: 'choice', q: q.q, options: q.options, correct: q.correct })), onQuiz: (n) => req.onDone?.(n) },
      ];
    }
    case 'postmatch': {
      const s = req.stats as { us: number; them: number; result: string };
      const goalsQ: GQ = { kind: 'choice', q: ['¿Cuántos goles marcó tu equipo?', 'Քանի՞ գոլ խփեց քո թիմը։'], options: [
        [`Marcamos ${s.us === 1 ? 'un gol' : numEs(s.us) + ' goles'}.`, `${s.us} գոլ խփեցինք։`], [`Marcamos ${numEs(s.us + 2)} goles.`, `${s.us + 2} գոլ խփեցինք։`], [`Marcaremos ${numEs(s.us + 1)} goles.`, `${s.us + 1} գոլ կխփենք։`]], correct: 0 };
      const resQ: GQ = { kind: 'choice', q: ['¿Cómo fue el partido? ¿Ganasteis?', 'Ինչպե՞ս անցավ խաղը։ Հաղթեցի՞ք։'], options: s.result === 'win'
        ? [['Sí, ganamos el partido.', 'Այո, հաղթեցինք։'], ['No, perdimos.', 'Ոչ, պարտվեցինք։'], ['Ganaremos mañana.', 'Վաղը կհաղթենք։']]
        : s.result === 'draw' ? [['Empatamos.', 'Ոչ-ոքի խաղացինք։'], ['Ganamos.', 'Հաղթեցինք։'], ['Perdimos.', 'Պարտվեցինք։']]
        : [['Perdimos, pero jugamos bien.', 'Պարտվեցինք, բայց լավ խաղացինք։'], ['Ganamos fácil.', 'Հեշտությամբ հաղթեցինք։'], ['Empataremos.', 'Ոչ-ոքի կխաղանք։']], correct: 0 };
      const extra = shuffle([...TOPICS.find((t) => t.id === 'indefinido')!.qs, ...TOPICS.find((t) => t.id === 'imperfecto')!.qs, ...TOPICS.find((t) => t.id === 'futuro')!.qs, ...TOPICS.find((t) => t.id === 'perfecto')!.qs]).slice(0, 2);
      return [
        { who: 'Entrenador', es: s.result === 'win' ? '¡Bien hecho, Raz! ¡Qué partido!' : s.result === 'draw' ? '¡Buen partido! Un empate.' : 'No pasa nada. ¡Sigue jugando y entrenando!', hy: s.result === 'win' ? 'Ապրե՛ս, Ռազ։ Ի՜նչ խաղ էր։' : s.result === 'draw' ? 'Լավ խաղ էր։ Ոչ-ոքի։' : 'Ոչինչ։ Շարունակի՛ր խաղալ և մարզվել։',
          options: [{ es: 'Gracias, entrenador.', hy: 'Շնորհակալություն, մարզիչ։', next: 1 }] },
        { who: 'Entrenador', es: 'Ahora responde a mis preguntas en español.', hy: 'Հիմա պատասխանի՛ր իմ հարցերին իսպաներենով։', quiz: [resQ, goalsQ, ...extra],
          onQuiz: (n) => { gameEvent({ t: 'quiz', topic: 'coach', correct: n }); if (n >= 3) reward(15, 25); } },
      ];
    }
  }
  return req.nodes ?? [];
}

export function DialogRunner({ req, close }: { req: DialogReq; close: () => void }) {
  const nodes = useMemo(() => script(req), [req]);
  const [i, setI] = useState(0);
  const [built, setBuilt] = useState(false);
  const n = nodes[i];
  useEffect(() => { if (req.script === 'coach') gameEvent({ t: 'talk', id: 'coach' }); }, [req]);
  useEffect(() => { if (n && !n.quiz) speak(n.es); }, [n]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.key === 'Enter' || e.key === ' ') && n && !n.options && !n.quiz && !n.build) { e.preventDefault(); advance(); } if (e.key === 'Escape') finish(); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });
  const finish = () => { if (req.script !== 'postmatch' && req.script !== 'hotel' && req.script !== 'cityquiz') req.onDone?.(); if (req.script === 'postmatch') req.onDone?.(); close(); };
  const advance = (next?: number | 'end') => {
    const t = next ?? i + 1;
    if (t === 'end' || t >= nodes.length) finish(); else { setI(t); setBuilt(false); }
  };
  if (!n) { setTimeout(close, 0); return null; }
  return (
    <div className="dialog" onPointerDown={(e) => e.stopPropagation()}>
      <button className="close-x" onClick={finish}>✕</button>
      <div className="who">{n.who}</div>
      <div className="line"><Es es={n.es} hy={n.hy} /></div>
      <div className="hy">{n.hy}</div>
      {n.quiz && <div style={{ marginTop: 10 }}><Quiz qs={n.quiz} who={n.who} onDone={(c, total) => { n.onQuiz?.(c); toast(`${c}/${total} respuestas correctas`, `${c}/${total} ճիշտ պատասխան`, c >= total / 2 ? 'medal' : 'info'); advance('end'); }} /></div>}
      {n.build && !built && <div style={{ marginTop: 10 }}><Quiz qs={[{ kind: 'build', q: ['Responde construyendo la frase:', 'Պատասխանի՛ր՝ կազմելով նախադասությունը'], answer: n.build.answer, hy: n.build.hy, extra: n.build.extra }]} onDone={(c) => { if (c) reward(5, 10); setBuilt(true); advance(); }} /></div>}
      {n.options && <div className="opts">{n.options.map((o, k) => (
        <button key={k} className="opt" onClick={() => { speak(o.es); o.act?.(); advance(o.next); }}>💬 <b>{o.es}</b> <span className="hy">— {o.hy}</span></button>))}</div>}
      {!n.options && !n.quiz && !n.build && <div className="row" style={{ marginTop: 10 }}><button className="btn primary" onClick={() => advance()}>▶</button></div>}
    </div>
  );
}
