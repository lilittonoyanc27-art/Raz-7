import * as THREE from 'three';

/**
 * Smooth, skeleton-driven human (no boxes). Body parts are lathe-modelled with
 * muscle profiles and hang off a bone hierarchy (hips → spine → chest → neck → head,
 * shoulders → upper arm → forearm → hand, thigh → shin → foot) that is animated procedurally.
 */

export type Look = {
  skin: number; hair: number; hairStyle: 'curly' | 'short' | 'long' | 'bald';
  shirt: THREE.Material; sleeve: THREE.Material; shorts: THREE.Material | null; pants: number | null;
  socks: THREE.Material; shoes: number; detail: 'high' | 'low'; height?: number; build?: number;
  watch?: boolean; female?: boolean;
};

const geoCache = new Map<string, THREE.BufferGeometry>();
const matCache = new Map<string, THREE.Material>();
export function smat(color: number, rough = 0.65, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  const k = color + '|' + rough + JSON.stringify(extra);
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra }));
  return matCache.get(k)!;
}

/** Lathe limb: radii sampled along its length (bottom → top), y from 0 to len. */
function lathe(key: string, radii: number[], len: number, seg: number) {
  const k = key + seg + ':' + len.toFixed(3);
  if (!geoCache.has(k)) {
    const pts: THREE.Vector2[] = [];
    pts.push(new THREE.Vector2(0.0001, -radii[0] * 0.35));
    radii.forEach((r, i) => pts.push(new THREE.Vector2(r, (i / (radii.length - 1)) * len)));
    pts.push(new THREE.Vector2(0.0001, len + radii[radii.length - 1] * 0.35));
    const g = new THREE.LatheGeometry(pts, seg);
    g.computeVertexNormals();
    geoCache.set(k, g);
  }
  return geoCache.get(k)!;
}
function sph(key: string, r: number, seg: number) {
  const k = 's' + key + r + seg;
  if (!geoCache.has(k)) geoCache.set(k, new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.7))));
  return geoCache.get(k)!;
}
function cap(r: number, l: number, seg: number) {
  const k = `c${r},${l},${seg}`;
  if (!geoCache.has(k)) geoCache.set(k, new THREE.CapsuleGeometry(r, l, 4, seg));
  return geoCache.get(k)!;
}
function mesh(g: THREE.BufferGeometry, m: THREE.Material, shadow = true) {
  const x = new THREE.Mesh(g, m); x.castShadow = shadow; x.receiveShadow = true; return x;
}

export type Pose = 'idle' | 'move' | 'air' | 'kick' | 'pickup' | 'talk' | 'celebrate' | 'ride' | 'dive';

export class Human {
  root = new THREE.Group();      // placed at feet
  hips = new THREE.Group(); spine = new THREE.Group(); chest = new THREE.Group(); neck = new THREE.Group(); head = new THREE.Group();
  shoulder: THREE.Group[] = []; elbow: THREE.Group[] = []; wrist: THREE.Group[] = [];
  thigh: THREE.Group[] = []; knee: THREE.Group[] = []; ankle: THREE.Group[] = [];
  torsoMesh!: THREE.Mesh; shortsMeshes: THREE.Mesh[] = []; sleeveMeshes: THREE.Mesh[] = []; shoeMeshes: THREE.Mesh[] = []; sockMeshes: THREE.Mesh[] = [];
  phase = 0; t = 0; lean = 0; prevFacing = 0;
  kickT = 0; pickT = 0; celebT = 0; talking = false; dribble = false; riding = false; diveT = 0; diveDir = 1;
  private hipY: number;

