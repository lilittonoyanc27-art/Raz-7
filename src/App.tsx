import { useEffect, useState } from 'react';
import { Es, TranslationPopup, openTranslation } from './ui/Es';
import { levelOf, useGame } from './store';
import { MISSIONS } from './data/missions';
import { GameView, type StartAt } from './ui/GameView';
import { MissionsPage, DictionaryPage, ProgressPage, SettingsPage, TravelPage } from './ui/Pages';
import { MinigameHub } from './minigames/Hub';
import { bus } from './game/bus';
import { sfx } from './speech';

type Screen = 'menu' | 'game' | 'missions' | 'dictionary' | 'progress' | 'settings' | 'travel' | 'minigames';

const MENU: { id: string; es: string; hy: string; icon: string; sub: [string, string]; big?: boolean }[] = [
  { id: 'world', es: 'Mundo abierto', hy: 'Բաց աշխարհ', icon: '🌆', sub: ['Explora la ciudad libremente', 'Ազատ ուսումնասիրիր քաղաքը'], big: true },
  { id: 'missions', es: 'Misiones', hy: 'Առաքելություններ', icon: '🎯', sub: ['36 misiones y secretos', '36 առաքելություն և գաղտնիքներ'] },
  { id: 'football', es: 'Fútbol', hy: 'Ֆուտբոլ', icon: '⚽', sub: ['Partidos, penaltis, torneo', 'Խաղեր, 11-մետրանոցներ, մրցաշար'] },
  { id: 'travel', es: 'Viajes por España', hy: 'Ճանապարհորդություններ Իսպանիայում', icon: '✈️', sub: ['7 ciudades, 7 medallas', '7 քաղաք, 7 մեդալ'] },
  { id: 'minigames', es: 'Minijuegos', hy: 'Մինի խաղեր', icon: '🎮', sub: ['15 juegos', '15 խաղ'] },
  { id: 'training', es: 'Entrenamiento', hy: 'Մարզում', icon: '🏃', sub: ['Órdenes del entrenador', 'Մարզչի հրամանները'] },
  { id: 'dictionary', es: 'Diccionario', hy: 'Բառարան', icon: '📖', sub: ['Español — armenio', 'Իսպաներեն — հայերեն'] },
  { id: 'progress', es: 'Mi progreso', hy: 'Իմ առաջընթացը', icon: '📈', sub: ['Nivel, medallas, récords', 'Մակարդակ, մեդալներ, ռեկորդներ'] },
  { id: 'home', es: 'Mi casa', hy: 'Իմ տունը', icon: '🏠', sub: ['Tu habitación y tu día', 'Քո սենյակն ու օրը'] },
  { id: 'settings', es: 'Configuración', hy: 'Կարգավորումներ', icon: '⚙️', sub: ['Voz, gráficos, controles', 'Ձայն, գրաֆիկա, կառավարում'] },
];

export default function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const [startAt, setStartAt] = useState<StartAt>('city');
  useEffect(() => bus.on('translate', ({ es, hy, x, y }) => openTranslation(es, hy, x, y)), []);

  const play = (at: StartAt) => { setStartAt(at); setScreen('game'); };
  const back = () => setScreen('menu');

  return (
    <>
      {screen === 'menu' && <MainMenu onPick={(id) => {
        sfx('click');
        if (id === 'world') play('city');
        else if (id === 'football') play('estadio');
        else if (id === 'training') play('entrenamiento');
        else if (id === 'home') play('casa');
        else setScreen(id as Screen);
      }} />}
      {screen === 'game' && <GameView startAt={startAt} onQuit={back} />}
      {screen === 'missions' && <MissionsPage onBack={back} onPlay={() => play('city')} />}
      {screen === 'dictionary' && <DictionaryPage onBack={back} />}
      {screen === 'progress' && <ProgressPage onBack={back} />}
      {screen === 'settings' && <SettingsPage onBack={back} />}
      {screen === 'travel' && <TravelPage onBack={back} onGo={(at) => play(at)} />}
      {screen === 'minigames' && <MinigameHub onClose={back} />}
      <TranslationPopup />
    </>
  );
}

function MainMenu({ onPick }: { onPick: (id: string) => void }) {
  const st = useGame((s) => s);
  const lv = levelOf(st.xp);
  const pct = lv.next ? ((st.xp - lv.xp) / (lv.next.xp - lv.xp)) * 100 : 100;
  return (
    <div className="menu">
      <div className="menu-inner">
        <div className="logo">RAZ <b>7</b></div>
        <div className="tag"><Es es="TU CIUDAD. TU EQUIPO. TU AVENTURA." hy="Քո քաղաքը։ Քո թիմը։ Քո արկածը։" /></div>
        <div className="tag2"><Es es="¡Conviértete en una leyenda!" hy="Դարձի՛ր լեգենդ։" /></div>
        <div className="statbar">
          <span className="chip or">⭐ <Es es={`Nivel ${lv.n} — ${lv.es}`} hy={`Մակարդակ ${lv.n} — ${lv.hy}`} /></span>
          <span className="chip">🪙 {st.coins} RAZ Coins</span>
          <span className="chip">🎯 {st.done.length}/{MISSIONS.length}</span>
          <span className="chip">🏅 {st.medals.length}/7</span>
          <span className="chip">🏆 {st.cups.length}</span>
          <span className="chip" style={{ minWidth: 160 }}><div className="progress"><i style={{ width: pct + '%' }} /></div></span>
        </div>
        <div className="menu-grid">
          {MENU.map((m) => (
            <button key={m.id} className={'mcard' + (m.big ? ' big' : '')} onClick={() => onPick(m.id)}>
              <div className="ic">{m.icon}</div>
              <div className="t">{m.es}</div>
              <div className="s">{m.hy}</div>
              <div className="s" style={{ marginTop: 4 }}>{m.sub[0]} · {m.sub[1]}</div>
            </button>
          ))}
        </div>
        <p className="small" style={{ marginTop: 18 }}>
          💡 Սեղմիր ցանկացած <span className="es">իսպաներեն բառի</span> վրա՝ հայերեն թարգմանությունը և արտասանությունը լսելու համար։ ·
          <span className="kbd">WASD</span> շարժվել · <span className="kbd">Shift</span> վազել · <span className="kbd">Space</span> ցատկել/հարվածել · <span className="kbd">E</span> գործողություն · <span className="kbd">B</span> հեծանիվ · <span className="kbd">M</span> քարտեզ · մկնիկ՝ տեսախցիկ
        </p>
      </div>
    </div>
  );
}
