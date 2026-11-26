import * as THREE from 'three';
import { Level } from '../engine';
import { bus, gameEvent } from '../bus';
import { room, productMesh, counter } from './interior';
import { box, label, makePerson, mat, sign } from '../util';
import { AISLES, PRODUCTS, euros, type Product } from '../../data/products';
import { basket } from '../basket';
import { getState, setState, toast } from '../../store';

export class SupermarketLevel extends Level {
  id = 'supermercado'; nameEs = 'El supermercado'; nameHy = 'Սուպերմարկետ';
  outdoor = false; camDist = 5.5;
  basketMesh = new THREE.Group();

  constructor() { super(); this.spawn.set(0, 0, 10); this.spawnYaw = Math.PI; }

  build() {
    const s = this.scene;
    room(this, 32, 24, 5, 0xe8e8e8, 0xf7f3ea, 0, { tiles: true });
    basket.drop();
    // wallet top-up from mum
    if (getState().euros < 10) { setState({ euros: 20 }); toast('Mamá te ha dado 20 euros para la compra.', 'Մայրիկը քեզ 20 եվրո տվեց գնումների համար։', 'coin'); }
    gameEvent({ t: 'reach', id: 'supermercado-in' });

    // baskets near entrance
    const stack = new THREE.Group();
    for (let i = 0; i < 5; i++) { const b = this.makeBasket(); b.position.y = i * 0.12; stack.add(b); }
    stack.position.set(-3.5, 0, 10); s.add(stack);
    const bs = sign('Cestas', 'Զամբյուղներ', 1.6, 0.4); bs.position.set(-3.5, 1.4, 10.3); bs.rotation.y = Math.PI; s.add(bs);
    this.addInteract({ pos: new THREE.Vector3(-3.5, 0, 10), r: 2, es: 'Coger una cesta', hy: 'Վերցնել զամբյուղ', icon: '🧺', enabled: () => !basket.get().has,
      use: () => { basket.take(); this.attachBasket(true); toast('Has cogido una cesta.', 'Վերցրիր զամբյուղ։'); } });

    // fruit & veg islands
    const fr = PRODUCTS.filter((p) => p.cat === 'frutas'), vg = PRODUCTS.filter((p) => p.cat === 'verduras');
    this.island(fr, -10, -10, AISLES[0]);
    this.island(vg, -10, 0.5, AISLES[1]);
    // shelves (one-sided, facing +z)
    this.shelf(PRODUCTS.filter((p) => p.cat === 'lácteos'), 0, -10.8, AISLES[2], true);
    this.shelf([...PRODUCTS.filter((p) => p.cat === 'bebidas'), ...PRODUCTS.filter((p) => p.cat === 'dulces')], -1, -5.5, AISLES[3], false, AISLES[6]);
    this.shelf([...PRODUCTS.filter((p) => p.cat === 'carne'), ...PRODUCTS.filter((p) => p.cat === 'pan')], -2, -0.5, AISLES[4], true, AISLES[5]);

    // the scale
    const sc = new THREE.Group();
    sc.add(box(1, 1, 0.8, 0xdddddd, 0, 0.5, 0), box(0.8, 0.05, 0.6, 0x9e9e9e, 0, 1.03, 0), box(0.5, 0.3, 0.05, 0x111111, 0, 1.3, -0.3));
    const disp = box(0.4, 0.2, 0.02, new THREE.MeshBasicMaterial({ color: 0x39ff14 }), 0, 1.3, -0.27); sc.add(disp);
    sc.position.set(-14.5, 0, 7.5); s.add(sc); this.addCollider(-14.5, 7.5, 1, 0.8, 1.1);
    const ss = sign('La báscula', 'Կշեռք', 2.2, 0.5); ss.position.set(-14.5, 2.2, 7.1); s.add(ss);
    this.addInteract({ pos: new THREE.Vector3(-13.5, 0, 7.5), r: 2.2, es: 'Pesar la fruta y la verdura', hy: 'Կշռել միրգն ու բանջարեղենը', icon: '⚖️', use: () => bus.emit('panel', { type: 'scale' }) });

    // greengrocer (frutero) with the classic dialogue
    const fru = makePerson(0x2e7d32, 0x333333, 0xc68642, 0x222222);
    fru.position.set(-14.6, 0, -4.5); fru.rotation.y = Math.PI / 2; s.add(fru);
    this.addCollider(-14.6, -4.5, 0.6, 0.6, 2);
    const fl = label('🧑‍🌾 Frutero', '#ffd166', 0.7); fl.position.set(-14.6, 2.5, -4.5); s.add(fl);
    this.addInteract({ pos: new THREE.Vector3(-13.6, 0, -4.5), r: 2.2, es: 'Hablar con el frutero', hy: 'Խոսել մրգավաճառի հետ', icon: '🧑‍🌾', use: () => bus.emit('dialog', { script: 'frutero' }) });

    // checkouts
    for (const x of [6, 11]) {
      s.add(counter(x, 8, 1.2, 4, 0x2b2d31));
      s.add(box(1.15, 0.05, 3, 0x111111, x, 1.02, 8.3));
      s.add(box(0.5, 0.4, 0.4, 0x444444, x, 1.25, 6.8));
      this.addCollider(x, 8, 1.2, 4, 1.1);
    }
    const cashier = makePerson(0xff6a00, 0x222222, 0xf1c27d, 0x6d4c41);
    cashier.position.set(7.2, 0, 7); cashier.rotation.y = -Math.PI / 2; s.add(cashier);
    const cl = label('💶 Caja', '#ff7a00', 0.8); cl.position.set(6, 2.6, 7.5); s.add(cl);
    const cs = sign('Caja', 'Դրամարկղ', 1.6, 0.5); cs.position.set(6, 2.8, 9.5); s.add(cs);
    this.addInteract({ pos: new THREE.Vector3(4.8, 0, 7.5), r: 2.2, es: 'Pagar en la caja', hy: 'Վճարել դրամարկղում', icon: '💶', use: () => bus.emit('panel', { type: 'checkout' }) });

    // exit
    this.addInteract({ pos: new THREE.Vector3(0, 0, 11.3), r: 1.8, es: 'Salir a la calle', hy: 'Դուրս գալ փողոց', icon: '🚪', use: () => {
      if (basket.get().lines.length) { toast('¡Primero tienes que pagar!', 'Նախ պետք է վճարես։', 'bad'); return; }
      basket.drop(); this.attachBasket(false); bus.emit('exit');
    } });
    // decoration: posters
    const p1 = sign('¡Fruta fresca!', 'Թարմ միրգ', 4, 1, '#ff6a00', '#111'); p1.position.set(-15.8, 3.5, -5); p1.rotation.y = Math.PI / 2; s.add(p1);
    const p2 = sign('Ofertas: 2 x 1', 'Ակցիա՝ 2-ը 1-ի գնով', 4, 1, '#111', '#39ff14'); p2.position.set(15.8, 3.5, 0); p2.rotation.y = -Math.PI / 2; s.add(p2);
  }

