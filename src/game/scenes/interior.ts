import * as THREE from 'three';
import type { Level } from '../engine';
import { box, mat, sign } from '../util';
import type { Shape } from '../../data/products';

/** Build a closed room with floor/walls/lights and wall colliders. Door gap on +z wall at x=doorX. */
export function room(L: Level, w: number, d: number, h: number, floor: number, wall: number, doorX = 0, opts: { tiles?: boolean } = {}) {
  const s = L.scene;
  let fm: THREE.Material = mat(floor, { rough: 0.6 });
  if (opts.tiles) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
    const col = '#' + floor.toString(16).padStart(6, '0');
    g.fillStyle = col; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
    g.strokeStyle = 'rgba(0,0,0,0.15)'; g.strokeRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 2, d / 2); t.colorSpace = THREE.SRGBColorSpace;
    fm = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 });
  }
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), fm); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; s.add(f);
  const wm = mat(wall);
  s.add(box(w, h, 0.3, wm, 0, h / 2, -d / 2, false));
  s.add(box(0.3, h, d, wm, -w / 2, h / 2, 0, false));
  s.add(box(0.3, h, d, wm, w / 2, h / 2, 0, false));
  // front wall with door gap of 3m
  const lw = doorX - 1.5 + w / 2, rw = w / 2 - (doorX + 1.5);
  s.add(box(lw, h, 0.3, wm, -w / 2 + lw / 2, h / 2, d / 2, false));
  s.add(box(rw, h, 0.3, wm, w / 2 - rw / 2, h / 2, d / 2, false));
  s.add(box(3, h - 3, 0.3, wm, doorX, 3 + (h - 3) / 2, d / 2, false));
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(0xf0f0f0)); ceil.rotation.x = Math.PI / 2; ceil.position.y = h; s.add(ceil);
  for (let x = -w / 2 + 4; x < w / 2; x += 8) for (let z = -d / 2 + 4; z < d / 2; z += 8) s.add(box(3, 0.08, 0.6, new THREE.MeshBasicMaterial({ color: 0xffffff }), x, h - 0.05, z, false));
  const amb = new THREE.AmbientLight(0xffffff, 0.6); s.add(amb);
  const p = new THREE.PointLight(0xfff4e0, 60, 40); p.position.set(0, h - 1, 0); s.add(p);
  s.background = new THREE.Color(0x0d0d0f);
  L.colliders.push(
    { x1: -w / 2 - 1, x2: w / 2 + 1, z1: -d / 2 - 1, z2: -d / 2 + 0.15, h: 99 },
    { x1: -w / 2 - 1, x2: -w / 2 + 0.15, z1: -d / 2, z2: d / 2, h: 99 },
    { x1: w / 2 - 0.15, x2: w / 2 + 1, z1: -d / 2, z2: d / 2, h: 99 },
    { x1: -w / 2, x2: doorX - 1.5, z1: d / 2 - 0.15, z2: d / 2 + 1, h: 99 },
    { x1: doorX + 1.5, x2: w / 2, z1: d / 2 - 0.15, z2: d / 2 + 1, h: 99 },
  );
  L.bounds = { x1: -w / 2 + 0.4, x2: w / 2 - 0.4, z1: -d / 2 + 0.4, z2: d / 2 - 0.2 };
  // exit mat
  s.add(box(3, 0.02, 1.2, 0xff6a00, doorX, 0.01, d / 2 - 0.8, false));
  const ex = sign('Salida', 'Ելք', 2, 0.5, '#0a7d2c', '#ffffff'); ex.position.set(doorX, 3.4, d / 2 - 0.2); ex.rotation.y = Math.PI; s.add(ex);
}

/** 3D product model from primitives */
export function productMesh(shape: Shape, color: number, color2?: number) {
  const g = new THREE.Group();
  const m = mat(color, { rough: 0.5 });
  switch (shape) {
    case 'sphere': { const s = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 9), m); s.castShadow = true; g.add(s); const st = box(0.02, 0.06, 0.02, 0x4e342e, 0, 0.14, 0); g.add(st); break; }
    case 'big': { const s = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), m); s.scale.set(1, 0.85, 1.2); g.add(s); break; }
    case 'long': { const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.3, 4, 8), m); c.rotation.z = Math.PI / 2; c.rotation.y = 0.3; g.add(c); break; }
    case 'cone': { const c = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 10), m); c.rotation.x = Math.PI; c.position.y = 0.12; g.add(c); g.add(box(0.06, 0.04, 0.06, 0x2e7d32, 0, 0.26, 0)); break; }
    case 'bunch': for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), m); s.position.set((i % 3 - 1) * 0.07, 0.25 - Math.floor(i / 3) * 0.08, ((i * 7) % 3 - 1) * 0.03); g.add(s); } break;
    case 'box': g.add(box(0.28, 0.2, 0.18, color, 0, 0.1, 0)); break;
    case 'flat': g.add(box(0.3, 0.08, 0.2, color, 0, 0.04, 0)); break;
    case 'bottle': { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.32, 10), mat(color, { transparent: true, opacity: 0.85, rough: 0.1 })); b.position.y = 0.16; g.add(b); g.add(box(0.04, 0.05, 0.04, 0x1d4ed8, 0, 0.35, 0)); break; }
    case 'carton': g.add(box(0.14, 0.3, 0.14, color, 0, 0.15, 0)); g.add(box(0.145, 0.1, 0.145, color2 ?? 0x1d4ed8, 0, 0.12, 0)); break;
    case 'cyl': { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.18, 12), m); c.position.y = 0.09; g.add(c); if (color2) g.add(box(0.17, 0.04, 0.17, color2, 0, 0.18, 0)); break; }
  }
  return g;
}

export function counter(x: number, z: number, w: number, d: number, color = 0x2b2d31, h = 1) {
  return box(w, h, d, color, x, h / 2, z);
}