  constructor(public look: Look) {
    const H = look.height ?? 1.8, s = H / 1.8, b = look.build ?? 1;
    const hi = look.detail === 'high';
    const seg = hi ? 20 : 10;
    const skin = smat(look.skin, 0.55);
    this.root.add(this.hips);
    this.hipY = 0.98 * s;
    this.hips.position.y = this.hipY;

    // ---- pelvis + shorts
    const pelvisMat = look.shorts ?? smat(look.pants ?? 0x333344, 0.8);
    const pelvis = mesh(lathe('pelvis' + b, [0.13 * b, 0.155 * b, 0.165 * b, 0.155 * b, 0.145 * b], 0.22 * s, seg), pelvisMat);
    pelvis.scale.set(1.12, 1, 0.82); pelvis.position.y = -0.12 * s; this.hips.add(pelvis); this.shortsMeshes.push(pelvis);

    // ---- spine / torso
    this.spine.position.y = 0.08 * s; this.hips.add(this.spine);
    this.chest.position.y = 0.2 * s; this.spine.add(this.chest);
    const torsoR = [0.135, 0.13, 0.128, 0.135, 0.15, 0.165, 0.172, 0.17, 0.155, 0.12].map((r) => r * b);
    this.torsoMesh = mesh(lathe('torso' + b + (look.female ? 'f' : ''), torsoR, 0.52 * s, hi ? 28 : 12), look.shirt);
    this.torsoMesh.scale.set(1.2, 1, 0.76); this.torsoMesh.position.y = -0.27 * s; this.chest.add(this.torsoMesh);
    // trapezius / shoulder caps so the shoulders look rounded, not blocky
    for (const sd of [-1, 1]) {
      const sc = mesh(sph('shcap', 0.075 * b, seg), look.sleeve); sc.scale.set(1.0, 0.8, 0.95); sc.position.set(0.18 * sd * b, 0.165 * s, 0); this.chest.add(sc); this.sleeveMeshes.push(sc);
    }

    // ---- neck + head
    this.neck.position.y = 0.24 * s; this.chest.add(this.neck);
    const neckM = mesh(lathe('neck', [0.052, 0.05, 0.05, 0.054], 0.11 * s, seg), skin); neckM.position.y = -0.02; this.neck.add(neckM);
    if (hi) { const collar = mesh(new THREE.TorusGeometry(0.062, 0.012, 8, 24), smat(0x111111, 0.8)); collar.rotation.x = Math.PI / 2; collar.scale.set(1.2, 1, 1); collar.position.y = 0.0; this.neck.add(collar); }
    this.head.position.y = 0.1 * s; this.neck.add(this.head);
    this.buildHead(skin, hi, s, look);

    // ---- arms
    for (const sd of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(0.19 * sd * b, 0.155 * s, 0); this.chest.add(sh);
      sh.rotation.z = sd * 0.08;
      const ua = mesh(lathe('uarm' + b, [0.036, 0.04, 0.047, 0.05, 0.048, 0.05].reverse().map((r) => r * b), 0.29 * s, seg), skin);
      ua.rotation.x = Math.PI; sh.add(ua);
      const slv = mesh(lathe('sleeve' + b, [0.062, 0.06, 0.06, 0.064].map((r) => r * b), 0.15 * s, seg), look.sleeve);
      slv.rotation.x = Math.PI; slv.position.y = 0.01; sh.add(slv); this.sleeveMeshes.push(slv);
      if (hi) { const band = mesh(new THREE.TorusGeometry(0.06 * b, 0.007, 6, 18), smat(0x111111, 0.8)); band.rotation.x = Math.PI / 2; band.position.y = -0.145 * s; sh.add(band); }
      const el = new THREE.Group(); el.position.y = -0.29 * s; sh.add(el);
      el.add(mesh(sph('elb', 0.037 * b, seg), skin));
      const fa = mesh(lathe('farm' + b, [0.027, 0.03, 0.036, 0.042, 0.04, 0.037].reverse().map((r) => r * b), 0.26 * s, seg), skin);
      fa.rotation.x = Math.PI; el.add(fa);
      const wr = new THREE.Group(); wr.position.y = -0.26 * s; el.add(wr);
      this.buildHand(wr, skin, hi, sd, s);
      if (hi && look.watch && sd === 1) { const w = mesh(new THREE.TorusGeometry(0.031, 0.009, 6, 16), smat(0x111111, 0.35)); w.rotation.x = Math.PI / 2; w.position.y = 0.025; wr.add(w); const face = mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.008, 12), smat(0x222222, 0.2, { metalness: 0.6 })); face.rotation.z = Math.PI / 2; face.position.set(0.034, 0.025, 0); wr.add(face); }
      if (hi && look.watch && sd === -1) { const br = mesh(new THREE.TorusGeometry(0.03, 0.004, 5, 16), smat(0x1a1a1a, 0.6)); br.rotation.x = Math.PI / 2; br.position.y = 0.03; wr.add(br); }
      this.shoulder.push(sh); this.elbow.push(el); this.wrist.push(wr);
    }

    // ---- legs
    for (const sd of [-1, 1]) {
      const th = new THREE.Group(); th.position.set(0.095 * sd * b, -0.06 * s, 0); this.hips.add(th);
      const thighM = mesh(lathe('thigh' + b, [0.05, 0.056, 0.064, 0.072, 0.078, 0.08].reverse().map((r) => r * b), 0.44 * s, seg), skin);
      thighM.rotation.x = Math.PI; th.add(thighM);
      if (look.shorts) {
        const sl = mesh(lathe('shortleg' + b, [0.085, 0.086, 0.088, 0.09].reverse().map((r) => r * b), 0.2 * s, seg), look.shorts);
        sl.rotation.x = Math.PI; sl.position.y = 0.02; th.add(sl); this.shortsMeshes.push(sl);
      } else {
        const pl = mesh(lathe('pantleg' + b, [0.06, 0.07, 0.078, 0.085, 0.088].reverse().map((r) => r * b), 0.46 * s, seg), smat(look.pants ?? 0x333344, 0.85));
        pl.rotation.x = Math.PI; pl.position.y = 0.02; th.add(pl);
      }
      const kn = new THREE.Group(); kn.position.y = -0.44 * s; th.add(kn);
      kn.add(mesh(sph('knee', 0.05 * b, seg), skin));
      const shinM = mesh(lathe('shin' + b, [0.034, 0.038, 0.048, 0.058, 0.056, 0.05].reverse().map((r) => r * b), 0.43 * s, seg), look.pants && !look.shorts ? smat(look.pants, 0.85) : skin);
      shinM.rotation.x = Math.PI; kn.add(shinM);
      if (look.shorts) {
        const sock = mesh(lathe('sock' + b, [0.039, 0.042, 0.052, 0.061, 0.06, 0.056].reverse().map((r) => r * b), 0.36 * s, seg), look.socks);
        sock.rotation.x = Math.PI; sock.position.y = -0.07 * s; kn.add(sock); this.sockMeshes.push(sock);
      }
      const an = new THREE.Group(); an.position.y = -0.43 * s; kn.add(an);
      this.buildShoe(an, look, hi, s);
      this.thigh.push(th); this.knee.push(kn); this.ankle.push(an);
    }
  }

  private buildHead(_skin: THREE.Material, hi: boolean, s: number, look: Look) {
    const h = this.head;
    const head = mesh(sculptedHead(hi, s), faceMaterial(look.skin, look.hair, hi, !!look.female));
    head.position.y = 0.105; h.add(head);
    const skin = smat(look.skin, 0.55);
    for (const sd of [-1, 1]) {
      const ear = mesh(sph('ear', 0.026, hi ? 12 : 6), skin); ear.scale.set(0.35, 1, 0.72); ear.position.set(0.091 * sd, 0.1, -0.008); ear.rotation.y = sd * 0.25; h.add(ear);
    }
    this.buildHair(hi, look);
  }

  private buildHair(hi: boolean, look: Look) {
    if (look.hairStyle === 'bald') return;
    const hm = smat(look.hair, 0.85);
    // scalp: upper hemisphere tilted back so the hairline sits high on the forehead
    if (!geoCache.has('scalp' + hi)) geoCache.set('scalp' + hi, new THREE.SphereGeometry(0.1, hi ? 40 : 14, hi ? 16 : 6, 0, Math.PI * 2, 0, Math.PI * 0.55));
    const capM = mesh(geoCache.get('scalp' + hi)!, hm); capM.scale.set(0.92, 1.18, 1.02); capM.position.set(0, 0.112, -0.006);
    capM.rotation.x = -0.42; this.head.add(capM);
    if (look.hairStyle === 'long') { const back = mesh(cap(0.08, 0.12, 10), hm); back.position.set(0, 0.04, -0.06); back.scale.set(1.1, 1, 0.6); this.head.add(back); }
    if (look.hairStyle === 'curly') {
      // tousled dark waves on top, falling slightly forward like the reference
      const n = hi ? 30 : 10; let seed = 7;
      const r = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
      for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2, up = 0.35 + r() * 0.65;
        const rad = 0.105 * Math.cos(up * 0.9);
        const x = Math.sin(a) * rad * 0.95, z = Math.cos(a) * rad * 1.05 - 0.005;
        if (z > 0.06 && up < 0.6) continue; // keep forehead
        const c = mesh(sph('curl', 0.024 + r() * 0.01, hi ? 8 : 5), hm, false);
        c.position.set(x * 0.95, 0.13 + Math.sin(up * 1.2) * 0.075, z * 0.95); c.scale.set(1.1, 0.55, 1.25); c.rotation.set(r(), r(), r());
        this.head.add(c);
      }
      const fringe = mesh(cap(0.022, 0.06, 8), hm); fringe.rotation.z = Math.PI / 2 - 0.3; fringe.position.set(0.02, 0.2, 0.075); this.head.add(fringe);
    }
    if (look.hairStyle === 'short') { const top = mesh(sph('top', 0.07, 10), hm); top.scale.set(1.2, 0.5, 1.3); top.position.set(0, 0.215, 0.0); this.head.add(top); }
  }

  private buildHand(wr: THREE.Group, skin: THREE.Material, hi: boolean, sd: number, s: number) {
    const palm = mesh(sph('palm', 0.034 * s, hi ? 12 : 6), skin); palm.scale.set(0.55, 1.15, 1); palm.position.y = -0.035; wr.add(palm);
    if (!hi) return;
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Group(); f.position.set(0, -0.07, -0.022 + i * 0.015); f.rotation.x = 0; f.rotation.z = sd * 0.25; wr.add(f);
      const len = [0.032, 0.036, 0.034, 0.027][i];
      const p1 = mesh(cap(0.0075, len, 5), skin); p1.position.y = -len / 2; f.add(p1);
      const p2 = mesh(cap(0.0068, len * 0.7, 5), skin); p2.position.set(0.004 * sd, -len - len * 0.3, 0); p2.rotation.z = sd * 0.35; f.add(p2);
    }
    const th = mesh(cap(0.0085, 0.03, 5), skin); th.position.set(-0.004 * sd, -0.04, 0.032); th.rotation.x = 0.6; wr.add(th);
  }

  private buildShoe(an: THREE.Group, look: Look, hi: boolean, s: number) {
    const upper = mesh(cap(0.047, 0.15 * s, hi ? 12 : 6), smat(look.shoes, 0.4)); upper.rotation.x = Math.PI / 2; upper.scale.set(0.95, 1, 0.75); upper.position.set(0, -0.028, 0.055); an.add(upper); this.shoeMeshes.push(upper);
    const sole = mesh(cap(0.05, 0.16 * s, hi ? 10 : 6), smat(hi ? 0xe9e9e9 : 0x222222, 0.7)); sole.rotation.x = Math.PI / 2; sole.scale.set(1, 1, 0.28); sole.position.set(0, -0.06, 0.055); an.add(sole);
    if (hi) { const sw = mesh(new THREE.TorusGeometry(0.03, 0.004, 4, 12, Math.PI), smat(0xdddddd, 0.4)); sw.rotation.y = Math.PI / 2; sw.position.set(0.045, -0.035, 0.07); an.add(sw); }
  }

  // ------------------------------------------------------------------ animation
  kick() { this.kickT = 0.42; }
  pickup() { this.pickT = 0.8; }
  celebrate() { this.celebT = 2.8; }
  dive(dir: number) { this.diveT = 0.9; this.diveDir = dir; }

  /** speed in m/s, turn = facing change rate (rad/s) */
  animate(dt: number, speed: number, grounded: boolean, turn = 0) {
    this.t += dt;
    const T = this.t;
    const run = Math.min(1, Math.max(0, (speed - 4) / 4));
    const moving = Math.min(1, speed / 1.5);
    this.phase += dt * (speed > 0.15 ? 3.2 + speed * 1.05 : 0);
    const p = this.phase;
    this.lean += (Math.max(-0.25, Math.min(0.25, -turn * 0.06 * Math.min(1, speed / 5))) - this.lean) * Math.min(1, dt * 6);

    const L = this.thigh, K = this.knee, A = this.ankle, S = this.shoulder, E = this.elbow;
    // reset
    for (const g of [this.hips, this.spine, this.chest, this.neck, this.head, ...L, ...K, ...A, ...S, ...E, ...this.wrist]) g.rotation.set(0, 0, 0);
    this.shoulder[0].rotation.z = -0.08; this.shoulder[1].rotation.z = 0.08;
    this.hips.position.y = this.hipY; this.hips.position.x = 0; this.hips.position.z = 0;
    this.root.rotation.z = this.lean;

    if (this.riding) {
      this.hips.position.y = this.hipY * 0.95; this.spine.rotation.x = 0.35; this.neck.rotation.x = -0.3;
      const cp = p * 0.8;
      L[0].rotation.x = -1.15 + Math.sin(cp) * 0.45; L[1].rotation.x = -1.15 - Math.sin(cp) * 0.45;
      K[0].rotation.x = 1.35 + Math.cos(cp) * 0.35; K[1].rotation.x = 1.35 - Math.cos(cp) * 0.35;
      S[0].rotation.x = S[1].rotation.x = -1.05; E[0].rotation.x = E[1].rotation.x = -0.4;
      return;
    }

    if (this.diveT > 0) {
      this.diveT -= dt; const k = Math.min(1, (0.9 - this.diveT) * 3);
      this.root.rotation.z = -this.diveDir * 1.3 * k; this.hips.position.y = this.hipY * (1 - 0.3 * k);
      S[0].rotation.z = -2.6 * k; S[1].rotation.z = 2.6 * k; L[0].rotation.z = -0.3 * k; L[1].rotation.z = 0.3 * k;
      return;
    }

    // ---- locomotion
    const amp = (0.42 + run * 0.5) * moving;
    L[0].rotation.x = Math.sin(p) * amp; L[1].rotation.x = Math.sin(p + Math.PI) * amp;
    K[0].rotation.x = Math.max(0, Math.sin(p - 1.2)) * (0.5 + run * 1.0) * moving + 0.04;
    K[1].rotation.x = Math.max(0, Math.sin(p + Math.PI - 1.2)) * (0.5 + run * 1.0) * moving + 0.04;
    A[0].rotation.x = -L[0].rotation.x * 0.25 - K[0].rotation.x * 0.3; A[1].rotation.x = -L[1].rotation.x * 0.25 - K[1].rotation.x * 0.3;
    S[0].rotation.x = -Math.sin(p) * amp * 0.85; S[1].rotation.x = -Math.sin(p + Math.PI) * amp * 0.85;
    E[0].rotation.x = -0.15 - (0.25 + run * 1.1) * moving; E[1].rotation.x = -0.15 - (0.25 + run * 1.1) * moving;
    this.hips.position.y = this.hipY - 0.015 * moving + Math.abs(Math.cos(p)) * 0.03 * moving - run * 0.03;
    this.hips.rotation.y = Math.sin(p) * 0.08 * moving; this.chest.rotation.y = -Math.sin(p) * 0.14 * moving;
    this.spine.rotation.x = 0.04 + run * 0.16; this.neck.rotation.x = -run * 0.12;
    this.hips.rotation.z = Math.cos(p) * 0.03 * moving;

    if (speed < 0.15) {
      // idle: breathing, weight shift, looking around, relaxed arms
      const br = Math.sin(T * 1.6);
      this.chest.scale.setScalar(1 + br * 0.008); this.chest.rotation.x = -0.02 + br * 0.01;
      this.hips.position.x = Math.sin(T * 0.5) * 0.015; this.hips.rotation.z = Math.sin(T * 0.5) * 0.025;
      L[0].rotation.z = -0.03; L[1].rotation.z = 0.03; K[0].rotation.x = 0.04 + Math.max(0, Math.sin(T * 0.5)) * 0.08;
      S[0].rotation.z = -0.12; S[1].rotation.z = 0.12; E[0].rotation.x = E[1].rotation.x = -0.12;
      this.head.rotation.y = Math.sin(T * 0.37) * 0.35 * Math.max(0, Math.sin(T * 0.21));
      this.head.rotation.x = Math.sin(T * 0.6) * 0.03;
    } else this.chest.scale.setScalar(1);

    if (!grounded) {
      L[0].rotation.x = -0.9; K[0].rotation.x = 1.3; L[1].rotation.x = 0.2; K[1].rotation.x = 0.5;
      S[0].rotation.x = -2.2; S[1].rotation.x = -0.6; S[0].rotation.z = -0.4; S[1].rotation.z = 0.5; E[0].rotation.x = -0.3;
      this.spine.rotation.x = 0.1;
    }

    // dribbling: short touches with the right foot while moving
    if (this.dribble && speed > 1 && grounded) { const d = Math.max(0, Math.sin(p * 0.5)); K[1].rotation.x += d * 0.3; A[1].rotation.x -= d * 0.4; this.neck.rotation.x += 0.2; }

    if (this.kickT > 0) {
      this.kickT -= dt; const k = 1 - this.kickT / 0.42;
      const back = k < 0.38; const kk = back ? k / 0.38 : (k - 0.38) / 0.62;
      L[1].rotation.x = back ? 0.75 * kk : 0.75 - 2.2 * Math.sin(kk * Math.PI * 0.6);
      K[1].rotation.x = back ? 1.5 * kk : 1.5 * (1 - kk);
      A[1].rotation.x = 0.4;
      L[0].rotation.x = -0.15; K[0].rotation.x = 0.35;
      S[0].rotation.x = -0.6; S[0].rotation.z = -0.7; S[1].rotation.x = 0.5; S[1].rotation.z = 0.5;
      this.spine.rotation.x = back ? -0.1 : 0.15; this.chest.rotation.y = back ? 0.3 : -0.35;
      this.hips.position.y = this.hipY - 0.04;
    }
    if (this.pickT > 0) {
      this.pickT -= dt; const k = Math.sin((1 - this.pickT / 0.8) * Math.PI);
      this.hips.position.y = this.hipY - 0.38 * k; L[0].rotation.x = -1.2 * k; L[1].rotation.x = -0.5 * k; K[0].rotation.x = 1.9 * k; K[1].rotation.x = 1.4 * k;
      A[0].rotation.x = -0.6 * k; this.spine.rotation.x = 0.55 * k; S[1].rotation.x = -0.9 * k; E[1].rotation.x = -0.3 * k;
    }
    if (this.talking && speed < 0.15) {
      S[1].rotation.x = -0.45 + Math.sin(T * 2.3) * 0.15; E[1].rotation.x = -1.2 + Math.sin(T * 3.1) * 0.25; this.wrist[1].rotation.y = Math.sin(T * 2) * 0.4;
      S[0].rotation.x = -0.2 + Math.sin(T * 1.7 + 1) * 0.1; E[0].rotation.x = -0.6;
      this.head.rotation.x = Math.sin(T * 2.7) * 0.06; this.head.rotation.y = Math.sin(T * 0.8) * 0.12;
    }
    if (this.celebT > 0) {
      this.celebT -= dt; const c = this.celebT;
      S[0].rotation.x = S[1].rotation.x = -2.9; S[0].rotation.z = -0.35; S[1].rotation.z = 0.35;
      E[0].rotation.x = E[1].rotation.x = -0.25 - Math.max(0, Math.sin(c * 9)) * 0.5;
      this.spine.rotation.x = -0.2; this.neck.rotation.x = -0.35;
      if (speed < 1) { this.hips.position.y = this.hipY + Math.max(0, Math.sin(c * 6)) * 0.12; K[0].rotation.x = K[1].rotation.x = 0.3; }
    }
  }

  /** Cheap gait used by NPCs (no turn lean). */
  simple(phase: number, amp: number) {
    this.phase = phase; this.t += 1 / 60;
    const sp = amp > 0 ? (amp < 0.6 ? 1.4 : amp * 8) : 0;
    const save = this.phase;
    this.animate(0, sp, true, 0);
    this.phase = save;
  }
}

