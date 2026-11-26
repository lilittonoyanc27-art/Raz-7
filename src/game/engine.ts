import * as THREE from 'three';
import { bus } from './bus';
import { Raz } from './raz';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { angleLerp, clamp, disposeTree } from './util';
import { getState, setState } from '../store';
import { sfx } from '../speech';

export interface Collider { x1: number; x2: number; z1: number; z2: number; h: number }
export interface Interactable {
  pos: THREE.Vector3; r: number; es: string; hy: string; icon?: string;
  use: () => void; enabled?: () => boolean;
}
export type MapItem = { x: number; z: number; w: number; d: number; color: string; label?: string };

export abstract class Level {
  scene = new THREE.Scene();
  colliders: Collider[] = [];
  interactables: Interactable[] = [];
  spawn = new THREE.Vector3(0, 0, 0);
  spawnYaw = 0;
  bounds = { x1: -50, x2: 50, z1: -50, z2: 50 };
  mapItems: MapItem[] = [];
  outdoor = true;
  camDist = 7;
  speedMul = 1;
  abstract id: string;
  abstract nameEs: string;
  abstract nameHy: string;
  engine!: Engine;
  abstract build(): void;
  update(_dt: number) {}
  /** return true if consumed */
  action(_a: string, _down: boolean): boolean { return false; }
  navTarget(): THREE.Vector3 | null { return null; }
  addCollider(x: number, z: number, w: number, d: number, h = 10) {
    this.colliders.push({ x1: x - w / 2, x2: x + w / 2, z1: z - d / 2, z2: z + d / 2, h });
  }
  addInteract(i: Interactable) { this.interactables.push(i); return i; }
  dispose() { disposeTree(this.scene); }
}

export class Engine {
  renderer: THREE.WebGLRenderer;
  camera = new THREE.PerspectiveCamera(60, 1, 0.1, 900);
  level: Level | null = null;
  raz: Raz;
  pos = new THREE.Vector3();
  velY = 0;
  grounded = true;
  facing = 0;
  speed = 0;
  vel = new THREE.Vector3();
  camYaw = Math.PI; camPitch = 0.35; camDistCur = 7;
  keys = new Set<string>();
  joy = { x: 0, y: 0 };
  sprintBtn = false;
  paused = false;
  frozen = false; // level controls player (cutscenes)
  sun = new THREE.DirectionalLight(0xffffff, 2.2);
  hemi = new THREE.HemisphereLight(0xbfd8ff, 0x4a3b2a, 0.9);
  nearest: Interactable | null = null;
  envTex: THREE.Texture | null = null;
  private raf = 0;
  private last = performance.now();
  private dragging = false; private dragMoved = 0; private lastPt = { x: 0, y: 0 }; private dragId = -1;
  private ray = new THREE.Raycaster();
  private disposers: (() => void)[] = [];
  private fps = 60;
  time = 0;

  constructor(public canvas: HTMLCanvasElement) {
    const q = getState().settings.quality;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: q !== 'low', powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.applyQuality();
    const st = getState();
    this.raz = new Raz(st.outfit.kit, st.outfit.boots);
    this.raz.setOutfit(st.outfit.kit, st.outfit.boots, st.outfit.cap);
    this.sun.position.set(30, 60, 20);
    this.sun.shadow.camera.left = -40; this.sun.shadow.camera.right = 40;
    this.sun.shadow.camera.top = 40; this.sun.shadow.camera.bottom = -40;
    this.sun.shadow.camera.far = 200; this.sun.shadow.bias = -0.0005;
    this.bindInput();
    this.resize();
    this.loop();
  }

  applyQuality() {
    const q = getState().settings.quality;
    const pr = q === 'low' ? Math.min(1, devicePixelRatio) : q === 'medium' ? Math.min(1.5, devicePixelRatio) : Math.min(2, devicePixelRatio);
    this.renderer.setPixelRatio(pr);
    this.renderer.shadowMap.enabled = q !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.sun.castShadow = q !== 'low';
    const s = q === 'high' ? 2048 : 1024;
    if (this.sun.shadow.mapSize.x !== s) { this.sun.shadow.mapSize.set(s, s); this.sun.shadow.map?.dispose(); (this.sun.shadow as any).map = null; }
  }

