import * as THREE from 'three';
import { Human, smat } from './human';

const matCache = new Map<string, THREE.Material>();
export function mat(color: number | string, opts: { emissive?: number; rough?: number; metal?: number; transparent?: boolean; opacity?: number } = {}) {
  const key = String(color) + JSON.stringify(opts);
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color, roughness: opts.rough ?? 0.8, metalness: opts.metal ?? 0,
      emissive: opts.emissive ?? 0, transparent: opts.transparent, opacity: opts.opacity ?? 1,
    });
    matCache.set(key, m);
  }
  return m;
}

const geoCache = new Map<string, THREE.BufferGeometry>();
export function boxGeo(w: number, h: number, d: number) {
  const k = `b${w},${h},${d}`;
  if (!geoCache.has(k)) geoCache.set(k, new THREE.BoxGeometry(w, h, d));
  return geoCache.get(k)!;
}
export function box(w: number, h: number, d: number, color: number | string | THREE.Material, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(boxGeo(w, h, d), color instanceof THREE.Material ? color : mat(color));
  m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = true;
  return m;
}
export function cyl(rt: number, rb: number, h: number, color: number | string, seg = 12) {
  const k = `c${rt},${rb},${h},${seg}`;
  if (!geoCache.has(k)) geoCache.set(k, new THREE.CylinderGeometry(rt, rb, h, seg));
  const m = new THREE.Mesh(geoCache.get(k)!, mat(color));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
export function sphere(r: number, color: number | string, seg = 12) {
  const k = `s${r},${seg}`;
  if (!geoCache.has(k)) geoCache.set(k, new THREE.SphereGeometry(r, seg, Math.max(6, seg * 0.75)));
  const m = new THREE.Mesh(geoCache.get(k)!, mat(color));
  m.castShadow = true;
  return m;
}

/** Canvas texture with text — for signs and the jersey. */
export function textTexture(lines: string[], opts: { w?: number; h?: number; bg?: string; fg?: string; font?: string; size?: number; border?: string } = {}) {
  const w = opts.w ?? 512, h = opts.h ?? 128;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  if (opts.bg) { g.fillStyle = opts.bg; g.fillRect(0, 0, w, h); }
  if (opts.border) { g.strokeStyle = opts.border; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); }
  g.fillStyle = opts.fg ?? '#fff';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const size = opts.size ?? Math.floor(h / (lines.length + 0.6));
  g.font = `900 ${size}px ${opts.font ?? 'Arial Black, Arial, sans-serif'}`;
  lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.05, w - 16));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** A Spanish sign. userData.es/hy make it clickable for translation. */
export function sign(es: string, hy: string, w = 8, h = 1.6, bg = '#111', fg = '#ff7a00') {
  const tex = textTexture([es], { w: 512, h: Math.round(512 * h / w), bg, fg, border: fg });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  m.userData = { es, hy };
  return m;
}

/** Floating label sprite (always faces camera) */
export function label(text: string, color = '#ff7a00', scale = 1) {
  const tex = textTexture([text], { w: 512, h: 128, bg: 'rgba(10,10,12,0.75)', fg: color, size: 64 });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.scale.set(4 * scale, 1 * scale, 1);
  s.renderOrder = 10;
  return s;
}

function noiseFill(g: CanvasRenderingContext2D, w: number, h: number, amt: number) {
  const img = g.getImageData(0, 0, w, h); const d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
}

