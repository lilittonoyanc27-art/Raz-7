import { useSyncExternalStore } from 'react';

export type Settings = {
  voice: boolean; rate: number; sfx: boolean; music: boolean;
  quality: 'low' | 'medium' | 'high'; showHints: boolean; weather: 'auto' | 'sun' | 'cloud' | 'rain';
};

export type Outfit = { kit: string; boots: string; cap: boolean; bike: string; ball: string };

export type State = {
  coins: number; euros: number; xp: number;
  done: string[]; progress: Record<string, number>; active: string | null;
  inventory: string[]; outfit: Outfit;
  medals: string[]; cups: string[]; records: Record<string, number>;
  keys: number; chests: string[]; secrets: string[];
  learned: string[]; day: number; time: number; // time in hours 0..24
  goals: number; wins: number; matches: number;
  homeDecor: string[];
  settings: Settings;
  tutorialSeen: boolean;
  lastBonusDay?: number;
};

const KEY = 'raz7-save-v1';

const initial: State = {
  coins: 50, euros: 20, xp: 0, done: [], progress: {}, active: 'm01',
  inventory: ['kit-orange', 'boots-black', 'ball-classic'],
  outfit: { kit: 'kit-orange', boots: 'boots-black', cap: false, bike: 'bike-basic', ball: 'ball-classic' },
  medals: [], cups: [], records: {}, keys: 0, chests: [], secrets: [], learned: [], day: 0, time: 9,
  goals: 0, wins: 0, matches: 0, homeDecor: [],
  settings: { voice: true, rate: 0.9, sfx: true, music: true, quality: 'medium', showHints: true, weather: 'auto' },
  tutorialSeen: false,
};

function load(): State {
  try {
    const s = localStorage.getItem(KEY);
    if (s) { const p = JSON.parse(s); return { ...initial, ...p, settings: { ...initial.settings, ...p.settings }, outfit: { ...initial.outfit, ...p.outfit } }; }
  } catch { /* storage unavailable */ }
  // Auto-detect a sensible quality on first run
  const mobile = typeof navigator !== 'undefined' && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  return { ...initial, settings: { ...initial.settings, quality: mobile ? 'low' : 'medium' } };
}

let state: State = load();
const listeners = new Set<() => void>();

export function getState() { return state; }
export function setState(patch: Partial<State> | ((s: State) => Partial<State>)) {
  const p = typeof patch === 'function' ? patch(state) : patch;
  state = { ...state, ...p };
  listeners.forEach((l) => l());
  scheduleSave();
}
let saveT: number | undefined;
function scheduleSave() {
  clearTimeout(saveT);
  saveT = window.setTimeout(saveNow, 400);
}
export function saveNow() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
}
export function resetSave() { state = { ...initial }; saveNow(); listeners.forEach((l) => l()); }

export function useGame<T>(sel: (s: State) => T): T {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, () => sel(state));
}

export const LEVELS = [
  { n: 1, es: 'Principiante', hy: 'Սկսնակ', xp: 0 },
  { n: 2, es: 'Explorador', hy: 'Հետազոտող', xp: 150 },
  { n: 3, es: 'Futbolista', hy: 'Ֆուտբոլիստ', xp: 450 },
  { n: 4, es: 'Campeón', hy: 'Չեմպիոն', xp: 1000 },
  { n: 5, es: 'Estrella de España', hy: 'Իսպանիայի աստղ', xp: 1900 },
  { n: 6, es: 'Leyenda RAZ 7', hy: 'RAZ 7 լեգենդ', xp: 3200 },
];
export function levelOf(xp: number) {
  let l = LEVELS[0];
  for (const L of LEVELS) if (xp >= L.xp) l = L;
  const next = LEVELS.find((L) => L.xp > xp);
  return { ...l, next };
}

// --- toasts / rewards -------------------------------------------------------
export type Toast = { id: number; es: string; hy: string; kind?: 'coin' | 'xp' | 'info' | 'medal' | 'bad' };
let toasts: Toast[] = [];
const toastL = new Set<() => void>();
let tid = 1;
export function toast(es: string, hy: string, kind: Toast['kind'] = 'info') {
  const t = { id: tid++, es, hy, kind };
  toasts = [...toasts.slice(-3), t];
  toastL.forEach((l) => l());
  setTimeout(() => { toasts = toasts.filter((x) => x.id !== t.id); toastL.forEach((l) => l()); }, 4200);
}
export function useToasts() {
  return useSyncExternalStore((cb) => { toastL.add(cb); return () => toastL.delete(cb); }, () => toasts);
}

export function reward(coins: number, xp: number, why?: [string, string]) {
  const before = levelOf(state.xp).n;
  setState((s) => ({ coins: s.coins + coins, xp: s.xp + xp }));
  if (why) toast(why[0], why[1], 'coin');
  if (coins || xp) toast(`+${coins} RAZ Coins · +${xp} XP`, `+${coins} մետաղադրամ · +${xp} փորձ`, 'coin');
  const after = levelOf(state.xp);
  if (after.n > before) toast(`¡Nivel ${after.n}: ${after.es}!`, `Մակարդակ ${after.n}՝ ${after.hy}`, 'medal');
  saveNow();
}

export function learn(es: string) {
  if (!state.learned.includes(es)) setState((s) => ({ learned: [...s.learned, es].slice(-2000) }));
}
