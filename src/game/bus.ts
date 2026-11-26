// Tiny event bus between the 3D engine and the React UI.
type Fn = (d: any) => void;
const map = new Map<string, Set<Fn>>();
export const bus = {
  on(ev: string, fn: Fn) { if (!map.has(ev)) map.set(ev, new Set()); map.get(ev)!.add(fn); return () => { map.get(ev)!.delete(fn); }; },
  emit(ev: string, d?: any) { map.get(ev)?.forEach((f) => f(d)); },
};

// Gameplay events used by the mission system
export type GameEvent =
  | { t: 'reach'; id: string }
  | { t: 'pickup'; id: string }
  | { t: 'talk'; id: string }
  | { t: 'buy'; items: Record<string, number>; total: number }
  | { t: 'goal'; mode: string }
  | { t: 'match'; result: 'win' | 'draw' | 'loss'; mode: string }
  | { t: 'cafe'; items: string[] }
  | { t: 'home'; action: string }
  | { t: 'travel'; city: string }
  | { t: 'medal'; city: string }
  | { t: 'minigame'; id: string; score: number; won: boolean }
  | { t: 'quiz'; topic: string; correct: number }
  | { t: 'bike' } | { t: 'bus'; to: string } | { t: 'chest' } | { t: 'drill'; id: string }
  | { t: 'shop'; item: string };

export function gameEvent(e: GameEvent) { bus.emit('game', e); }
