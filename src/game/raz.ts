import * as THREE from 'three';
import { Human, smat } from './human';
import { box, mat } from './util';

export const KITS: Record<string, { body: string; trim: string; shorts: string; name: [string, string] }> = {
  'kit-orange': { body: '#f26a10', trim: '#111111', shorts: '#111111', name: ['Equipación naranja', 'Նարնջագույն համազգեստ'] },
  'kit-black': { body: '#1a1a1d', trim: '#ff7a00', shorts: '#1a1a1d', name: ['Equipación negra', 'Սև համազգեստ'] },
  'kit-white': { body: '#f4f4f4', trim: '#ff6a00', shorts: '#222222', name: ['Equipación blanca', 'Սպիտակ համազգեստ'] },
  'kit-neon': { body: '#ff8c1a', trim: '#39ff14', shorts: '#2b2b2b', name: ['Equipación neón', 'Նեոնային համազգեստ'] },
  'kit-graphite': { body: '#3a3d42', trim: '#ff7a00', shorts: '#111111', name: ['Equipación grafito', 'Գրաֆիտե համազգեստ'] },
  'kit-blue': { body: '#1d4ed8', trim: '#ffffff', shorts: '#0f172a', name: ['Equipación azul', 'Կապույտ համազգեստ'] },
};
export const BOOTS: Record<string, { color: string; name: [string, string] }> = {
  'boots-black': { color: '#151515', name: ['Botas negras', 'Սև բութսեր'] },
  'boots-orange': { color: '#ff6a00', name: ['Botas naranjas', 'Նարնջագույն բութսեր'] },
  'boots-gold': { color: '#d4a017', name: ['Botas doradas', 'Ոսկեգույն բութսեր'] },
  'boots-white': { color: '#f2f2f2', name: ['Botas blancas', 'Սպիտակ բութսեր'] },
  'boots-neon': { color: '#39ff14', name: ['Botas neón', 'Նեոնային բութսեր'] },
};

function noise(g: CanvasRenderingContext2D, w: number, h: number, a: number) {
  const img = g.getImageData(0, 0, w, h); const d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * a; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
}
/** Fabric folds: soft darker/lighter streaks */
function folds(g: CanvasRenderingContext2D, w: number, h: number, n = 26) {
  for (let i = 0; i < n; i++) {
    const x = Math.random() * w, wd = 10 + Math.random() * 40;
    const gr = g.createLinearGradient(x - wd, 0, x + wd, 0);
    const dark = Math.random() < 0.6;
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, dark ? 'rgba(0,0,0,0.13)' : 'rgba(255,255,255,0.08)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.save(); g.translate(x, h * Math.random() * 0.3); g.rotate((Math.random() - 0.5) * 0.25); g.fillRect(-wd, 0, wd * 2, h * (0.4 + Math.random() * 0.7)); g.restore();
  }
}
function tex(c: HTMLCanvasElement, color = true) { const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
let BUMP: THREE.Texture | null = null;
function bumpTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d')!;
  g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 256);
  g.globalAlpha = 0.25; for (let y = 0; y < 256; y += 2) { g.fillStyle = y % 4 ? '#9a9a9a' : '#6a6a6a'; g.fillRect(0, y, 512, 1); }
  g.globalAlpha = 1; noise(g, 512, 256, 40);
  const t = tex(c, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); return t;
}
function shade(hex: string, amt: number) { const n = parseInt(hex.slice(1), 16); const r = Math.max(0, Math.min(255, (n >> 16) + amt)), g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt)), b = Math.max(0, Math.min(255, (n & 255) + amt)); return `rgb(${r},${g},${b})`; }

