import * as THREE from 'three';
import { Level } from '../engine';
import { bus } from '../bus';
import { room } from './interior';
import { box, cyl, label, makePerson, mat, sign, sphere } from '../util';

export type MenuItem = { es: string; hy: string; emoji: string; price: number; kind: 'comida' | 'bebida' | 'postre' };
export const CAFE_MENU: MenuItem[] = [
  { es: 'el bocadillo', hy: 'սենդվիչ', emoji: '🥪', price: 3, kind: 'comida' },
  { es: 'la tortilla', hy: 'ձվածեղ (տորտիլյա)', emoji: '🍳', price: 3.5, kind: 'comida' },
  { es: 'el cruasán', hy: 'կրուասան', emoji: '🥐', price: 1.5, kind: 'comida' },
  { es: 'la ensalada', hy: 'աղցան', emoji: '🥗', price: 4, kind: 'comida' },
  { es: 'el zumo de naranja', hy: 'նարնջի հյութ', emoji: '🧃', price: 2, kind: 'bebida' },
  { es: 'el chocolate caliente', hy: 'տաք շոկոլադ', emoji: '☕', price: 2, kind: 'bebida' },
  { es: 'el batido', hy: 'կաթնային կոկտեյլ', emoji: '🥤', price: 2.5, kind: 'bebida' },
  { es: 'el agua', hy: 'ջուր', emoji: '💧', price: 1, kind: 'bebida' },
  { es: 'el helado', hy: 'պաղպաղակ', emoji: '🍦', price: 2.5, kind: 'postre' },
  { es: 'la tarta', hy: 'տորթ', emoji: '🎂', price: 3, kind: 'postre' },
];
export const REST_MENU: MenuItem[] = [
  { es: 'la paella', hy: 'պաելյա', emoji: '🥘', price: 9, kind: 'comida' },
  { es: 'el pescado', hy: 'ձուկ', emoji: '🐟', price: 10, kind: 'comida' },
  { es: 'el pollo', hy: 'հավի միս', emoji: '🍗', price: 8, kind: 'comida' },
  { es: 'la hamburguesa', hy: 'համբուրգեր', emoji: '🍔', price: 7, kind: 'comida' },
  { es: 'la pizza', hy: 'պիցցա', emoji: '🍕', price: 7, kind: 'comida' },
  { es: 'la ensalada', hy: 'աղցան', emoji: '🥗', price: 5, kind: 'comida' },
  { es: 'las patatas fritas', hy: 'տապակած կարտոֆիլ', emoji: '🍟', price: 3, kind: 'comida' },
  { es: 'el agua', hy: 'ջուր', emoji: '💧', price: 1.5, kind: 'bebida' },
  { es: 'el zumo de naranja', hy: 'նարնջի հյութ', emoji: '🧃', price: 2.5, kind: 'bebida' },
  { es: 'el helado', hy: 'պաղպաղակ', emoji: '🍦', price: 3, kind: 'postre' },
];

