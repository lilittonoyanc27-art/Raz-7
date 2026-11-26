import { bus, type GameEvent } from './game/bus';
import { MISSIONS, missionById } from './data/missions';
import { getState, reward, saveNow, setState, toast } from './store';
import { sfx } from './speech';

// Timed mission state (not persisted on purpose)
export const timer = { id: '' as string, left: 0 };

export function activate(id: string) {
  setState({ active: id });
  const m = missionById(id);
  if (m?.timed) { timer.id = id; timer.left = m.timed; } else { timer.id = ''; }
  if (m) toast(m.es, m.hy, 'info');
}

export function tickTimer(dt: number) {
  if (!timer.id) return;
  if (getState().active !== timer.id) { timer.id = ''; return; }
  timer.left -= dt;
  if (timer.left <= 0) {
    const m = missionById(timer.id)!;
    toast('¡Se acabó el tiempo! Inténtalo otra vez.', 'Ժամանակը սպառվեց։ Փորձի՛ր նորից։', 'bad');
    sfx('bad');
    timer.left = m.timed!;
  }
}

function handle(e: GameEvent) {
  const st = getState();
  for (const m of MISSIONS) {
    if (st.done.includes(m.id)) continue;
    if (m.timed && timer.id !== m.id) continue; // timed missions only count while running
    const inc = m.match(e);
    if (!inc) continue;
    const need = m.need ?? 1;
    const p = Math.min(need, (getState().progress[m.id] ?? 0) + inc);
    setState((s) => ({ progress: { ...s.progress, [m.id]: p } }));
    if (p >= need) complete(m.id);
    else toast(`${m.es}: ${p}/${need}`, `${m.hy}՝ ${p}/${need}`, 'info');
  }
}

function complete(id: string) {
  const m = missionById(id)!;
  const st = getState();
  if (st.done.includes(id)) return;
  if (timer.id === id) timer.id = '';
  setState({ done: [...st.done, id] });
  sfx('win');
  toast(`✔ ¡Misión cumplida! ${m.es}`, `Առաքելությունը կատարված է՝ ${m.hy}`, 'medal');
  reward(m.coins, m.xp);
  bus.emit('missionDone', m);
  // auto-pick the next unfinished mission
  if (getState().active === id) {
    const next = MISSIONS.find((x) => !getState().done.includes(x.id) && !x.timed);
    setState({ active: next?.id ?? null });
  }
  saveNow(); // autosave after every mission
}

bus.on('game', handle);