/** Football jersey texture for the lathe torso (u=0 front, u=0.5 back). */
export function jerseyMaterial(kitId: string, name = 'RAZ', number = '7') {
  const k = KITS[kitId] ?? KITS['kit-orange'];
  const W = 1024, H = 512; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, k.body); gr.addColorStop(1, shade(k.body, -18)); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // sublimated geometric print
  g.globalAlpha = 0.09; g.strokeStyle = '#000'; g.lineWidth = 3;
  for (let i = -H; i < W; i += 22) { g.beginPath(); g.moveTo(i, H); g.lineTo(i + H * 0.8, H * 0.2); g.stroke(); }
  for (let i = 0; i < 80; i++) { g.fillStyle = Math.random() < 0.5 ? '#000' : '#fff'; g.fillRect(Math.random() * W, H * 0.25 + Math.random() * H * 0.5, 4 + Math.random() * 18, 4 + Math.random() * 18); }
  g.globalAlpha = 1;
  // black raglan panels on the shoulders / sides
  g.fillStyle = k.trim;
  for (const cx of [W * 0.25, W * 0.75]) { g.beginPath(); g.moveTo(cx - 90, 0); g.lineTo(cx + 90, 0); g.lineTo(cx + 24, H * 0.55); g.lineTo(cx - 24, H * 0.55); g.closePath(); g.fill(); g.fillRect(cx - 10, H * 0.5, 20, H * 0.5); }
  // V-neck (front sits on both texture edges)
  for (const x of [0, W]) { g.fillStyle = k.trim; g.beginPath(); g.moveTo(x - 70, 0); g.lineTo(x + 70, 0); g.lineTo(x, 70); g.closePath(); g.fill(); g.fillStyle = shade(k.body, -45); g.beginPath(); g.moveTo(x - 52, 0); g.lineTo(x + 52, 0); g.lineTo(x, 50); g.closePath(); g.fill(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = k.trim; g.strokeStyle = k.trim;
  // front: name on the chest, crest, number
  g.font = '900 34px Arial Black, Arial'; g.fillText(name, W - 95, 150);
  g.beginPath(); g.arc(95, 150, 26, 0, Math.PI * 2); g.lineWidth = 5; g.stroke(); g.beginPath(); g.arc(95, 150, 12, 0, Math.PI * 2); g.fill();
  g.font = '900 120px Arial Black, Arial'; g.fillText(number, 0, 270); g.fillText(number, W, 270);
  // back: big name + number
  g.font = '900 78px Arial Black, Arial'; g.fillText(name, W / 2, 125);
  g.font = '900 230px Arial Black, Arial'; g.fillText(number, W / 2, 305);
  g.fillRect(0, H - 14, W, 14); // hem
  folds(g, W, H); noise(g, W, H, 14);
  BUMP ??= bumpTex();
  return new THREE.MeshStandardMaterial({ map: tex(c), bumpMap: BUMP, bumpScale: 0.6, roughness: 0.78 });
}
/** Plain sleeve fabric with the trim band (no print, so numbers never wrap onto sleeves). */
function sleeveMaterial(kitId: string) {
  const k = KITS[kitId] ?? KITS['kit-orange'];
  const W = 256, H = 256; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  g.fillStyle = k.body; g.fillRect(0, 0, W, H);
  g.fillStyle = k.trim; g.fillRect(0, 0, W, 26); g.fillRect(W * 0.4, 0, W * 0.2, H);
  folds(g, W, H, 8); noise(g, W, H, 12);
  BUMP ??= bumpTex();
  return new THREE.MeshStandardMaterial({ map: tex(c), bumpMap: BUMP, bumpScale: 0.5, roughness: 0.78 });
}
function shortsMaterial(color: string, number?: string) {
  const W = 512, H = 256; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  g.fillStyle = color; g.fillRect(0, 0, W, H);
  g.fillStyle = '#e8e8e8'; for (const x of [W * 0.25, W * 0.75]) g.fillRect(x - 5, 0, 10, H);
  if (number) { g.font = '900 90px Arial Black'; g.textAlign = 'center'; g.fillText(number, 40, 150); g.fillText(number, W + 40, 150); }
  folds(g, W, H, 14); noise(g, W, H, 10);
  BUMP ??= bumpTex();
  return new THREE.MeshStandardMaterial({ map: tex(c), bumpMap: BUMP, bumpScale: 0.4, roughness: 0.6 });
}
function sockMaterial() {
  const W = 256, H = 256; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  g.fillStyle = '#f3f3f3'; g.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 6) { g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(x, 0, 2, H); }
  g.fillStyle = '#111'; g.fillRect(0, H - 60, W, 10);
  g.beginPath(); g.ellipse(W * 0.25, H - 120, 26, 7, -0.3, 0, Math.PI * 2); g.fill();
  noise(g, W, H, 10);
  return new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.9 });
}