  makeBasket() {
    const g = new THREE.Group();
    g.add(box(0.5, 0.05, 0.35, 0xff6a00, 0, 0, 0));
    g.add(box(0.5, 0.25, 0.03, 0xff6a00, 0, 0.12, 0.17), box(0.5, 0.25, 0.03, 0xff6a00, 0, 0.12, -0.17));
    g.add(box(0.03, 0.25, 0.35, 0xff6a00, 0.25, 0.12, 0), box(0.03, 0.25, 0.35, 0xff6a00, -0.25, 0.12, 0));
    return g;
  }

  attachBasket(on: boolean) {
    const arm = this.engine.raz.arms[1];
    if (on) { this.basketMesh = this.makeBasket(); this.basketMesh.position.set(0, -0.14, 0.12); this.basketMesh.rotation.y = Math.PI / 2; arm.add(this.basketMesh); }
    else arm.remove(this.basketMesh);
  }

  dispose() { this.attachBasket(false); super.dispose(); }

  private island(items: Product[], cx: number, z0: number, aisle: typeof AISLES[number]) {
    const s = this.scene;
    s.add(box(3.4, 0.8, 10.4, 0x6d4c41, cx, 0.4, z0 + 4));
    this.addCollider(cx, z0 + 4, 3.4, 10.4, 0.9);
    items.forEach((p, i) => {
      const side = i < 5 ? -1 : 1; const row = i % 5;
      const x = cx + side * 0.85, z = z0 + row * 2;
      const crate = box(1.5, 0.3, 1.8, 0xa1887f, x, 0.95, z); s.add(crate);
      const n = p.shape === 'big' ? 2 : 6;
      for (let k = 0; k < n; k++) { const m = productMesh(p.shape, p.color, p.color2); m.position.set(x + ((k % 3) - 1) * 0.4 * (p.shape === 'big' ? 1.5 : 1), 1.15, z + (Math.floor(k / 3) - 0.5) * 0.5); m.rotation.y = k; s.add(m); }
      const tag = sign(`${p.es.replace(/^(el|la|los|las) /, '')} ${euros(p.price)}${p.perKg ? '/kg' : ''}`, p.hy, 1.5, 0.3, '#ffffff', '#111');
      tag.position.set(x + side * 0.78, 0.85, z); tag.rotation.y = side * Math.PI / 2; tag.userData = { es: p.es, hy: p.hy }; s.add(tag);
      this.addInteract({ pos: new THREE.Vector3(x + side * 1.7, 0, z), r: 1.15, es: `Ver: ${p.es}`, hy: `Նայել՝ ${p.hy}`, icon: p.emoji, use: () => this.openProduct(p) });
    });
    const sg = sign(aisle.es, aisle.hy, 4, 0.8, '#' + aisle.color.toString(16).padStart(6, '0'), '#fff');
    sg.position.set(cx, 3.6, z0 + 4); s.add(sg); const sg2 = sg.clone(); sg2.rotation.y = Math.PI / 2; s.add(sg2);
  }

