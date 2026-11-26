import { useMemo, useState } from 'react';
import { Es } from './Es';
import { basket, useBasket } from '../game/basket';
import { productByEs, euros, type Product } from '../data/products';
import { NUMBERS, numEs } from '../data/dictionary';
import { getState, reward, setState, useGame } from '../store';
import { gameEvent } from '../game/bus';
import { sfx, speak } from '../speech';
import { shuffle } from './Quiz';

const plural = (es: string, n: number) => {
  const base = es.replace(/^(el|la|los|las) /, '');
  if (n === 1 || /s$/.test(base)) return base;
  if (/[aeiouáéó]$/.test(base)) return base + 's';
  if (base.endsWith('ón')) return base.replace(/ón$/, 'ones');
  if (base.endsWith('z')) return base.replace(/z$/, 'ces');
  return base + 'es';
};
export const qtyEs = (es: string, n: number) => `${n === 1 ? (/^(la|las) /.test(es) ? 'una' : 'un') : numEs(n)} ${plural(es, n)}`;
const kgEs = (kg: number) => (Math.abs(kg - 1) < 0.01 ? 'un kilo' : Math.abs(kg - 0.5) < 0.01 ? 'medio kilo' : `${String(Math.round(kg * 100) / 100).replace('.', ',')} kilos`);

export function lineTotal(es: string, qty: number) { const p = productByEs(es); return p.perKg ? p.price * qty * (p.kgEach ?? 0.2) : p.price * qty; }

// ------------------------------------------------------------- product
export function ProductPanel({ p, close }: { p: Product; close: () => void }) {
  const [n, setN] = useState(p.es === 'la manzana' ? 5 : 1);
  const kg = p.perKg ? n * (p.kgEach ?? 0.2) : 0;
  return (
    <div className="panel" style={{ maxWidth: 460 }}>
      <button className="close-x" onClick={close}>✕</button>
      <div style={{ fontSize: 64, textAlign: 'center' }}>{p.emoji}</div>
      <h2 style={{ textAlign: 'center' }}><Es es={p.es} hy={p.hy} auto /></h2>
      <div className="hy" style={{ textAlign: 'center' }}>{p.hy}</div>
      <p style={{ textAlign: 'center' }}>
        {p.perKg ? <Es es={`Cuesta ${euros(p.price)} el kilo.`} hy={`Մեկ կիլոգրամն արժե ${euros(p.price)}։`} /> : <Es es={`Cuesta ${euros(p.price)}.`} hy={`Արժե ${euros(p.price)}։`} />}
      </p>
      <div className="row" style={{ justifyContent: 'center' }}>
        <button className="btn" onClick={() => setN(Math.max(1, n - 1))}>−</button>
        <div style={{ minWidth: 160, textAlign: 'center', fontWeight: 900, fontSize: 20 }}><Es es={qtyEs(p.es, n)} hy={`${n} × ${p.hy}`} /></div>
        <button className="btn" onClick={() => setN(Math.min(20, n + 1))}>+</button>
      </div>
      {p.perKg && <p className="small" style={{ textAlign: 'center' }}><Es es={`Pesa más o menos ${kgEs(kg)}. Hay que pesarlo en la báscula.`} hy={`Կշռում է մոտ ${kg.toFixed(2)} կգ։ Պետք է կշռել կշեռքի վրա։`} /></p>}
      <div className="row" style={{ justifyContent: 'center', marginTop: 10 }}>
        <button className="btn primary" onClick={() => { basket.add(p.es, n); sfx('pop'); speak(`Cojo ${qtyEs(p.es, n)}`); close(); }}>🧺 <Es es="Poner en la cesta" hy="Դնել զամբյուղի մեջ" /></button>
      </div>
      <BasketView />
    </div>
  );
}

export function BasketView() {
  const b = useBasket();
  if (!b.lines.length) return <p className="small" style={{ textAlign: 'center' }}>🧺 <Es es="La cesta está vacía." hy="Զամբյուղը դատարկ է։" /></p>;
  return (
    <div className="card" style={{ marginTop: 10 }}>
      <b>🧺 <Es es="Mi cesta" hy="Իմ զամբյուղը" /></b>
      {b.lines.map((l) => { const p = productByEs(l.es); return (
        <div key={l.es} className="between" style={{ padding: '3px 0' }}>
          <span>{p.emoji} <Es es={qtyEs(l.es, l.qty)} hy={`${l.qty} × ${p.hy}`} /> {p.perKg && (l.weighed ? '⚖️✅' : '⚖️❓')}</span>
          <span>{euros(lineTotal(l.es, l.qty))} <button className="btn sm" onClick={() => basket.remove(l.es)}>✕</button></span>
        </div>); })}
    </div>
  );
}