// ------------------------------------------------------------------ sculpted head + painted face
const headCache = new Map<string, THREE.BufferGeometry>();
const g2 = (x: number, y: number, cx: number, cy: number, sx: number, sy: number) => Math.exp(-(((x - cx) / sx) ** 2) - (((y - cy) / sy) ** 2));
/** Sphere deformed into a human head: narrow jaw, chin, brow ridge, eye sockets, nose, cheekbones, lips. Faces +z. */
function sculptedHead(hi: boolean, s: number) {
  const key = `${hi}${s}`;
  if (headCache.has(key)) return headCache.get(key)!;
  const g = new THREE.SphereGeometry(0.105 * s, hi ? 72 : 24, hi ? 56 : 18);
  const p = g.attributes.position; const R = 0.105 * s;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) / R, y = p.getY(i) / R, z = p.getZ(i) / R;
    const ox = x, oy = y; // features use undeformed sphere coords so they line up with the painted face
    // base proportions
    x *= 0.8; y *= 1.14; z *= 0.96;
    // lower face narrows into the jaw and chin
    if (y < 0.05) { const k = Math.min(1, (0.05 - y) / 1.15); x *= 1 - 0.36 * k * k; z *= 1 - 0.12 * k * (z < 0 ? 1.6 : 0.4); }
    const front = Math.max(0, z);
    // chin
    z += 0.1 * g2(ox, oy, 0, -0.98, 0.25, 0.14) * front;
    // brow ridge + eye sockets
    z += 0.05 * g2(ox, oy, 0.3, 0.25, 0.24, 0.06) * front + 0.05 * g2(ox, oy, -0.3, 0.25, 0.24, 0.06) * front;
    z -= 0.07 * g2(ox, oy, 0.3, 0.1, 0.17, 0.1) * front + 0.07 * g2(ox, oy, -0.3, 0.1, 0.17, 0.1) * front;
    // nose: bridge + tip + wings
    z += 0.2 * g2(ox, oy, 0, -0.18, 0.085, 0.24) * front + 0.06 * g2(ox, oy, 0, -0.33, 0.14, 0.06) * front;
    // cheekbones
    z += 0.03 * g2(ox, oy, 0.45, -0.12, 0.16, 0.12) * front + 0.03 * g2(ox, oy, -0.45, -0.12, 0.16, 0.12) * front;
    // lips
    z += 0.05 * g2(ox, oy, 0, -0.55, 0.2, 0.05) * front + 0.035 * g2(ox, oy, 0, -0.66, 0.16, 0.05) * front;
    // back of skull slightly longer
    if (z < 0 && y > -0.2) z *= 1.06;
    p.setXYZ(i, x * R, y * R, z * R);
  }
  g.computeVertexNormals();
  headCache.set(key, g);
  return g;
}