/** Realistic-ish facade: stucco with grime, floor ledges, framed windows reflecting the sky, shop-front ground floor. */
export function windowsTexture(base: string, _win: string, cols = 6, rows = 8) {
  const W = 512, H = 512; const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  // weathering streaks
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; g.fillRect(Math.random() * W, 0, 2 + Math.random() * 10, H); }
  const cw = W / cols, rh = H / rows;
  for (let j = 0; j < rows; j++) {
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, j * rh + rh - 5, W, 5);  // ledge shadow
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, j * rh + rh - 8, W, 3);
    const ground = j === rows - 1;
    for (let i = 0; i < cols; i++) {
      const x = i * cw + cw * (ground ? 0.06 : 0.2), y = j * rh + rh * (ground ? 0.12 : 0.18), w = cw * (ground ? 0.88 : 0.6), h = rh * (ground ? 0.82 : 0.58);
      g.fillStyle = '#2b2d31'; g.fillRect(x - 3, y - 3, w + 6, h + 6); // frame
      const lit = !ground && Math.random() < 0.18;
      const gr = g.createLinearGradient(x, y, x + w, y + h);
      if (lit) { gr.addColorStop(0, '#ffe2a8'); gr.addColorStop(1, '#d9a65a'); }
      else { gr.addColorStop(0, ground ? '#3d4a57' : '#9fc3df'); gr.addColorStop(0.55, ground ? '#1e262e' : '#4f6c86'); gr.addColorStop(1, ground ? '#2c3a46' : '#7fa2bf'); }
      g.fillStyle = gr; g.fillRect(x, y, w, h);
      if (!ground) { g.fillStyle = '#2b2d31'; g.fillRect(x + w / 2 - 1.5, y, 3, h); if (Math.random() < 0.4) { g.fillStyle = 'rgba(235,225,205,0.75)'; g.fillRect(x, y, w * 0.3, h); } }
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(x, y + h * 0.6); g.lineTo(x + w * 0.5, y); g.lineTo(x + w * 0.65, y); g.lineTo(x, y + h * 0.85); g.fill(); // glare
      if (!ground) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x - 4, y + h + 3, w + 8, 3); } // sill
    }
  }
  noiseFill(g, W, H, 16);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function grassTexture(c1 = '#3f8f3a', c2 = '#378233', stripes = 10) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d')!;
  for (let i = 0; i < stripes; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(0, (i * 512) / stripes, 512, 512 / stripes + 1); }
  for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '20,60,20' : '120,170,90'},0.25)`; g.fillRect(Math.random() * 512, Math.random() * 512, 1, 3); }
  noiseFill(g, 512, 512, 10);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** Tiled ground textures: grass, asphalt, pavement */
export function groundTexture(kind: 'grass' | 'asphalt' | 'pavement', repeat: number) {
  const N = 512; const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!;
  if (kind === 'grass') {
    g.fillStyle = '#4b8a3c'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 40; i++) { const r = 30 + Math.random() * 90; const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, Math.random() < 0.5 ? 'rgba(90,140,60,0.35)' : 'rgba(40,90,35,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(Math.random() * N, Math.random() * N); g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '25,70,25' : '140,185,95'},0.35)`; g.fillRect(Math.random() * N, Math.random() * N, 1, 2 + Math.random() * 3); }
  } else if (kind === 'asphalt') {
    g.fillStyle = '#2f3033'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 14000; i++) { const v = 30 + Math.random() * 60; g.fillStyle = `rgba(${v},${v},${v + 4},0.5)`; g.fillRect(Math.random() * N, Math.random() * N, 1.5, 1.5); }
    for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(15,15,15,0.5)'; g.lineWidth = 1.5; g.beginPath(); let x = Math.random() * N, y = Math.random() * N; g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (Math.random() - 0.5) * 60; y += (Math.random() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
  } else {
    g.fillStyle = '#a8a39a'; g.fillRect(0, 0, N, N);
    const T = N / 8; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = 150 + Math.random() * 30; g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.fillRect(x * T + 2, y * T + 2, T - 4, T - 4); }
  }
  noiseFill(g, N, N, 12);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  return t;
}

