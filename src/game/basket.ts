import { useSyncExternalStore } from 'react';

// Shopping basket in the supermarket (session state)
export type Line = { es: string; qty: number; weighed: boolean };
type B = { has: boolean; lines: Line[] };
let b: B = { has: false, lines: [] };
const L = new Set<() => void>();
const emit = () => L.forEach((l) => l());
export const basket = {
  get: () => b,
  take() { b = { has: true, lines: [] }; emit(); },
  drop() { b = { has: false, lines: [] }; emit(); },
  add(es: string, qty: number, weighed = false) {
    const lines = [...b.lines];
    const i = lines.findIndex((l) => l.es === es);
    if (i >= 0) lines[i] = { ...lines[i], qty: lines[i].qty + qty, weighed: weighed && lines[i].weighed };
    else lines.push({ es, qty, weighed });
    b = { ...b, lines }; emit();
  },
  remove(es: string) { b = { ...b, lines: b.lines.filter((l) => l.es !== es) }; emit(); },
  weighAll() { b = { ...b, lines: b.lines.map((l) => ({ ...l, weighed: true })) }; emit(); },
  clear() { b = { ...b, lines: [] }; emit(); },
};
export function useBasket() { return useSyncExternalStore((cb) => { L.add(cb); return () => L.delete(cb); }, () => b); }