  private shelf(items: Product[], x0: number, z: number, aisle: typeof AISLES[number], fridge: boolean, aisle2?: typeof AISLES[number]) {
    const s = this.scene;
    const len = items.length * 2 + 0.6;
    const cx = x0 + (items.length - 1);
    s.add(box(len, 2.2, 0.9, fridge ? 0xdfe7ee : 0x8d8d8d, cx, 1.1, z));
    if (fridge) s.add(box(len, 2.0, 0.05, mat(0xbfe3ff, { transparent: true, opacity: 0.25, rough: 0.05 }), cx, 1.15, z + 0.47));
    for (const y of [0.55, 1.15, 1.75]) s.add(box(len, 0.05, 0.95, 0xcccccc, cx, y, z + 0.02));
    this.addCollider(cx, z, len, 0.9, 2.3);
    items.forEach((p, i) => {
      const x = x0 + i * 2;
      for (const y of [0.58, 1.18, 1.78]) for (let k = 0; k < 3; k++) {
        const m = productMesh(p.shape, p.color, p.color2); m.position.set(x - 0.5 + k * 0.5, y, z + 0.2); s.add(m);
      }
      const tag = sign(`${p.es.replace(/^(el|la|los|las) /, '')} ${euros(p.price)}`, p.hy, 1.6, 0.3, '#ffffff', '#111');
      tag.position.set(x, 0.38, z + 0.47); tag.userData = { es: p.es, hy: p.hy }; s.add(tag);
      this.addInteract({ pos: new THREE.Vector3(x, 0, z + 1.4), r: 1.1, es: `Ver: ${p.es}`, hy: `Նայել՝ ${p.hy}`, icon: p.emoji, use: () => this.openProduct(p) });
    });
    const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
    const half = aisle2 ? Math.ceil(items.length / 2) : items.length;
    const sg = sign(aisle.es, aisle.hy, 3.6, 0.7, hex(aisle.color), '#fff'); sg.position.set(x0 + (half - 1), 3.2, z); s.add(sg);
    if (aisle2) { const sg2 = sign(aisle2.es, aisle2.hy, 3.6, 0.7, hex(aisle2.color), '#fff'); sg2.position.set(x0 + half * 2 + (items.length - half - 1), 3.2, z); s.add(sg2); }
  }

  openProduct(p: Product) {
    if (!basket.get().has) { toast('Primero coge una cesta en la entrada.', 'Նախ վերցրո՛ւ զամբյուղ մուտքի մոտ։', 'bad'); return; }
    bus.emit('panel', { type: 'product', product: p });
  }
}