/** Smooth car: extruded side profile with bevels, glass cabin, alloy wheels, lights. */
export function makeCar(color: number, bus = false) {
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color, metalness: 0.55, roughness: 0.28 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x1b2530, metalness: 0.3, roughness: 0.08 });
  const L = bus ? 9 : 4.3, Wd = bus ? 2.4 : 1.78;
  const prof = new THREE.Shape();
  if (bus) { prof.moveTo(-L / 2, 0.35); prof.lineTo(L / 2, 0.35); prof.lineTo(L / 2, 2.9); prof.quadraticCurveTo(L / 2, 3.1, L / 2 - 0.3, 3.1); prof.lineTo(-L / 2 + 0.3, 3.1); prof.quadraticCurveTo(-L / 2, 3.1, -L / 2, 2.9); prof.lineTo(-L / 2, 0.35); }
  else { prof.moveTo(-L / 2, 0.35); prof.lineTo(L / 2, 0.35); prof.lineTo(L / 2, 0.78); prof.quadraticCurveTo(L / 2 - 0.1, 0.95, L / 2 - 0.8, 1.0); prof.lineTo(0.75, 1.05); prof.quadraticCurveTo(0.2, 1.48, -0.4, 1.48); prof.lineTo(-1.15, 1.45); prof.quadraticCurveTo(-1.75, 1.3, -L / 2 + 0.12, 1.02); prof.lineTo(-L / 2, 0.8); prof.lineTo(-L / 2, 0.35); }
  const geo = new THREE.ExtrudeGeometry(prof, { depth: Wd - 0.16, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 3, curveSegments: 10 });
  geo.translate(0, 0, -(Wd - 0.16) / 2); geo.rotateY(-Math.PI / 2);
  const body = new THREE.Mesh(geo, paint); body.castShadow = true; body.receiveShadow = true; g.add(body);
  if (bus) {
    for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(L - 1.2, 1.0), glass); w.position.set(sd * (Wd / 2 + 0.02), 2.2, -0.3); w.rotation.y = sd * Math.PI / 2; g.add(w); }
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(Wd - 0.3, 1.4), glass); ws.position.set(0, 2.1, L / 2 + 0.09); g.add(ws);
  } else {
    const cab = new THREE.Shape(); cab.moveTo(0.68, 1.06); cab.quadraticCurveTo(0.18, 1.42, -0.4, 1.42); cab.lineTo(-1.1, 1.4); cab.quadraticCurveTo(-1.6, 1.27, -1.82, 1.04); cab.lineTo(0.68, 1.06);
    const cg = new THREE.ExtrudeGeometry(cab, { depth: Wd - 0.08, bevelEnabled: false }); cg.translate(0, 0, -(Wd - 0.08) / 2); cg.rotateY(-Math.PI / 2);
    const cm = new THREE.Mesh(cg, glass); cm.position.y = 0.012; g.add(cm);
  }
  const light = (x: number, y: number, z: number, col: number, em: number) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 6), new THREE.MeshStandardMaterial({ color: col, emissive: em, emissiveIntensity: 1.2 })); m.scale.set(1.4, 0.7, 0.4); m.position.set(x, y, z); g.add(m); };
  for (const sd of [-1, 1]) { light(sd * (Wd / 2 - 0.3), bus ? 0.8 : 0.78, L / 2 + 0.06, 0xffffee, 0xfff2c0); light(sd * (Wd / 2 - 0.3), bus ? 0.8 : 0.85, -L / 2 - 0.06, 0xff3322, 0x880000); }
  const tire = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 }), rim = new THREE.MeshStandardMaterial({ color: 0xc8c8c8, metalness: 0.9, roughness: 0.25 });
  const wz = bus ? [L / 2 - 1.6, -L / 2 + 1.8] : [1.35, -1.35];
  for (const z of wz) for (const sd of [-1, 1]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.28, 18), tire); t.rotation.z = Math.PI / 2; t.position.set(sd * (Wd / 2 - 0.08), 0.4, z); t.castShadow = true; g.add(t);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.3, 12), rim); r.rotation.z = Math.PI / 2; r.position.copy(t.position); g.add(r);
  }
  return g;
}

export function rand(a: number, b: number) { return a + Math.random() * (b - a); }
export function clamp(v: number, a: number, b: number) { return Math.max(a, Math.min(b, v)); }
export function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }
export function angleLerp(a: number, b: number, t: number) {
  let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

export function disposeTree(o: THREE.Object3D) {
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if ((m as any).geometry && !isCachedGeo(m.geometry)) m.geometry.dispose();
    const mm = (m as any).material as THREE.Material | THREE.Material[] | undefined;
    const list = Array.isArray(mm) ? mm : mm ? [mm] : [];
    for (const x of list) {
      if ([...matCache.values()].includes(x)) continue;
      const anyM = x as any;
      if (anyM.map) anyM.map.dispose();
      x.dispose();
    }
  });
}
function isCachedGeo(g: THREE.BufferGeometry) { for (const v of geoCache.values()) if (v === g) return true; return false; }

