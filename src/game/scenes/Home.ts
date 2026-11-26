import * as THREE from 'three';
import { Level } from '../engine';
import { bus } from '../bus';
import { room } from './interior';
import { box, cyl, label, makePerson, mat, sign, sphere } from '../util';
import { getState } from '../../store';

export class HomeLevel extends Level {
  id = 'casa'; nameEs = 'Mi casa'; nameHy = 'Իմ տունը';
  outdoor = false; camDist = 4.5;
  tv?: THREE.Mesh;
  constructor() { super(); this.spawn.set(0, 0, 5.5); this.spawnYaw = Math.PI; }

  build() {
    const s = this.scene; const st = getState();
    room(this, 22, 14, 3.6, 0xb08d6e, 0xf2ece3, 0);
    // partition walls: bedroom (x < -4), kitchen (x > 4)
    for (const x of [-4, 4]) {
      s.add(box(0.2, 3.6, 9, 0xe8dfd2, x, 1.8, -2.5, false));
      this.colliders.push({ x1: x - 0.1, x2: x + 0.1, z1: -7, z2: 2, h: 99 });
    }
    const room1 = sign('El dormitorio', 'Ննջասենյակ', 2.6, 0.5); room1.position.set(-4.12, 2.9, 2.2); room1.rotation.y = -Math.PI / 2; s.add(room1);
    const room2 = sign('La cocina', 'Խոհանոց', 2.6, 0.5); room2.position.set(4.12, 2.9, 2.2); room2.rotation.y = Math.PI / 2; s.add(room2);
    const room3 = sign('El salón', 'Հյուրասենյակ', 2.6, 0.5); room3.position.set(0, 3.1, -6.84); s.add(room3);
    // ---- bedroom
    const bed = new THREE.Group();
    bed.add(box(2, 0.5, 3, 0x5d4037, 0, 0.25, 0), box(1.9, 0.25, 2.9, 0xffffff, 0, 0.6, 0), box(1.95, 0.1, 1.8, 0xff6a00, 0, 0.75, 0.5), box(1.4, 0.2, 0.5, 0xeeeeee, 0, 0.8, -1.1), box(2, 1, 0.1, 0x5d4037, 0, 0.75, -1.5));
    bed.position.set(-9, 0, -4.5); s.add(bed); bed.userData = { es: 'la cama', hy: 'մահճակալ' };
    this.addCollider(-9, -4.5, 2, 3, 0.8);
    this.addInteract({ pos: new THREE.Vector3(-7.4, 0, -4.5), r: 1.6, es: 'Dormir en la cama', hy: 'Քնել մահճակալին', icon: '🛏️', use: () => bus.emit('panel', { type: 'home', what: 'dormir' }) });
    const wardrobe = new THREE.Group(); wardrobe.add(box(2.2, 2.6, 0.8, 0xd7ccc8, 0, 1.3, 0), box(0.05, 2.4, 0.02, 0x555555, 0, 1.3, 0.41), sphere(0.05, 0xffd700)); (wardrobe.children[2] as THREE.Mesh).position.set(0.2, 1.3, 0.45);
    wardrobe.position.set(-6, 0, -6.4); s.add(wardrobe); wardrobe.userData = { es: 'el armario', hy: 'զգեստապահարան' };
    this.addCollider(-6, -6.4, 2.2, 0.8, 2.6);
    this.addInteract({ pos: new THREE.Vector3(-6, 0, -5.3), r: 1.4, es: 'Abrir el armario', hy: 'Բացել զգեստապահարանը', icon: '👕', use: () => bus.emit('panel', { type: 'home', what: 'ropa' }) });
    const bag = new THREE.Group(); bag.add(box(0.9, 0.45, 0.4, 0x111111, 0, 0.23, 0), box(0.92, 0.08, 0.42, 0xff6a00, 0, 0.3, 0));
    bag.position.set(-7.4, 0, -2.2); s.add(bag); bag.userData = { es: 'la bolsa de deporte', hy: 'մարզապայուսակ' };
    this.addInteract({ pos: new THREE.Vector3(-7.4, 0, -1.4), r: 1.3, es: 'Preparar la bolsa de deporte', hy: 'Հավաքել մարզապայուսակը', icon: '👜', use: () => bus.emit('panel', { type: 'home', what: 'bolsa' }) });
    // desk & computer
    s.add(box(1.8, 0.08, 0.8, 0x6d4c41, -10.3, 0.78, 1, true), box(0.08, 0.78, 0.7, 0x6d4c41, -11.1, 0.39, 1), box(0.08, 0.78, 0.7, 0x6d4c41, -9.5, 0.39, 1));
    s.add(box(0.06, 0.5, 0.8, 0x111111, -10.6, 1.12, 1));
    const screen = box(0.02, 0.42, 0.72, new THREE.MeshBasicMaterial({ color: 0xff7a00 }), -10.56, 1.12, 1); s.add(screen);
    this.addCollider(-10.3, 1, 1.8, 0.8, 0.8);
    this.addInteract({ pos: new THREE.Vector3(-9.2, 0, 1), r: 1.4, es: 'Usar el ordenador', hy: 'Օգտվել համակարգչից', icon: '💻', use: () => bus.emit('panel', { type: 'home', what: 'ordenador' }) });
    // trophy shelf
    s.add(box(0.3, 0.06, 3, 0x5d4037, -10.85, 2, -3.5), box(0.3, 0.06, 3, 0x5d4037, -10.85, 2.6, -3.5));
    const cups = st.cups.length, medals = st.medals.length;
    for (let i = 0; i < Math.min(5, cups); i++) { const c = new THREE.Group(); const cup = cyl(0.15, 0.06, 0.25, 0xffd700, 10); cup.position.y = 0.2; c.add(cup, box(0.12, 0.08, 0.12, 0x333333, 0, 0.04, 0)); cup.material = mat(0xffd700, { metal: 0.9, rough: 0.2 }); c.position.set(-10.85, 2.03, -4.6 + i * 0.5); s.add(c); c.userData = { es: 'la copa', hy: 'գավաթ' }; }
    for (let i = 0; i < Math.min(7, medals); i++) { const m = cyl(0.1, 0.1, 0.03, 0xffd700, 12); m.rotation.z = Math.PI / 2; m.position.set(-10.9, 2.78, -4.8 + i * 0.4); m.material = mat(0xc0c0c0, { metal: 0.9, rough: 0.2 }); s.add(m); m.userData = { es: 'la medalla', hy: 'մեդալ' }; }
    const ts = sign('Mis trofeos', 'Իմ գավաթները', 2.4, 0.4); ts.position.set(-10.84, 3.05, -3.5); ts.rotation.y = Math.PI / 2; s.add(ts);
    // poster & ball
    const poster = sign('RAZ 7', 'Ռազ 7', 1.6, 2.2, '#ff6a00', '#111'); poster.position.set(-7, 2, -6.84); s.add(poster);
    const ball = sphere(0.2, 0xffffff, 12); ball.position.set(-5, 0.2, 0); s.add(ball); ball.userData = { es: 'el balón', hy: 'գնդակ' };
    // ---- kitchen
    const fridge = box(1, 2.2, 0.8, 0xeceff1, 10.2, 1.1, -6.2); s.add(fridge); fridge.userData = { es: 'la nevera', hy: 'սառնարան' };
    this.addCollider(10.2, -6.2, 1, 0.8, 2.2);
    s.add(box(4, 0.95, 0.8, 0x8d6e63, 7.5, 0.47, -6.4), box(4.1, 0.06, 0.85, 0x37474f, 7.5, 0.97, -6.4));
    for (const x of [6.5, 7.3]) { const b = cyl(0.22, 0.22, 0.02, 0x111111, 14); b.position.set(x, 1.01, -6.3); s.add(b); }
    const pan = cyl(0.25, 0.22, 0.08, 0x333333, 14); pan.position.set(6.5, 1.06, -6.3); s.add(pan); pan.userData = { es: 'la sartén', hy: 'տապակ' };
    this.addCollider(7.5, -6.4, 4, 0.8, 1);
    this.addInteract({ pos: new THREE.Vector3(7.8, 0, -5.2), r: 1.6, es: 'Preparar el desayuno', hy: 'Պատրաստել նախաճաշ', icon: '🍳', use: () => bus.emit('panel', { type: 'home', what: 'desayuno' }) });
    const kt = new THREE.Group(); const top = cyl(0.8, 0.8, 0.06, 0xffffff, 16); top.position.y = 0.78; kt.add(top); const lg = cyl(0.06, 0.06, 0.78, 0x333333); lg.position.y = 0.39; kt.add(lg);
    kt.position.set(8, 0, -1); s.add(kt); this.addCollider(8, -1, 1.4, 1.4, 0.8);
    const fruit = sphere(0.1, 0xd62828); fruit.position.set(8, 0.9, -1); s.add(fruit);
    // calendar
    const cal = sign('📅 Calendario', 'Օրացույց', 1.2, 1.2, '#ffffff', '#c62828'); cal.position.set(10.84, 1.9, -2); cal.rotation.y = -Math.PI / 2; s.add(cal);
    this.addInteract({ pos: new THREE.Vector3(10, 0, -2), r: 1.4, es: 'Mirar el calendario', hy: 'Նայել օրացույցը', icon: '📅', use: () => bus.emit('panel', { type: 'home', what: 'calendario' }) });
    // ---- living room
    const sofaColor = st.homeDecor.includes('sofa-naranja') ? 0xff6a00 : 0x455a64;
    const sofa = new THREE.Group(); sofa.add(box(3, 0.5, 1, sofaColor, 0, 0.25, 0), box(3, 0.9, 0.25, sofaColor, 0, 0.7, -0.4), box(0.25, 0.7, 1, sofaColor, -1.4, 0.45, 0), box(0.25, 0.7, 1, sofaColor, 1.4, 0.45, 0));
    sofa.position.set(0, 0, -1); s.add(sofa); sofa.userData = { es: 'el sofá', hy: 'բազմոց' };
    this.addCollider(0, -1, 3, 1, 0.6);
    s.add(box(3.2, 0.5, 0.5, 0x222222, 0, 0.25, -6.5));
    this.tv = box(2.8, 1.5, 0.08, new THREE.MeshBasicMaterial({ color: 0x0d47a1 }), 0, 1.4, -6.5); s.add(this.tv); this.tv.userData = { es: 'la televisión', hy: 'հեռուստացույց' };
    this.addCollider(0, -6.5, 3.2, 0.5, 0.5);
    this.addInteract({ pos: new THREE.Vector3(0, 0, 0.3), r: 1.6, es: 'Ver la televisión', hy: 'Հեռուստացույց դիտել', icon: '📺', use: () => bus.emit('panel', { type: 'home', what: 'tele' }) });
    const rug = new THREE.Mesh(new THREE.CircleGeometry(2, 24), mat(0x37474f)); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.01, -3); s.add(rug);
    // decor bought in the shop
    if (st.homeDecor.includes('lampara')) { const l = cyl(0.05, 0.05, 1.8, 0x111111); l.position.set(2.2, 0.9, -1); s.add(l); const sh = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.4, 12, 1, true), mat(0xff7a00, { emissive: 0x663300 })); sh.position.set(2.2, 1.9, -1); s.add(sh); }
    if (st.homeDecor.includes('planta')) { const p = cyl(0.3, 0.22, 0.5, 0xff6a00); p.position.set(-3.2, 0.25, -6); s.add(p); const l = sphere(0.6, 0x2e7d32, 8); l.position.set(-3.2, 1.1, -6); s.add(l); }
    if (st.homeDecor.includes('poster-estadio')) { const ps = sign('Estadio RAZ 7', 'RAZ 7 մարզադաշտ', 2.2, 1.4, '#1b5e20', '#fff'); ps.position.set(2.5, 2.2, -6.84); s.add(ps); }
    if (st.homeDecor.includes('porteria')) { const g = new THREE.Group(); g.add(box(0.06, 1, 0.06, 0xffffff, -0.8, 0.5, 0), box(0.06, 1, 0.06, 0xffffff, 0.8, 0.5, 0), box(1.66, 0.06, 0.06, 0xffffff, 0, 1, 0)); g.position.set(-8, 0, 5); s.add(g); }
    // mum
    const mum = makePerson(0x8e24aa, 0x37474f, 0xe0ac69, 0x3e2723, { female: true });
    mum.position.set(6, 0, 2); mum.rotation.y = -0.6; s.add(mum);
    const ml = label('👩 Mamá', '#ffd166', 0.7); ml.position.set(6, 2.4, 2); s.add(ml);
    this.addCollider(6, 2, 0.6, 0.6, 2);
    this.addInteract({ pos: new THREE.Vector3(5.5, 0, 3), r: 1.6, es: 'Hablar con mamá', hy: 'Խոսել մայրիկի հետ', icon: '👩', use: () => bus.emit('dialog', { script: 'mama' }) });
    this.addInteract({ pos: new THREE.Vector3(0, 0, 6.3), r: 1.5, es: 'Salir a la calle', hy: 'Դուրս գալ փողոց', icon: '🚪', use: () => bus.emit('exit') });
  }

  update() {
    if (this.tv) (this.tv.material as THREE.MeshBasicMaterial).color.setHSL(0.6 + Math.sin(this.engine.time) * 0.05, 0.7, 0.3 + Math.sin(this.engine.time * 3) * 0.05);
  }
}