  setLevel(level: Level, spawn?: THREE.Vector3, yaw?: number) {
    if (this.level) { this.level.scene.remove(this.raz.root, this.sun, this.sun.target, this.hemi); this.level.dispose(); }
    this.level = level;
    level.engine = this;
    level.build();
    level.scene.add(this.raz.root, this.sun, this.sun.target, this.hemi);
    if (!this.envTex) { const pm = new THREE.PMREMGenerator(this.renderer); this.envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); }
    level.scene.environment = this.envTex; (level.scene as any).environmentIntensity = level.outdoor ? 0.35 : 0.5;
    this.pos.copy(spawn ?? level.spawn);
    this.facing = yaw ?? level.spawnYaw;
    this.camYaw = this.facing + Math.PI;
    this.velY = 0; this.vel.set(0, 0, 0);
    this.camDistCur = level.camDist;
    if (!level.outdoor) { this.sun.intensity = 1.6; this.hemi.intensity = 1.2; this.hemi.color.set(0xffffff); }
    this.raz.root.position.copy(this.pos);
    this.frozen = false;
    bus.emit('level', level);
  }

  resize = () => {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  isTouch() { return matchMedia('(pointer: coarse)').matches; }

  private bindInput() {
    const kd = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if (this.paused) { if (k === 'escape' || k === 'p') bus.emit('pauseToggle'); return; }
      if (!this.keys.has(k)) {
        if (k === ' ') this.doAction('jump', true);
        if (k === 'e') this.doAction('use', true);
        if (k === 'f' || k === 'q') this.doAction('pass', true);
        if (k === 'k' || k === 'enter') this.doAction('shoot', true);
        if (k === 'r') this.doAction('special', true);
        if (k === 'b') this.doAction('bike', true);
        if (k === 'escape' || k === 'p') bus.emit('pauseToggle');
        if (k === 'm') bus.emit('toggleMap');
      }
      this.keys.add(k);
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    };
    const ku = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      this.keys.delete(k);
      if (k === ' ') this.doAction('jump', false);
      if (k === 'k' || k === 'enter') this.doAction('shoot', false);
    };
    const blur = () => this.keys.clear();
    addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', blur);
    addEventListener('resize', this.resize);

    const c = this.canvas;
    const pd = (e: PointerEvent) => {
      if (this.dragId !== -1) return;
      // on touch, the left 40% is reserved for the joystick (handled by UI)
      if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.4) return;
      this.dragging = true; this.dragMoved = 0; this.dragId = e.pointerId;
      this.lastPt = { x: e.clientX, y: e.clientY };
    };
    const pm = (e: PointerEvent) => {
      if (!this.dragging || e.pointerId !== this.dragId) return;
      const dx = e.clientX - this.lastPt.x, dy = e.clientY - this.lastPt.y;
      this.dragMoved += Math.abs(dx) + Math.abs(dy);
      this.lastPt = { x: e.clientX, y: e.clientY };
      this.camYaw -= dx * 0.006;
      this.camPitch = clamp(this.camPitch + dy * 0.004, -0.15, 1.2);
    };
    const pu = (e: PointerEvent) => {
      if (e.pointerId !== this.dragId) return;
      this.dragging = false; this.dragId = -1;
      if (this.dragMoved < 6) this.clickPick(e.clientX, e.clientY);
    };
    const wheel = (e: WheelEvent) => { if (this.level) this.level.camDist = clamp(this.level.camDist + e.deltaY * 0.01, 3, 16); };
    c.addEventListener('pointerdown', pd); addEventListener('pointermove', pm); addEventListener('pointerup', pu);
    c.addEventListener('wheel', wheel, { passive: true });
    const offJoy = bus.on('joy', (v) => { this.joy = v; });
    const offAct = bus.on('action', ({ a, down }) => this.doAction(a, down));
    const offSprint = bus.on('sprint', (v) => { this.sprintBtn = v; });
    this.disposers.push(() => {
      removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', blur);
      removeEventListener('resize', this.resize);
      c.removeEventListener('pointerdown', pd); removeEventListener('pointermove', pm); removeEventListener('pointerup', pu);
      c.removeEventListener('wheel', wheel); offJoy(); offAct(); offSprint();
    });
  }

  private clickPick(x: number, y: number) {
    if (!this.level) return;
    const r = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), this.camera);
    const hits = this.ray.intersectObjects(this.level.scene.children, true);
    for (const h of hits.slice(0, 4)) {
      let o: THREE.Object3D | null = h.object;
      while (o) { if (o.userData?.es) { bus.emit('translate', { es: o.userData.es, hy: o.userData.hy, x, y }); return; } o = o.parent; }
    }
  }

  doAction(a: string, down: boolean) {
    if (this.paused || !this.level) return;
    if (this.level.action(a, down)) return;
    if (!down) return;
    if (a === 'jump' && this.grounded && !this.raz.riding) { this.velY = 7.2; this.grounded = false; sfx('jump'); }
    if (a === 'use' && this.nearest) { sfx('click'); this.nearest.use(); }
    if (a === 'bike' && this.level.outdoor) this.toggleBike();
  }

  toggleBike() {
    const owned = getState().inventory.some((i) => i.startsWith('bike-'));
    if (!owned && !this.raz.riding) { bus.emit('toast', ['No tienes bicicleta. Alquila una en el parque.', 'Հեծանիվ չունես։ Վարձիր այգում։']); return; }
    this.raz.buildBike(getState().outfit.bike);
    this.raz.setRiding(!this.raz.riding);
    bus.emit('riding', this.raz.riding);
  }

  moveInput() {
    let x = 0, y = 0;
    const k = this.keys;
    if (k.has('w') || k.has('arrowup') || k.has('ц')) y += 1;
    if (k.has('s') || k.has('arrowdown') || k.has('ы')) y -= 1;
    if (k.has('a') || k.has('arrowleft') || k.has('ф')) x -= 1;
    if (k.has('d') || k.has('arrowright') || k.has('в')) x += 1;
    x += this.joy.x; y += this.joy.y;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y, len: Math.min(1, len) };
  }

  /** Standard third-person movement with AABB collision. */
  updatePlayer(dt: number) {
    const L = this.level!;
    const inp = this.moveInput();
    const sprint = this.keys.has('shift') || this.sprintBtn || Math.hypot(this.joy.x, this.joy.y) > 0.92;
    const base = this.raz.riding ? 13 : sprint ? 8.5 : 4.8;
    const target = base * inp.len * L.speedMul;
    // camera-relative direction
    const fx = -Math.sin(this.camYaw), fz = -Math.cos(this.camYaw);
    const rx = -fz, rz = fx;
    let dx = fx * inp.y + rx * inp.x, dz = fz * inp.y + rz * inp.x;
    const dl = Math.hypot(dx, dz);
    if (dl > 0.01) { dx /= dl; dz /= dl; this.facing = angleLerp(this.facing, Math.atan2(dx, dz), Math.min(1, dt * 12)); }
    const acc = this.grounded ? 14 : 4;
    this.vel.x += (dx * target - this.vel.x) * Math.min(1, dt * acc);
    this.vel.z += (dz * target - this.vel.z) * Math.min(1, dt * acc);
    this.speed = Math.hypot(this.vel.x, this.vel.z);
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
    // gravity
    this.velY -= 20 * dt;
    this.pos.y += this.velY * dt;
    let ground = 0;
    // collisions
    const R = 0.4;
    for (const c of L.colliders) {
      if (this.pos.x + R < c.x1 || this.pos.x - R > c.x2 || this.pos.z + R < c.z1 || this.pos.z - R > c.z2) continue;
      if (this.pos.y >= c.h - 0.25) { ground = Math.max(ground, c.h); continue; } // standing on top
      const cx = clamp(this.pos.x, c.x1, c.x2), cz = clamp(this.pos.z, c.z1, c.z2);
      let ox = this.pos.x - cx, oz = this.pos.z - cz;
      const d = Math.hypot(ox, oz);
      if (d > 0.0001) {
        if (d < R) { this.pos.x = cx + (ox / d) * R; this.pos.z = cz + (oz / d) * R; }
      } else {
        // centre inside the box: push out along the smallest axis
        const pen = [this.pos.x - c.x1 + R, c.x2 - this.pos.x + R, this.pos.z - c.z1 + R, c.z2 - this.pos.z + R];
        const m = Math.min(...pen); const i = pen.indexOf(m);
        if (i === 0) this.pos.x = c.x1 - R; else if (i === 1) this.pos.x = c.x2 + R; else if (i === 2) this.pos.z = c.z1 - R; else this.pos.z = c.z2 + R;
      }
    }
    if (this.pos.y <= ground) { this.pos.y = ground; this.velY = 0; this.grounded = true; } else if (this.pos.y > ground + 0.05) this.grounded = false;
    this.pos.x = clamp(this.pos.x, L.bounds.x1, L.bounds.x2);
    this.pos.z = clamp(this.pos.z, L.bounds.z1, L.bounds.z2);
  }

  updateCamera(dt: number) {
    const L = this.level!;
    this.camDistCur += (L.camDist - this.camDistCur) * Math.min(1, dt * 4);
    const d = this.camDistCur;
    const tx = this.pos.x, ty = this.pos.y + 1.6, tz = this.pos.z;
    const cx = tx + Math.sin(this.camYaw) * Math.cos(this.camPitch) * d;
    const cz = tz + Math.cos(this.camYaw) * Math.cos(this.camPitch) * d;
    const cy = Math.max(0.4, ty + Math.sin(this.camPitch) * d);
    // camera collision: pull the camera towards Raz until it is not inside a wall/building
    const want = new THREE.Vector3(cx, cy, cz);
    const inside = (p: THREE.Vector3) => {
      if (!L.outdoor && (p.x < L.bounds.x1 - 0.2 || p.x > L.bounds.x2 + 0.2 || p.z < L.bounds.z1 - 0.2 || p.z > L.bounds.z2 + 0.2)) return true;
      for (const c of L.colliders) if (c.h > 1.2 && p.y < c.h + 0.3 && p.x > c.x1 - 0.3 && p.x < c.x2 + 0.3 && p.z > c.z1 - 0.3 && p.z < c.z2 + 0.3) return true;
      return false;
    };
    if (inside(want)) {
      const t0 = new THREE.Vector3(tx, ty, tz);
      for (let k = 0.9; k >= 0.15; k -= 0.075) { want.lerpVectors(t0, new THREE.Vector3(cx, cy, cz), k); if (!inside(want)) break; }
      this.camera.position.lerp(want, Math.min(1, dt * 20));
    } else this.camera.position.lerp(want, Math.min(1, dt * 10));
    this.camera.lookAt(tx, ty, tz);
  }

  updateSky() {
    const L = this.level!;
    if (!L.outdoor) return;
    const st = getState();
    const h = st.time;
    const sunAng = ((h - 6) / 12) * Math.PI; // 6h sunrise, 18h sunset
    const day = clamp(Math.sin(sunAng) * 1.4, 0, 1);
    const w = this.weather();
    const dim = w === 'rain' ? 0.45 : w === 'cloud' ? 0.7 : 1;
    this.sun.intensity = (0.15 + day * 2.3) * dim;
    this.hemi.intensity = (0.25 + day * 0.8) * (0.6 + dim * 0.4);
    const sx = Math.cos(sunAng) * 60, sy = Math.max(15, Math.sin(sunAng) * 70);
    this.sun.position.set(this.pos.x + sx, sy, this.pos.z + 25);
    this.sun.target.position.set(this.pos.x, 0, this.pos.z);
    const dayCol = new THREE.Color(w === 'rain' ? 0x7d8794 : w === 'cloud' ? 0xa9b8c8 : 0x7ec3ff);
    const duskCol = new THREE.Color(0xff8c4a);
    const nightCol = new THREE.Color(0x0b1026);
    const dusk = Math.max(0, 1 - Math.abs(Math.sin(sunAng)) * 3) * (h > 5 && h < 20 ? 1 : 0);
    const sky = nightCol.clone().lerp(dayCol, day).lerp(duskCol, dusk * 0.5);
    this.sun.color.set(dusk > 0.3 ? 0xffb37a : 0xffffff);
    L.scene.background = sky;
    if (!L.scene.fog) L.scene.fog = new THREE.Fog(sky, 60, 260);
    const fog = L.scene.fog as THREE.Fog;
    fog.color.copy(sky); fog.far = w === 'rain' ? 120 : 260; fog.near = w === 'rain' ? 20 : 60;
    bus.emit('daylight', day);
  }

  weather(): 'sun' | 'cloud' | 'rain' {
    const s = getState();
    if (s.settings.weather !== 'auto') return s.settings.weather;
    const cycle = ['sun', 'sun', 'cloud', 'rain', 'sun', 'cloud', 'sun'] as const;
    return cycle[(s.day + Math.floor(s.time / 8)) % cycle.length];
  }

  private nearestCheck() {
    const L = this.level!;
    let best: Interactable | null = null, bd = Infinity;
    for (const i of L.interactables) {
      if (i.enabled && !i.enabled()) continue;
      const d = Math.hypot(i.pos.x - this.pos.x, i.pos.z - this.pos.z);
      if (d < i.r && d < bd) { bd = d; best = i; }
    }
    if (best !== this.nearest) { this.nearest = best; bus.emit('prompt', best); }
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.fps = this.fps * 0.95 + (1 / Math.max(dt, 0.001)) * 0.05;
    this.frame(dt);
  };

  /** One simulation + render step (also used by dev tests). */
  frame(dt: number) {
    if (!this.level) return;
    if (!this.paused) {
      this.time += dt;
      if (!this.frozen) this.updatePlayer(dt);
      this.raz.root.position.copy(this.pos);
      this.raz.body.rotation.y = this.facing;
      this.raz.animate(dt, this.speed, this.grounded);
      this.level.update(dt);
      this.nearestCheck();
      // game clock: 1 in-game hour = 40 real seconds (outdoors only)
      if (this.level.outdoor) {
        const st = getState();
        let t = st.time + dt / 40, day = st.day;
        if (t >= 24) { t -= 24; day++; }
        st.time = t; st.day = day; // mutate silently; persisted on next setState
        if (Math.floor(t * 4) !== Math.floor((t - dt / 40) * 4)) setState({ time: t, day });
      }
    }
    else this.raz.animate(dt, 0, true);
    this.updateSky();
    this.updateCamera(dt);
    this.renderer.render(this.level.scene, this.camera);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.disposers.forEach((d) => d());
    if (this.level) this.level.dispose();
    this.renderer.dispose();
  }
}