/** NPC: smooth low-detail human (same skeleton as Raz). */
export function makePerson(shirt: number | string, pants: number | string = 0x333344, skin: number | string = 0xe0ac69, hair: number | string = 0x2b1b10, opts: { female?: boolean; shorts?: boolean } = {}) {
  const n = (v: number | string) => (typeof v === 'string' ? parseInt(v.replace('#', ''), 16) : v);
  const hs = (n(shirt) * 7 + n(skin)) % 3;
  const h = new Human({
    skin: n(skin), hair: n(hair), hairStyle: opts.female ? 'long' : hs === 0 ? 'short' : hs === 1 ? 'curly' : 'short',
    shirt: smat(n(shirt), 0.8), sleeve: smat(n(shirt), 0.8), shorts: opts.shorts ? smat(n(pants), 0.7) : null, pants: opts.shorts ? null : n(pants),
    socks: smat(0xf2f2f2, 0.9), shoes: 0x222222, detail: 'low', height: opts.female ? 1.68 : 1.72 + (hs * 0.04), build: opts.female ? 0.9 : 1, female: opts.female,
  });
  const g = h.root;
  g.userData.human = h;
  return g;
}
export function animatePerson(g: THREE.Object3D, phase: number, amp: number) {
  const h = g.userData.human as Human | undefined;
  if (h) h.simple(phase, amp);
}

export function tree(x: number, z: number, s = 1) {
  const g = new THREE.Group();
  const bark = new THREE.MeshStandardMaterial({ color: 0x5b3f2a, roughness: 0.95 });
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.3 * s, 3.2 * s, 9), bark); t.position.y = 1.6 * s; t.castShadow = true; g.add(t);
  for (const [bx, by, br] of [[0.5, 2.4, 0.6], [-0.45, 2.7, -0.7], [0.1, 2.9, 2.2]]) { const br2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * s, 0.09 * s, 1.3 * s, 6), bark); br2.position.set(bx * s * 0.6, by * s, 0); br2.rotation.z = -bx * 1.1; br2.rotation.y = br; g.add(br2); }
  const greens = [0x2f6f2c, 0x3d7f35, 0x4a8c3a, 0x356b2a];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const r = (0.9 + Math.random() * 0.7) * s;
    const geo = new THREE.IcosahedronGeometry(r, 1);
    const p = geo.attributes.position; for (let k = 0; k < p.count; k++) { const f = 1 + (Math.random() - 0.5) * 0.25; p.setXYZ(k, p.getX(k) * f, p.getY(k) * f, p.getZ(k) * f); }
    geo.computeVertexNormals();
    const l = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: greens[i % greens.length], roughness: 0.85 }));
    const a = (i / n) * Math.PI * 2;
    l.position.set(Math.cos(a) * 1.1 * s * (i % 2 ? 0.6 : 1), (3.6 + (i % 3) * 0.55) * s, Math.sin(a) * 1.1 * s * (i % 2 ? 0.6 : 1));
    l.castShadow = true; l.receiveShadow = true; g.add(l);
  }
  g.position.set(x, 0, z); g.rotation.y = Math.random() * 6;
  g.userData = { es: 'el árbol', hy: 'ծառ' };
  return g;
}
export function palm(x: number, z: number) {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) { const s = cyl(0.2, 0.25, 1.2, 0x8b6b3d, 6); s.position.set(i * 0.08, 0.6 + i * 1.1, 0); s.rotation.z = -0.05 * i; g.add(s); }
  for (let i = 0; i < 6; i++) {
    const leaf = box(3, 0.08, 0.6, 0x2e8b3a); leaf.position.set(0.4, 5.6, 0);
    leaf.rotation.y = (i / 6) * Math.PI * 2; leaf.rotation.z = -0.35;
    const p = new THREE.Group(); p.add(leaf); p.rotation.y = (i / 6) * Math.PI * 2; leaf.position.set(1.4, 5.6, 0); leaf.rotation.set(0, 0, -0.35);
    g.add(p);
  }
  g.position.set(x, 0, z);
  return g;
}
