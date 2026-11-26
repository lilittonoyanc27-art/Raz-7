import * as THREE from 'three';
import { Level } from '../engine';
import { bus, gameEvent } from '../bus';
import { box, cyl, label, makePerson, mat, palm, sign, sphere, tree, windowsTexture, animatePerson, rand } from '../util';
import type { CityCfg, Landmark } from '../../data/spain';
import { getState, reward, setState, toast } from '../../store';
import { sfx } from '../../speech';

export type TravelTasks = { hotel: boolean; landmarks: string[]; found: string[]; quiz: boolean };

export class TravelCityLevel extends Level {
  id: string; nameEs: string; nameHy: string;
  tasks: TravelTasks = { hotel: false, landmarks: [], found: [], quiz: false };
  items = new Map<string, THREE.Object3D>();
  sea?: THREE.Mesh;
  walkers: { m: THREE.Group; a: THREE.Vector2; b: THREE.Vector2; t: number; ph: number }[] = [];
  constructor(public cfg: CityCfg) {
    super();
    this.id = 'travel-' + cfg.id; this.nameEs = cfg.es; this.nameHy = cfg.hy;
    this.bounds = { x1: -58, x2: 58, z1: -58, z2: 58 };
    this.spawn.set(0, 0, 50); this.spawnYaw = Math.PI;
  }