// ------------------------------------------------------------- scale
export function ScalePanel({ close }: { close: () => void }) {
  const b = useBasket();
  const loose = b.lines.filter((l) => productByEs(l.es).perKg);
  const [shown, setShown] = useState(false);
  return (
    <div className="panel" style={{ maxWidth: 480 }}>
      <button className="close-x" onClick={close}>✕</button>
      <h2>⚖️ <Es es="La báscula" hy="Կշեռք" /></h2>
      {!loose.length ? <p><Es es="No tienes fruta ni verdura para pesar." hy="Կշռելու միրգ կամ բանջարեղեն չունես։" /></p> : (
        <>
          {loose.map((l) => { const p = productByEs(l.es); const kg = l.qty * (p.kgEach ?? 0.2); return (
            <div key={l.es} className="card" style={{ marginBottom: 6 }}>
              <div className="between"><span>{p.emoji} <Es es={qtyEs(l.es, l.qty)} hy={`${l.qty} × ${p.hy}`} /></span>{shown && <b style={{ color: '#39ff14', fontFamily: 'monospace' }}>{kg.toFixed(2)} kg</b>}</div>
              {shown && <div className="small"><Es es={`Pesa ${kgEs(kg)}. Son ${euros(kg * p.price)}.`} hy={`Կշռում է ${kg.toFixed(2)} կգ։ Արժե ${euros(kg * p.price)}։`} /></div>}
            </div>); })}
          <button className="btn primary" onClick={() => { setShown(true); basket.weighAll(); sfx('coin'); speak('Ya está pesado. Pon la etiqueta.'); }}>⚖️ <Es es="Pesar y poner la etiqueta" hy="Կշռել և փակցնել պիտակը" /></button>
        </>
      )}
    </div>
  );
}

// ------------------------------------------------------------- pay box (euros)
const DENOMS = [20, 10, 5, 2, 1, 0.5, 0.2, 0.1];
const moneyStyle = (d: number) => ({ background: d >= 5 ? ['#9fd3ff', '#ff9e80', '#b9f6ca'][[20, 10, 5].indexOf(d)] : d >= 1 ? '#e0c068' : '#d8b56a' });

/** Pay a total by choosing bills & coins, then answer how much change you get. */
export function PayBox({ total, onPaid }: { total: number; onPaid: (given: number) => void }) {
  const wallet = useGame((s) => s.euros);
  const [given, setGiven] = useState<number[]>([]);
  const sum = Math.round(given.reduce((a, b) => a + b, 0) * 100) / 100;
  const [stage, setStage] = useState<'pay' | 'change'>('pay');
  const change = Math.round((sum - total) * 100) / 100;
  const options = useMemo(() => shuffle([change, Math.round((change + 1) * 100) / 100, Math.max(0, Math.round((change - 0.5) * 100) / 100), Math.round((change + 2) * 100) / 100].filter((v, i, a) => a.indexOf(v) === i)).slice(0, 3).concat(), [change]);
  const opts = options.includes(change) ? options : [change, ...options.slice(0, 2)];
  const [ans, setAns] = useState<number | null>(null);
  if (stage === 'change') return (
    <div>
      <div className="line"><Es es="¿Cuánto dinero te devuelven? (el cambio)" hy="Որքա՞ն գումար կվերադարձնեն քեզ (մանրը)։" auto /></div>
      <div className="opts">{opts.map((o) => (
        <button key={o} className={'opt' + (ans !== null && o === change ? ' right' : '') + (ans === o && o !== change ? ' wrong' : '')} disabled={ans !== null}
          onClick={() => { setAns(o); sfx(o === change ? 'coin' : 'bad'); speak(`${euros(o)}`); setTimeout(() => onPaid(sum), 1400); if (o === change) reward(5, 10, ['¡Cuentas muy bien!', 'Շատ լավ ես հաշվում։']); }}>
          <b>{euros(o)}</b>
        </button>))}</div>
    </div>
  );
  return (
    <div>
      <div className="between"><span><Es es={`Total: ${euros(total)}`} hy={`Ընդամենը՝ ${euros(total)}`} /></span><span className="small">👛 <Es es={`Tienes ${euros(wallet)}`} hy={`Ունես ${euros(wallet)}`} /></span></div>
      <div className="row" style={{ margin: '8px 0' }}>{DENOMS.map((d) => (
        <button key={d} className={'money' + (d < 5 ? ' coin' : '')} style={moneyStyle(d)} disabled={sum + d > wallet + 1e-6} onClick={() => { setGiven([...given, d]); sfx('click'); }}>{euros(d)}</button>))}</div>
      <div className="between"><span><Es es={`Das ${euros(sum)}`} hy={`Տալիս ես ${euros(sum)}`} /></span>{given.length > 0 && <button className="btn sm" onClick={() => setGiven([])}>↺</button>}</div>
      <div className="row" style={{ marginTop: 8 }}>
        <button className="btn primary" disabled={sum + 1e-6 < total} onClick={() => { if (change > 0.001) setStage('change'); else onPaid(sum); }}>💶 <Es es="Aquí tiene." hy="Ահա, խնդրեմ։" /></button>
        {total > wallet && <span className="small" style={{ color: '#ff8080' }}><Es es="No tienes bastante dinero. Quita algo de la cesta." hy="Բավարար գումար չունես։ Ինչ-որ բան հանի՛ր զամբյուղից։" /></span>}
      </div>
    </div>
  );
}