export class CafeLevel extends Level {
  id: string; nameEs: string; nameHy: string;
  outdoor = false; camDist = 5;
  constructor(public variant: 'cafe' | 'restaurante') {
    super();
    this.id = variant;
    this.nameEs = variant === 'cafe' ? 'Café Naranja' : 'Restaurante El Sol';
    this.nameHy = variant === 'cafe' ? '«Նարինջ» սրճարան' : '«Արև» ռեստորան';
    this.spawn.set(0, 0, 6); this.spawnYaw = Math.PI;
  }
  build() {
    const s = this.scene; const cafe = this.variant === 'cafe';
    room(this, 18, 14, 4.2, cafe ? 0x8d6e63 : 0x5d4037, cafe ? 0xfff3e0 : 0xf5e6d3, 0);
    // counter / bar
    s.add(box(8, 1.1, 1, cafe ? 0xff6a00 : 0x8d1c1c, -2, 0.55, -5.5), box(8.2, 0.08, 1.2, 0x222222, -2, 1.12, -5.5));
    this.addCollider(-2, -5.5, 8, 1, 1.2);
    if (cafe) { const cm = new THREE.Group(); cm.add(box(0.8, 0.7, 0.5, 0x444444, 0, 0.35, 0), box(0.2, 0.1, 0.2, 0x999999, 0, 0.2, 0.3)); cm.position.set(-4, 1.16, -5.6); s.add(cm); cm.userData = { es: 'la cafetera', hy: 'սրճեփ' }; }
    // menu board
    const items = cafe ? CAFE_MENU : REST_MENU;
    const board = sign(cafe ? 'La carta' : 'El menú del día', cafe ? 'Ճաշացանկ' : 'Օրվա ճաշացանկ', 4, 0.9, '#111', '#ff7a00'); board.position.set(-2, 3.3, -6.84); s.add(board);
    const list = sign(items.slice(0, 5).map((i) => i.es.replace(/^(el|la|los|las) /, '')).join(' · '), items.slice(0, 5).map((i) => i.hy).join(' · '), 7, 0.6, '#1b1b1b', '#fff'); list.position.set(-2, 2.55, -6.84); s.add(list);
    // waiter
    const w = makePerson(0xffffff, 0x111111, 0xf1c27d, 0x3e2723);
    w.position.set(-2, 0, -4.5); s.add(w);
    const wl = label('🧑‍🍳 Camarero', '#ffd166', 0.8); wl.position.set(-2, 2.5, -4.5); s.add(wl);
    // tables
    const tables: [number, number][] = [[-5, 0], [0, 0], [5, 0], [-5, 4], [5, 4], [5, -3.5]];
    tables.forEach(([x, z], i) => {
      const t = new THREE.Group();
      const top = cyl(0.8, 0.8, 0.06, cafe ? 0xffffff : 0x6d4c41, 18); top.position.y = 0.78; t.add(top);
      const leg = cyl(0.06, 0.06, 0.78, 0x333333, 6); leg.position.y = 0.39; t.add(leg);
      if (!cafe) { const cl = cyl(0.82, 0.82, 0.02, 0xc62828, 18); cl.position.y = 0.8; t.add(cl); const candle = cyl(0.04, 0.04, 0.2, 0xfff8e1, 6); candle.position.y = 0.92; t.add(candle); }
      const vase = sphere(0.08, 0xff6a00, 8); vase.position.y = 0.88; t.add(vase);
      for (const a of [0, Math.PI]) {
        const ch = new THREE.Group(); ch.add(box(0.45, 0.06, 0.45, 0x5d4037, 0, 0.45, 0), box(0.45, 0.5, 0.06, 0x5d4037, 0, 0.72, -0.2));
        for (const [cx, cz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) ch.add(box(0.04, 0.45, 0.04, 0x3e2723, cx, 0.22, cz));
        ch.position.set(Math.sin(a) * 1.1, 0, Math.cos(a) * 1.1); ch.rotation.y = a + Math.PI; t.add(ch);
      }
      t.position.set(x, 0, z); s.add(t); t.userData = { es: 'la mesa', hy: 'սեղան' };
      this.addCollider(x, z, 1.4, 1.4, 0.8);
      const num = label(`Mesa ${i + 1}`, '#ffffff', 0.5); num.position.set(x, 1.3, z); s.add(num);
      this.addInteract({ pos: new THREE.Vector3(x, 0, z + 1.6), r: 1.4, es: `Sentarse a la mesa ${i + 1}`, hy: `Նստել ${i + 1}-ին սեղանի մոտ`, icon: '🪑',
        use: () => {
          this.engine.pos.set(x, 0, z + 1.1); this.engine.facing = Math.PI; this.engine.camYaw = 0.3; this.engine.camPitch = 0.45;
          bus.emit('panel', { type: 'cafe', venue: this.variant, table: i + 1 });
        } });
    });
    // decor
    for (const [x, z] of [[-8, -6], [8, -6], [8, 6], [-8, 6]]) { const p = cyl(0.3, 0.25, 0.6, 0x795548); p.position.set(x, 0.3, z); s.add(p); const l = sphere(0.6, 0x2e7d32, 8); l.position.set(x, 1.1, z); s.add(l); }
    const art = sign(cafe ? '¡Buen provecho!' : 'Cocina española', cafe ? 'Բարի ախորժակ' : 'Իսպանական խոհանոց', 4, 1, cafe ? '#ff6a00' : '#8d1c1c', '#fff');
    art.position.set(8.84, 2.6, 0); art.rotation.y = -Math.PI / 2; s.add(art);
    this.addInteract({ pos: new THREE.Vector3(0, 0, 6.3), r: 1.6, es: 'Salir a la calle', hy: 'Դուրս գալ փողոց', icon: '🚪', use: () => bus.emit('exit') });
    this.addInteract({ pos: new THREE.Vector3(-2, 0, -4.2), r: 1.6, es: 'Hablar con el camarero', hy: 'Խոսել մատուցողի հետ', icon: '🧑‍🍳', use: () => bus.emit('dialog', { script: cafe ? 'camarero' : 'camarero-rest' }) });
  }
}