type GLBState = { mixer: THREE.AnimationMixer; actions: Record<string, THREE.AnimationAction>; current: string; scene: THREE.Object3D };

export class Raz {
  root = new THREE.Group();
  body = new THREE.Group();     // rotated toward movement by the engine
  human: Human;
  arms: THREE.Object3D[];       // hand anchors (wrists) for carried items
  bike = new THREE.Group();
  cap = new THREE.Group();
  riding = false;
  private prevFacing = 0;
  private glb: GLBState | null = null;
  private oneShot = 0;

  constructor(kitId = 'kit-orange', bootsId = 'boots-black') {
    this.root.add(this.body);
    const jm = jerseyMaterial(kitId);
    this.human = new Human({
      skin: 0xc98f63, hair: 0x14100c, hairStyle: 'curly', detail: 'high', height: 1.8, build: 1.0, watch: true,
      shirt: jm, sleeve: sleeveMaterial(kitId), shorts: shortsMaterial(KITS[kitId]?.shorts ?? '#111', '7'),
      pants: null, socks: sockMaterial(), shoes: parseInt((BOOTS[bootsId]?.color ?? '#151515').slice(1), 16),
    });
    this.body.add(this.human.root);
    this.arms = this.human.wrist;
    const capTop = new THREE.Mesh(new THREE.SphereGeometry(0.118, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), smat(0xff6a00, 0.6)); capTop.scale.set(0.95, 0.75, 1.05);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.01, 18, 1, false, -Math.PI / 2, Math.PI), smat(0x111111, 0.6)); brim.position.set(0, 0, 0.06); brim.scale.set(1, 1, 1.2);
    this.cap.add(capTop, brim); this.cap.position.set(0, 0.17, -0.005); this.cap.visible = false; this.human.head.add(this.cap);
    this.buildBike('bike-basic'); this.bike.visible = false; this.body.add(this.bike);
    this.tryLoadGLB();
  }

  /** Optional artist model: a rigged public/models/raz.glb (clips named idle, walk, run, jump, kick, celebrate, pickup, talk). */
  private async tryLoadGLB() {
    try {
      const url = `${import.meta.env.BASE_URL}models/raz.glb`;
      const head = await fetch(url, { method: 'HEAD' });
      if (!head.ok || (head.headers.get('content-type') ?? '').includes('text/html')) return;
      const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
      const gltf = await new GLTFLoader().loadAsync(url);
      const sc = gltf.scene;
      const bb = new THREE.Box3().setFromObject(sc); const h = bb.max.y - bb.min.y || 1;
      sc.scale.setScalar(1.8 / h); sc.position.y = -bb.min.y * (1.8 / h);
      sc.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      const mixer = new THREE.AnimationMixer(sc);
      const actions: Record<string, THREE.AnimationAction> = {};
      const want: Record<string, RegExp> = { idle: /idle|stand/i, walk: /walk/i, run: /run|sprint/i, jump: /jump/i, kick: /kick|shoot/i, celebrate: /celebr|cheer|victory/i, pickup: /pick/i, talk: /talk/i };
      for (const [k, re] of Object.entries(want)) { const clip = gltf.animations.find((a) => re.test(a.name)); if (clip) actions[k] = mixer.clipAction(clip); }
      if (!actions.idle && gltf.animations[0]) actions.idle = mixer.clipAction(gltf.animations[0]);
      this.human.root.visible = false;
      this.body.add(sc);
      actions.idle?.play();
      this.glb = { mixer, actions, current: 'idle', scene: sc };
      let hand: THREE.Object3D | null = null; sc.traverse((o) => { if (!hand && /hand.?r|righthand/i.test(o.name)) hand = o; });
      if (hand) this.arms = [hand, hand];
    } catch { /* keep the procedural model */ }
  }

  buildBike(id: string) {
    this.bike.clear();
    const color = id === 'bike-pro' ? 0xff6a00 : id === 'bike-neon' ? 0x39ff14 : 0x3a3d42;
    const frame = smat(color, 0.35, { metalness: 0.6 });
    for (const z of [-0.52, 0.52]) {
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.035, 10, 28), smat(0x111111, 0.8)); w.rotation.y = Math.PI / 2; w.position.set(0, 0.35, z); this.bike.add(w);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.01, 6, 28), smat(0xcccccc, 0.3, { metalness: 0.8 })); rim.rotation.y = Math.PI / 2; rim.position.set(0, 0.35, z); this.bike.add(rim);
    }
    const tube = (a: THREE.Vector3, b: THREE.Vector3, r = 0.022) => { const d = b.clone().sub(a); const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), frame); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.castShadow = true; this.bike.add(m); };
    const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    tube(P(0, 0.35, -0.52), P(0, 0.4, 0)); tube(P(0, 0.4, 0), P(0, 0.75, 0.38)); tube(P(0, 0.4, 0), P(0, 0.86, -0.18)); tube(P(0, 0.86, -0.18), P(0, 0.78, 0.38));
    tube(P(0, 0.35, 0.52), P(0, 0.95, 0.42)); tube(P(-0.25, 0.97, 0.44), P(0.25, 0.97, 0.44), 0.015);
    this.bike.add(box(0.12, 0.04, 0.26, 0x111111, 0, 0.9, -0.2));
  }

  setOutfit(kitId: string, bootsId: string, cap: boolean) {
    const h = this.human; const jm = jerseyMaterial(kitId);
    (h.torsoMesh.material as THREE.MeshStandardMaterial).map?.dispose();
    h.torsoMesh.material = jm; const sl = sleeveMaterial(kitId); h.sleeveMeshes.forEach((m) => (m.material = sl));
    const sm = shortsMaterial(KITS[kitId]?.shorts ?? '#111', '7'); h.shortsMeshes.forEach((m) => (m.material = sm));
    h.shoeMeshes.forEach((m) => (m.material = mat(BOOTS[bootsId]?.color ?? '#151515', { rough: 0.4 })));
    this.cap.visible = cap;
  }

  setRiding(on: boolean) { this.riding = on; this.bike.visible = on; this.human.riding = on; this.human.root.position.z = on ? -0.15 : 0; }
  kick() { this.human.kick(); this.play('kick', true); }
  pickup() { this.human.pickup(); this.play('pickup', true); }
  celebrate() { this.human.celebrate(); this.play('celebrate', true); }
  set talking(v: boolean) { this.human.talking = v; }
  set dribble(v: boolean) { this.human.dribble = v; }

  private play(name: string, once = false) {
    const g = this.glb; if (!g) return;
    const a = g.actions[name] ?? g.actions.idle; if (!a || g.current === name) return;
    const prev = g.actions[g.current];
    a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once; a.play();
    if (prev && prev !== a) a.crossFadeFrom(prev, 0.2, false);
    g.current = name; if (once) this.oneShot = a.getClip().duration;
  }

  animate(dt: number, speed: number, grounded: boolean) {
    const f = this.body.rotation.y;
    let turn = f - this.prevFacing; while (turn > Math.PI) turn -= Math.PI * 2; while (turn < -Math.PI) turn += Math.PI * 2;
    this.prevFacing = f;
    if (this.glb) {
      this.oneShot -= dt;
      if (this.oneShot <= 0) this.play(!grounded ? 'jump' : speed > 5.5 ? 'run' : speed > 0.3 ? 'walk' : this.human.talking ? 'talk' : 'idle');
      const a = this.glb.actions[this.glb.current];
      if (a && (this.glb.current === 'walk' || this.glb.current === 'run')) a.timeScale = Math.max(0.6, speed / (this.glb.current === 'run' ? 7 : 3.5));
      this.glb.mixer.update(dt);
      return;
    }
    this.human.animate(dt, speed, grounded, dt > 0 ? turn / dt : 0);
  }
}