// ------------------------------------------------------------- checkout
export function CheckoutPanel({ close }: { close: () => void }) {
  const b = useBasket();
  const [step, setStep] = useState(0);
  const total = Math.round(b.lines.reduce((a, l) => a + lineTotal(l.es, l.qty), 0) * 100) / 100;
  const unweighed = b.lines.some((l) => productByEs(l.es).perKg && !l.weighed);
  const C = ({ es, hy }: { es: string; hy: string }) => <div style={{ margin: '6px 0' }}><span className="who">Cajera: </span><span className="line" style={{ fontSize: 18 }}><Es es={es} hy={hy} auto /></span></div>;
  const R = ({ es, hy }: { es: string; hy: string }) => <div style={{ margin: '6px 0', textAlign: 'right' }}><span className="who">Raz: </span><span style={{ fontWeight: 700 }}><Es es={es} hy={hy} /></span></div>;
  if (!b.lines.length && step === 0) return (
    <div className="panel" style={{ maxWidth: 460 }}><button className="close-x" onClick={close}>✕</button>
      <C es="Buenos días. Tu cesta está vacía. ¿Qué necesitas?" hy="Բարի օր։ Զամբյուղդ դատարկ է։ Ի՞նչ է քեզ պետք։" />
      <button className="btn" onClick={close}><Es es="Voy a buscar los productos." hy="Գնում եմ ապրանքները փնտրելու։" /></button>
    </div>);
  if (unweighed && step === 0) return (
    <div className="panel" style={{ maxWidth: 460 }}><button className="close-x" onClick={close}>✕</button>
      <C es="Primero tienes que pesar la fruta y la verdura en la báscula." hy="Նախ պետք է կշռես միրգն ու բանջարեղենը կշեռքի վրա։" />
      <button className="btn" onClick={close}><Es es="Vale, ahora vuelvo." hy="Լավ, հիմա կվերադառնամ։" /></button>
    </div>);
  return (
    <div className="panel" style={{ maxWidth: 520 }}>
      <button className="close-x" onClick={close}>✕</button>
      <h2>💶 <Es es="La caja" hy="Դրամարկղ" /></h2>
      <C es="Buenos días, ¿lo tienes todo?" hy="Բարի օր, ամեն ինչ ունե՞ս։" />
      {step === 0 && <button className="btn primary" onClick={() => setStep(1)}><Es es="Sí, ya lo tengo todo, gracias." hy="Այո, արդեն ամեն ինչ ունեմ, շնորհակալություն։" /></button>}
      {step === 1 && <>
        <R es="Sí, ya lo tengo todo, gracias." hy="Այո, արդեն ամեն ինչ ունեմ, շնորհակալություն։" />
        <div className="receipt">
          <b>SUPERMERCADO RAZ 7</b>
          {b.lines.map((l) => <div key={l.es} className="between"><span><Es es={qtyEs(l.es, l.qty)} hy={`${l.qty} × ${productByEs(l.es).hy}`} /></span><span>{euros(lineTotal(l.es, l.qty))}</span></div>)}
          <hr /><div className="between"><b>TOTAL</b><b>{euros(total)}</b></div>
        </div>
        <C es={`Son ${euros(total).replace(' €', '')} euros.`} hy={`${euros(total)} է։`} />
      </>}
      {step === 1 && <PayBox total={total} onPaid={(given) => {
        const items: Record<string, number> = {}; b.lines.forEach((l) => (items[l.es] = l.qty));
        setState((s) => ({ euros: Math.round((s.euros - total) * 100) / 100 }));
        gameEvent({ t: 'buy', items, total });
        reward(Math.min(20, Math.ceil(total)), 15);
        basket.clear(); sfx('coin');
        setStep(2);
        void given;
      }} />}
      {step === 2 && <>
        <C es="Aquí tienes el cambio y el tique. ¡Que tengas un buen día!" hy="Ահա մանրը և կտրոնը։ Լավ օր ունեցիր։" />
        <R es="Muchas gracias. ¡Adiós!" hy="Շատ շնորհակալություն։ Ցտեսություն։" />
        <button className="btn primary" onClick={close}>✔</button>
      </>}
    </div>
  );
}

export { NUMBERS };