  build() {
    const s = this.scene, c = this.cfg;
    const g = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), mat(c.ground)); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; s.add(g);
    const road = mat(0x3a3a3d);
    for (const v of [-45, 0, 40]) { s.add(box(120, 0.04, 6, road, 0, 0.02, v, false)); s.add(box(6, 0.05, 120, road, v === 40 ? 45 : v, 0.025, 0, false)); }
    // sea / river
    if (c.sea !== 'none') {
      this.sea = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x1e88c8, roughness: 0.15, transparent: true, opacity: 0.92 }));
      this.sea.rotation.x = -Math.PI / 2;
      const sand = new THREE.Mesh(new THREE.PlaneGeometry(c.sea === 'east' ? 14 : 160, c.sea === 'east' ? 160 : 14), mat(0xe9d39b)); sand.rotation.x = -Math.PI / 2; sand.position.y = 0.03;
      if (c.sea === 'east') { this.sea.position.set(156, 0.08, 0); sand.position.x = 50; this.bounds.x2 = 58; }
      else if (c.sea === 'north') { this.sea.position.set(0, 0.08, -156); sand.position.z = -50; }
      else { this.sea.position.set(0, 0.08, 157); sand.position.z = 52; this.spawn.set(0, 0, 40); }
      s.add(this.sea, sand);
      for (let i = -50; i <= 50; i += 14) s.add(c.sea === 'east' ? palm(48, i) : c.sea === 'north' ? palm(i, -46) : palm(i, 47));
    }
    if (c.river) {
      const r = new THREE.Mesh(new THREE.PlaneGeometry(10, 160), mat(0x2f6f9f, { rough: 0.1 })); r.rotation.x = -Math.PI / 2; r.position.set(15, 0.06, 0); s.add(r);
      this.colliders.push({ x1: 10, x2: 20, z1: -80, z2: -4, h: 0.05 }, { x1: 10, x2: 20, z1: 4, z2: 80, h: 0.05 });
      s.add(box(12, 0.4, 6, 0xc62828, 15, 0.2, 0));
    }
    // filler buildings
    const tex = c.buildings.map((col) => windowsTexture(col, '#4a5560', 4, 5));
    const spots: [number, number][] = [[-50, -52], [-20, -55], [20, -55], [50, -52], [-52, -10], [-52, 35], [52, -5], [-12, 52], [20, 52], [-50, 52]];
    spots.forEach(([x, z], i) => {
      if (c.sea === 'east' && x > 40) return; if (c.sea === 'north' && z < -40) return; if (c.sea === 'south' && z > 40) return;
      const h = 8 + (i * 7) % 12, w = 10, d = 8;
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: tex[i % tex.length] })); m.position.set(x, h / 2, z); m.castShadow = true; m.receiveShadow = true; s.add(m);
      s.add(box(w + 0.6, 0.5, d + 0.6, 0xb5462f, x, h + 0.25, z)); this.addCollider(x, z, w, d, h);
    });
    for (let i = 0; i < 14; i++) { const x = rand(-50, 50), z = rand(-50, 50); if (Math.abs(x) < 8 || Math.abs(z) < 8) continue; s.add(tree(x, z, 0.8)); }
    c.landmarks.forEach((l) => this.landmark(l));
    // hidden items
    c.hidden.forEach((h, i) => {
      const o = new THREE.Group();
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.35), mat(0xffd166, { emissive: 0x664400, metal: 0.4 }));
      o.add(gem);
      const lab = label(h.emoji, '#ffffff', 0.5); lab.position.y = 0.9; o.add(lab);
      o.position.set(h.x, 0.8, h.z); o.userData = { es: h.es, hy: h.hy }; s.add(o); this.items.set(h.es, o);
      this.addInteract({ pos: new THREE.Vector3(h.x, 0, h.z), r: 2.2, es: `Coger ${h.es}`, hy: `Վերցնել՝ ${h.hy}`, icon: h.emoji, enabled: () => !this.tasks.found.includes(h.es),
        use: () => { this.tasks.found.push(h.es); s.remove(o); sfx('coin'); this.engine.raz.pickup(); toast(`¡Has encontrado ${h.es}! Estaba ${h.whereEs}.`, `Գտար՝ ${h.hy}։ Այն ${h.whereHy} էր։`, 'coin'); this.checkMedal(); } });
    });
    // hotel
    const hx = -20, hz = 42;
    const hm = new THREE.Mesh(new THREE.BoxGeometry(14, 14, 8), new THREE.MeshStandardMaterial({ map: windowsTexture('#ffffff', '#3b4a5a', 5, 6) })); hm.position.set(hx, 7, hz); hm.castShadow = true; s.add(hm);
    this.addCollider(hx, hz, 14, 8, 14);
    const hs = sign('Hotel Naranja', 'Հյուրանոց «Նարինջ»', 8, 1.4); hs.position.set(hx, 10, hz - 4.05); hs.rotation.y = Math.PI; s.add(hs);
    const hl = label('🏨 Hotel', '#ff7a00', 1); hl.position.set(hx, 4, hz - 5); s.add(hl);
    this.addInteract({ pos: new THREE.Vector3(hx, 0, hz - 5.5), r: 2.8, es: 'Registrarse en el hotel', hy: 'Գրանցվել հյուրանոցում', icon: '🏨', enabled: () => !this.tasks.hotel,
      use: () => bus.emit('dialog', { script: 'hotel', city: c.id, onDone: () => { this.tasks.hotel = true; this.checkMedal(); } }) });
    // local guide
    const guide = makePerson(0xff6a00, 0x1d4ed8, 0xe0ac69, 0x3e2723); guide.position.set(6, 0, 38); guide.rotation.y = Math.PI; s.add(guide);
    const gl = label(`💬 ${c.local.name}`, '#ffd166', 0.8); gl.position.set(6, 2.6, 38); s.add(gl);
    this.addCollider(6, 38, 0.6, 0.6, 2);
    this.addInteract({ pos: new THREE.Vector3(6, 0, 37), r: 2.4, es: `Hablar con ${c.local.name}`, hy: `Խոսել ${c.local.name}-ի հետ`, icon: '💬',
      use: () => bus.emit('dialog', { script: 'cityquiz', city: c.id, onDone: (ok: number) => { if (ok >= 2) { this.tasks.quiz = true; this.checkMedal(); } } }) });
    // return to home
    const st = new THREE.Group(); st.add(box(6, 4, 4, 0x37474f, 0, 2, 0)); const rs = sign('Volver a casa', 'Վերադառնալ տուն', 5, 1, '#ff6a00', '#111'); rs.position.set(0, 3, 2.05); st.add(rs);
    st.position.set(0, 0, 56); s.add(st); this.addCollider(0, 56, 6, 4, 4);
    this.addInteract({ pos: new THREE.Vector3(0, 0, 53), r: 2.6, es: 'Volver a casa', hy: 'Վերադառնալ տուն', icon: '🏠', use: () => bus.emit('travelHome') });
    const wel = sign(`¡Bienvenido a ${c.es}!`, `Բարի գալուստ ${c.hy}`, 12, 1.6, '#111', '#ff7a00'); wel.position.set(0, 6, 30); wel.rotation.y = Math.PI; s.add(wel);
    const wel2 = wel.clone(); wel2.rotation.y = 0; wel2.position.z = 29.98; s.add(wel2);
    // locals walking
    for (let i = 0; i < 8; i++) {
      const m = makePerson([0x1d4ed8, 0xc62828, 0x2e7d32, 0xf9a825][i % 4]); const a = new THREE.Vector2(rand(-40, 40), [-41, 4, 36][i % 3]); const b = new THREE.Vector2(rand(-40, 40), a.y);
      m.position.set(a.x, 0, a.y); s.add(m); this.walkers.push({ m, a, b, t: Math.random(), ph: 0 });
    }
    this.mapItems = [...c.landmarks.map((l) => ({ x: l.x, z: l.z, w: 10, d: 10, color: '#ff7a00', label: '★' })), { x: hx, z: hz, w: 14, d: 8, color: '#ffffff', label: '🏨' }];
    if (c.hot === false) setState({});
  }

  private landmark(l: Landmark) {
    const s = this.scene; const g = new THREE.Group();
    const stone = 0xe8d9b8;
    switch (l.kind) {
      case 'arch': g.add(box(14, 2, 3, stone, 0, 9, 0)); for (const x of [-6, -2, 2, 6]) g.add(box(1.6, 8, 3, stone, x, 4, 0)); g.add(box(15, 1, 3.4, 0xc9b99a, 0, 10.5, 0)); this.addCollider(l.x - 6, l.z, 1.6, 3, 8); this.addCollider(l.x + 6, l.z, 1.6, 3, 8); this.addCollider(l.x - 2, l.z, 1.6, 3, 8); this.addCollider(l.x + 2, l.z, 1.6, 3, 8); break;
      case 'palace': g.add(box(24, 10, 10, 0xf5f0e6, 0, 5, 0), box(25, 1, 11, 0x8d8d8d, 0, 10.5, 0)); for (let x = -10; x <= 10; x += 4) g.add(box(0.8, 8, 0.8, 0xffffff, x, 4, 5.3)); this.addCollider(l.x, l.z, 24, 11, 10); break;
      case 'tower': { g.add(box(5, 26, 5, 0xd9a066, 0, 13, 0), box(4, 6, 4, 0xf6d9a8, 0, 29, 0)); const t = new THREE.Mesh(new THREE.ConeGeometry(2, 4, 4), mat(0x6d4c41)); t.position.y = 34; g.add(t); this.addCollider(l.x, l.z, 5, 5, 26); break; }
      case 'spires': for (let i = 0; i < 4; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(1.6, 22 + i * 2, 8), mat(0xd7c3a0)); sp.position.set(-6 + i * 4, 11 + i, 0); g.add(sp); } g.add(box(18, 10, 8, 0xc9b38e, 0, 5, 3)); this.addCollider(l.x, l.z + 3, 18, 8, 10); break;
      case 'dome': { const d = new THREE.Mesh(new THREE.SphereGeometry(8, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xffffff, { rough: 0.2 })); d.scale.set(1.6, 0.8, 1); g.add(d); const w = new THREE.Mesh(new THREE.PlaneGeometry(30, 18), mat(0x4fc3f7, { rough: 0.05 })); w.rotation.x = -Math.PI / 2; w.position.set(0, 0.05, 12); g.add(w); this.addCollider(l.x, l.z, 24, 14, 6); break; }
      case 'stadium': { const st = new THREE.Mesh(new THREE.CylinderGeometry(12, 13, 9, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0x455a64, side: THREE.DoubleSide })); st.position.y = 4.5; st.scale.z = 0.75; g.add(st); const r = new THREE.Mesh(new THREE.TorusGeometry(12.5, 0.4, 6, 30), new THREE.MeshBasicMaterial({ color: 0xff7a00 })); r.rotation.x = Math.PI / 2; r.scale.y = 0.75; r.position.y = 9; g.add(r); this.addCollider(l.x, l.z, 24, 18, 9); break; }
      case 'lighthouse': { const t = cyl(1.4, 2, 16, 0xffffff, 14); t.position.y = 8; g.add(t); for (let i = 0; i < 3; i++) { const b = cyl(1.45 - i * 0.1, 1.6 - i * 0.1, 1.5, 0xc62828, 14); b.position.y = 3 + i * 5; g.add(b); } const lt = sphere(1, 0xffff99); lt.position.y = 16.8; (lt.material as THREE.MeshStandardMaterial).emissive?.set?.(0xffee66); g.add(lt); this.addCollider(l.x, l.z, 4, 4, 16); break; }
      case 'castle': { g.add(box(20, 3, 16, 0x8d6e63, 0, 1.5, 0)); g.add(box(16, 7, 12, 0xbca58a, 0, 6.5, 0)); for (const [x, z] of [[-8, -6], [8, -6], [-8, 6], [8, 6]]) { const t = cyl(1.6, 1.6, 11, 0xbca58a, 10); t.position.set(x, 5.5, z); g.add(t); } this.addCollider(l.x, l.z, 20, 16, 10); break; }
      case 'museum': for (let i = 0; i < 5; i++) { const sp = new THREE.Mesh(new THREE.SphereGeometry(4 + i, 16, 12), mat(0xb0bec5, { metal: 0.9, rough: 0.25 })); sp.scale.set(1.4, 0.6 + (i % 2) * 0.3, 0.8); sp.position.set(-6 + i * 3, 3 + i % 3, (i % 2) * 2); sp.rotation.y = i; g.add(sp); } this.addCollider(l.x, l.z, 22, 12, 8); break;
      case 'bridge': g.add(box(18, 0.6, 5, 0xc62828, 0, 2, 0)); for (const x of [-8, 0, 8]) g.add(box(0.5, 6, 0.5, 0xc62828, x, 4, -2.3), box(0.5, 6, 0.5, 0xc62828, x, 4, 2.3)); g.rotation.y = Math.PI / 2; break;
      case 'market': { g.add(box(22, 7, 14, 0xf6d9a8, 0, 3.5, 0)); const dm = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x4fc3f7, { rough: 0.2 })); dm.position.y = 7; g.add(dm); for (let i = -3; i <= 3; i++) { const st = box(2, 1, 1.2, 0x8d6e63, i * 3, 0.5, 8); g.add(st); const f = sphere(0.4, [0xff8c00, 0xd62828, 0x2e7d32, 0xf4d03f][(i + 3) % 4]); f.position.set(i * 3, 1.3, 8); g.add(f); } this.addCollider(l.x, l.z, 22, 14, 7); break; }
      case 'plaza': { const p = new THREE.Mesh(new THREE.CircleGeometry(9, 28), mat(0xd7ccc8)); p.rotation.x = -Math.PI / 2; p.position.y = 0.04; g.add(p); const f = cyl(2.5, 2.8, 0.8, 0xbdbdbd, 18); f.position.y = 0.4; g.add(f); const w = cyl(2.2, 2.2, 0.1, 0x4fc3f7, 18); w.position.y = 0.8; g.add(w); this.addCollider(l.x, l.z, 5, 5, 0.8); break; }
    }
    g.position.set(l.x, 0, l.z); g.userData = { es: l.es, hy: l.hy }; s.add(g);
    const lab = label('★ ' + l.es, '#ffd166', 1.1); lab.position.set(l.x, l.kind === 'tower' ? 38 : 14, l.z); s.add(lab);
    // visit ring
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.8, 24), new THREE.MeshBasicMaterial({ color: 0xff7a00, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2;
    const off = l.kind === 'palace' || l.kind === 'market' || l.kind === 'castle' || l.kind === 'museum' ? 10 : l.kind === 'stadium' || l.kind === 'spires' ? 12 : 6;
    ring.position.set(l.x, 0.06, l.z + off); s.add(ring); g.userData.ring = ring;
    this.addInteract({ pos: new THREE.Vector3(l.x, 0, l.z + off), r: 2.6, es: `Visitar ${l.es}`, hy: `Այցելել՝ ${l.hy}`, icon: '📸', enabled: () => !this.tasks.landmarks.includes(l.es),
      use: () => {
        this.tasks.landmarks.push(l.es); ring.visible = false; sfx('coin');
        toast(`📸 ¡Foto! Has visitado ${l.es}.`, `Լուսանկար։ Այցելեցիր՝ ${l.hy}։`, 'coin');
        bus.emit('translate', { es: `Estoy delante de ${l.es}.`, hy: `Ես կանգնած եմ ${l.hy} առջև։` });
        this.checkMedal();
      } });
  }

  checkMedal() {
    const c = this.cfg, t = this.tasks;
    bus.emit('travelTasks', { ...t, cfg: c });
    const done = t.hotel && t.quiz && t.found.length >= c.hidden.length && t.landmarks.length >= c.landmarks.length;
    if (done && !getState().medals.includes(c.id)) {
      setState((s) => ({ medals: [...s.medals, c.id] }));
      sfx('win');
      reward(60, 80, [`🏅 ¡Medalla de ${c.es}!`, `${c.hy}ի մեդալը։`]);
      gameEvent({ t: 'medal', city: c.id });
    }
  }

  navTarget() {
    const c = this.cfg, t = this.tasks;
    if (!t.hotel) return new THREE.Vector3(-20, 0, 36);
    const l = c.landmarks.find((x) => !t.landmarks.includes(x.es)); if (l) return new THREE.Vector3(l.x, 0, l.z + 8);
    const h = c.hidden.find((x) => !t.found.includes(x.es)); if (h) return new THREE.Vector3(h.x, 0, h.z);
    if (!t.quiz) return new THREE.Vector3(6, 0, 37);
    return null;
  }

  update(dt: number) {
    const tm = this.engine.time;
    for (const o of this.items.values()) { o.rotation.y += dt * 2; o.position.y = 0.8 + Math.sin(tm * 3) * 0.2; }
    if (this.sea) this.sea.position.y = 0.08 + Math.sin(tm) * 0.06;
    for (const w of this.walkers) {
      const d = w.a.distanceTo(w.b) || 1; w.t += (1.4 * dt) / d; if (w.t > 1) { w.t = 0; [w.a, w.b] = [w.b, w.a]; }
      w.m.position.set(w.a.x + (w.b.x - w.a.x) * w.t, 0, w.a.y + (w.b.y - w.a.y) * w.t); w.m.rotation.y = Math.atan2(w.b.x - w.a.x, w.b.y - w.a.y);
      w.ph += dt * 6; animatePerson(w.m, w.ph, 0.5);
    }
  }
}