const faceCache = new Map<string, THREE.Material>();
/** Painted face on the sphere UVs (front of the head is at u = 0.25). */
function faceMaterial(skinHex: number, hairHex: number, hi: boolean, female: boolean) {
  const key = `${skinHex}|${hairHex}|${hi}|${female}`;
  if (faceCache.has(key)) return faceCache.get(key)!;
  const W = hi ? 1024 : 256, H = hi ? 512 : 128; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  const col = { r: ((skinHex >> 16) & 255) / 255, g: ((skinHex >> 8) & 255) / 255, b: (skinHex & 255) / 255 }; const css = (f: number, a = 1) => `rgba(${Math.round(col.r * 255 * f)},${Math.round(col.g * 255 * f)},${Math.round(col.b * 255 * f)},${a})`;
  const hair = { r: ((hairHex >> 16) & 255) / 255, g: ((hairHex >> 8) & 255) / 255, b: (hairHex & 255) / 255 }; const hcss = (a: number) => `rgba(${Math.round(hair.r * 255)},${Math.round(hair.g * 255)},${Math.round(hair.b * 255)},${a})`;
  g.fillStyle = css(1); g.fillRect(0, 0, W, H);
  // map unit-sphere coords (x across, y up) of the face to texture
  const U = (x: number) => (0.25 + Math.asin(Math.max(-1, Math.min(1, x))) / (Math.PI * 2)) * W;
  const V = (y: number) => (Math.acos(Math.max(-1, Math.min(1, y))) / Math.PI) * H;
  const blob = (x: number, y: number, rx: number, ry: number, fill: string) => { g.save(); g.translate(U(x), V(y)); g.scale(rx * W / 6.28, ry * H / 3.14); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, fill); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore(); };
  // soft shading: warmer cheeks, eye-socket shade, under-nose, jaw
  blob(0.4, -0.15, 0.25, 0.18, 'rgba(190,90,70,0.12)'); blob(-0.4, -0.15, 0.25, 0.18, 'rgba(190,90,70,0.12)');
  blob(0.3, 0.08, 0.16, 0.1, css(0.88, 0.35)); blob(-0.3, 0.08, 0.16, 0.1, css(0.88, 0.35));
  blob(0, -0.42, 0.1, 0.05, css(0.8, 0.5));
  if (!female) { blob(0, -0.78, 0.55, 0.3, hcss(0.07)); blob(0, -0.5, 0.25, 0.05, hcss(0.05)); }
  if (!hi) {
    for (const sd of [-1, 1]) { g.fillStyle = '#1a120c'; g.beginPath(); g.ellipse(U(0.3 * sd), V(0.1), W * 0.012, H * 0.018, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = hcss(0.9); g.fillRect(U(0.3 * sd) - W * 0.02, V(0.25), W * 0.04, H * 0.012); }
    g.fillStyle = 'rgba(150,70,60,0.8)'; g.fillRect(U(-0.13), V(-0.56), U(0.13) - U(-0.13), H * 0.012);
  } else {
    for (const sd of [-1, 1]) {
      const ex = 0.3 * sd, ey = 0.1; const cx = U(ex), cy = V(ey), ew = W * 0.037, eh = H * 0.031;
      // eye white (almond)
      g.save(); g.beginPath(); g.moveTo(cx - ew, cy); g.quadraticCurveTo(cx - ew * 0.2, cy - eh * 1.25, cx + ew, cy - eh * 0.1); g.quadraticCurveTo(cx + ew * 0.1, cy + eh * 0.95, cx - ew, cy); g.closePath();
      g.fillStyle = '#f2ede6'; g.fill(); g.clip();
      // iris + pupil + highlight
      const ir = eh * 0.95; const gi = g.createRadialGradient(cx, cy - eh * 0.1, ir * 0.15, cx, cy - eh * 0.1, ir);
      gi.addColorStop(0, '#6b4a2b'); gi.addColorStop(0.7, '#3d2716'); gi.addColorStop(1, '#1a0f08'); g.fillStyle = gi; g.beginPath(); g.arc(cx, cy - eh * 0.1, ir, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#060404'; g.beginPath(); g.arc(cx, cy - eh * 0.1, ir * 0.42, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(cx + ir * 0.35, cy - eh * 0.45, ir * 0.2, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(80,40,30,0.25)'; g.fillRect(cx - ew, cy - eh * 1.3, ew * 2, eh * 0.45); // lid shadow
      g.restore();
      // lashes / lid line
      g.strokeStyle = '#140d09'; g.lineWidth = H * 0.008; g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx - ew * 1.05, cy + eh * 0.05); g.quadraticCurveTo(cx - ew * 0.2, cy - eh * 1.3, cx + ew * 1.05, cy - eh * 0.15); g.stroke();
      g.strokeStyle = 'rgba(60,35,25,0.35)'; g.lineWidth = H * 0.003; g.beginPath(); g.moveTo(cx - ew * 0.9, cy + eh * 0.2); g.quadraticCurveTo(cx, cy + eh * 1.0, cx + ew * 0.9, cy + eh * 0.1); g.stroke();
      g.strokeStyle = css(0.78, 0.6); g.lineWidth = H * 0.004; g.beginPath(); g.moveTo(cx - ew * 0.8, cy - eh * 1.6); g.quadraticCurveTo(cx, cy - eh * 2.2, cx + ew * 0.9, cy - eh * 1.4); g.stroke(); // crease
      // eyebrow (tapered)
      const by = V(0.27);
      g.fillStyle = hcss(0.92); g.beginPath();
      const inner = cx - ew * 1.05 * sd, outer = cx + ew * 1.25 * sd;
      g.moveTo(inner, by + H * 0.006); g.quadraticCurveTo(cx, by - H * 0.018, outer, by + H * 0.004); g.quadraticCurveTo(cx, by - H * 0.006, inner, by + H * 0.016); g.closePath(); g.fill();
    }
    // nose: soft side shading + nostrils
    blob(0.09, -0.22, 0.05, 0.16, css(0.84, 0.5)); blob(-0.09, -0.22, 0.05, 0.16, css(0.84, 0.5));
    g.fillStyle = 'rgba(60,30,20,0.55)'; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(U(0.06 * sd), V(-0.36), W * 0.006, H * 0.006, 0, 0, Math.PI * 2); g.fill(); }
    // lips
    const ly = V(-0.57), lw = U(0.16) - U(0);
    const lc = female ? 'rgba(185,85,85,0.95)' : `rgba(${Math.round(col.r * 255 * 0.78 + 30)},${Math.round(col.g * 255 * 0.6)},${Math.round(col.b * 255 * 0.6)},0.95)`;
    g.fillStyle = lc; g.beginPath(); g.moveTo(U(0) - lw, ly); g.quadraticCurveTo(U(0) - lw * 0.4, ly - H * 0.016, U(0), ly - H * 0.008); g.quadraticCurveTo(U(0) + lw * 0.4, ly - H * 0.016, U(0) + lw, ly);
    g.quadraticCurveTo(U(0), ly + H * 0.028, U(0) - lw, ly); g.fill();
    g.strokeStyle = 'rgba(70,30,25,0.7)'; g.lineWidth = H * 0.003; g.beginPath(); g.moveTo(U(0) - lw, ly); g.quadraticCurveTo(U(0), ly + H * 0.004, U(0) + lw, ly); g.stroke();
    // skin micro-noise
    const img = g.getImageData(0, 0, W, H); const d = img.data; for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 6; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(img, 0, 0);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.48 });
  faceCache.set(key, m);
  return m;
}
