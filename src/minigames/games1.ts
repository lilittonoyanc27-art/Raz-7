import type { MGCtx, MGInstance } from './types';
import { numEs } from '../data/dictionary';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const OR = '#ff6a00';

function bg(g: CanvasRenderingContext2D, w: number, h: number, c1 = '#15161a', c2 = '#0b0b0d') {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(0, 0, w, h);
}

// ------------------------------------------------------------------ 1. Dardos
export function dardos(c: MGCtx): MGInstance {
  const SEG = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  let mx = c.w / 2, my = c.h / 2, t = 0, darts = 10;
  const hits: { x: number; y: number }[] = [];
  const inst: MGInstance = {
    score: 0,
    hud: () => `🎯 ${darts} dardos`,
    update(dt) { t += dt; },
    pointer(type, x, y) {
      if (type === 'move' || type === 'down') { mx = x; my = y; }
      if (type === 'up' && darts > 0) {
        const R = Math.min(c.w, c.h) * 0.38, cx = c.w / 2, cy = c.h / 2;
        const wob = (8 + c.diff * 10);
        const ax = mx + Math.sin(t * 3.1) * wob, ay = my + Math.cos(t * 2.3) * wob;
        hits.push({ x: ax, y: ay }); darts--; c.sfx('kick');
        const dx = ax - cx, dy = ay - cy, r = Math.hypot(dx, dy) / R;
        let pts = 0, label = '';
        if (r < 0.05) { pts = 50; label = 'el centro'; }
        else if (r < 0.1) { pts = 25; label = 'veinticinco'; }
        else if (r <= 1) {
          const ang = (Math.atan2(dx, -dy) * 180) / Math.PI; const idx = Math.floor((((ang + 9 + 360) % 360)) / 18);
          const base = SEG[idx];
          const mult = r > 0.55 && r < 0.62 ? 3 : r > 0.93 ? 2 : 1;
          pts = base * mult; label = (mult === 3 ? 'triple ' : mult === 2 ? 'doble ' : '') + numEs(base);
        }
        inst.score += pts;
        if (pts) c.say(`¡${label[0].toUpperCase() + label.slice(1)}! ${numEs(pts)} puntos.`, `${pts} միավոր`);
        else c.say('¡Fuera del tablero!', 'Տախտակից դուրս։');
        if (darts === 0) setTimeout(() => (inst.over = true), 900);
      }
    },
    draw() {
      const g = c.g; bg(g, c.w, c.h, '#2a1f18', '#120d0a');
      const R = Math.min(c.w, c.h) * 0.38, cx = c.w / 2, cy = c.h / 2;
      g.fillStyle = '#111'; g.beginPath(); g.arc(cx, cy, R * 1.15, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 20; i++) {
        const a0 = ((i * 18 - 9 - 90) * Math.PI) / 180, a1 = a0 + (18 * Math.PI) / 180;
        for (const [r0, r1, col] of [[0.1, 0.55, i % 2 ? '#f3e5c0' : '#1b1b1b'], [0.55, 0.62, i % 2 ? '#1c8a3a' : '#c62828'], [0.62, 0.93, i % 2 ? '#f3e5c0' : '#1b1b1b'], [0.93, 1, i % 2 ? '#1c8a3a' : '#c62828']] as [number, number, string][]) {
          g.fillStyle = col; g.beginPath(); g.arc(cx, cy, R * r1, a0, a1); g.arc(cx, cy, R * r0, a1, a0, true); g.fill();
        }
        g.fillStyle = '#fff'; g.font = `bold ${R * 0.09}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
        const am = (a0 + a1) / 2; g.fillText(String(SEG[i]), cx + Math.cos(am) * R * 1.07, cy + Math.sin(am) * R * 1.07);
      }
      g.fillStyle = '#1c8a3a'; g.beginPath(); g.arc(cx, cy, R * 0.1, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#c62828'; g.beginPath(); g.arc(cx, cy, R * 0.05, 0, Math.PI * 2); g.fill();
      for (const h of hits) { g.fillStyle = OR; g.beginPath(); g.arc(h.x, h.y, 5, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(h.x, h.y); g.lineTo(h.x + 14, h.y + 14); g.stroke(); }
      const wob = 8 + c.diff * 10; const ax = mx + Math.sin(t * 3.1) * wob, ay = my + Math.cos(t * 2.3) * wob;
      g.strokeStyle = '#39ff14'; g.lineWidth = 2; g.beginPath(); g.arc(ax, ay, 12, 0, Math.PI * 2); g.moveTo(ax - 18, ay); g.lineTo(ax + 18, ay); g.moveTo(ax, ay - 18); g.lineTo(ax, ay + 18); g.stroke();
    },
  };
  return inst;
}

// ------------------------------------------------------------------ 2. Tiro con arco
export function arco(c: MGCtx): MGInstance {
  let arrows = 8, drawing = false, power = 0, aimY = c.h / 2, t = 0;
  const wind = rnd(-1, 1) * (c.diff + 0.3) * 30;
  const flying: { x: number; y: number; vx: number; vy: number }[] = [];
  const stuck: { x: number; y: number }[] = [];
  const tgt = () => ({ x: c.w * 0.85, y: c.h / 2 + Math.sin(t * (0.6 + c.diff * 0.5)) * c.h * 0.25 * (c.diff ? 1 : 0.4), r: Math.min(c.w, c.h) * 0.12 });
  const bow = () => ({ x: c.w * 0.1, y: c.h * 0.55 });
  const inst: MGInstance = {
    score: 0, hud: () => `🏹 ${arrows} · viento ${wind > 0 ? '→' : '←'} ${Math.abs(Math.round(wind))}`,
    update(dt) {
      t += dt; if (drawing) power = Math.min(1, power + dt * 0.9);
      for (const a of [...flying]) {
        a.vy += 300 * dt; a.vx += wind * dt * 0.3; a.vy += wind * dt * 0.6; a.x += a.vx * dt; a.y += a.vy * dt;
        const T = tgt();
        if (a.x >= T.x - 6) {
          flying.splice(flying.indexOf(a), 1);
          const d = Math.abs(a.y - T.y) / T.r;
          const pts = d <= 1 ? Math.max(1, 10 - Math.floor(d * 10)) : 0;
          inst.score += pts; stuck.push({ x: T.x, y: a.y - T.y });
          c.say(pts ? `¡${numEs(pts)} puntos!` : '¡Has fallado!', pts ? `${pts} միավոր` : 'Վրիպեցիր։'); c.sfx(pts ? 'coin' : 'bad');
          if (arrows === 0 && !flying.length) setTimeout(() => (inst.over = true), 800);
        } else if (a.y > c.h || a.x > c.w) { flying.splice(flying.indexOf(a), 1); c.say('¡Fuera!', 'Դուրս։'); if (arrows === 0 && !flying.length) setTimeout(() => (inst.over = true), 800); }
      }
    },
    pointer(type, _x, y) {
      if (type === 'down' && arrows > 0 && !flying.length) { drawing = true; power = 0; }
      if (type === 'move' || type === 'down') aimY = y;
      if (type === 'up' && drawing) {
        drawing = false; arrows--;
        const B = bow(); const ang = Math.atan2(aimY - B.y, c.w * 0.5);
        const sp = 350 + power * 650;
        flying.push({ x: B.x, y: B.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp }); c.sfx('jump');
      }
    },
    draw() {
      const g = c.g; bg(g, c.w, c.h, '#7ec3ff', '#cfe9ff');
      g.fillStyle = '#4c8a3f'; g.fillRect(0, c.h * 0.8, c.w, c.h * 0.2);
      const T = tgt();
      g.fillStyle = '#6d4c41'; g.fillRect(T.x - 4, T.y, 8, c.h * 0.8 - T.y);
      const cols = ['#fff', '#111', '#1d4ed8', '#c62828', '#ffd166'];
      for (let i = 0; i < 5; i++) { g.fillStyle = cols[i]; g.beginPath(); g.ellipse(T.x, T.y, T.r * 0.25 * (1 - i * 0.18), T.r * (1 - i * 0.2), 0, 0, Math.PI * 2); g.fill(); }
      for (const s of stuck) { g.strokeStyle = '#333'; g.lineWidth = 3; g.beginPath(); g.moveTo(T.x - 26, T.y + s.y); g.lineTo(T.x, T.y + s.y); g.stroke(); }
      const B = bow(); const ang = Math.atan2(aimY - B.y, c.w * 0.5);
      g.save(); g.translate(B.x, B.y); g.rotate(ang);
      g.strokeStyle = '#8d6e63'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 50, -1.2, 1.2); g.stroke();
      g.strokeStyle = '#ddd'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(Math.cos(-1.2) * 50, Math.sin(-1.2) * 50); g.lineTo(-power * 30, 0); g.lineTo(Math.cos(1.2) * 50, Math.sin(1.2) * 50); g.stroke();
      if (!flying.length && arrows > 0) { g.strokeStyle = OR; g.lineWidth = 3; g.beginPath(); g.moveTo(-power * 30, 0); g.lineTo(60, 0); g.stroke(); }
      g.restore();
      for (const a of flying) { const an = Math.atan2(a.vy, a.vx); g.strokeStyle = OR; g.lineWidth = 3; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(a.x - Math.cos(an) * 30, a.y - Math.sin(an) * 30); g.stroke(); }
      if (drawing) { g.fillStyle = '#222'; g.fillRect(20, 20, 160, 12); g.fillStyle = OR; g.fillRect(20, 20, 160 * power, 12); }
      g.fillStyle = '#111'; g.font = 'bold 14px Arial'; g.fillText('Mantén pulsado para tensar el arco · Մատը պահիր՝ աղեղը ձգելու համար', 20, c.h - 14);
    },
  };
  return inst;
}

// ------------------------------------------------------------------ 3. Football challenge (moving targets)
export function footChallenge(c: MGCtx): MGInstance {
  let t = 0; const balls: { x0: number; y0: number; x: number; y: number; tx: number; ty: number; k: number }[] = [];
  const targets = Array.from({ length: 3 + c.diff }, (_, i) => ({ ph: i * 2, pts: [10, 20, 30, 50][i % 4], r: 0 }));
  const goal = () => ({ x: c.w * 0.15, y: c.h * 0.15, w: c.w * 0.7, h: c.h * 0.4 });
  const tpos = (i: number) => { const G = goal(); const T = targets[i]; const sp = 0.6 + c.diff * 0.4 + i * 0.2; return { x: G.x + G.w / 2 + Math.sin(t * sp + T.ph) * G.w * 0.4, y: G.y + G.h / 2 + Math.cos(t * sp * 0.7 + T.ph) * G.h * 0.35, r: Math.min(c.w, c.h) * (0.07 - i * 0.008 - c.diff * 0.008) }; };
  const inst: MGInstance = {
    score: 0, hud: () => '⚽ Toca la diana para tirar',
    update(dt) {
      t += dt;
      for (const b of [...balls]) {
        b.k += dt * 2.6; b.x = b.x0 + (b.tx - b.x0) * b.k; b.y = b.y0 + (b.ty - b.y0) * b.k - Math.sin(b.k * Math.PI) * 40;
        if (b.k >= 1) {
          balls.splice(balls.indexOf(b), 1);
          let hit = false;
          targets.forEach((T, i) => { const p = tpos(i); if (!hit && Math.hypot(p.x - b.tx, p.y - b.ty) < p.r) { hit = true; inst.score += T.pts; c.say(`¡Diana! ${numEs(T.pts)} puntos.`, `Թիրախ։ ${T.pts} միավոր։`); c.sfx('goal'); } });
          if (!hit) { c.say('¡Casi! Inténtalo otra vez.', 'Գրեթե։ Փորձի՛ր նորից։'); c.sfx('bad'); }
        }
      }
    },
    pointer(type, x, y) { if (type === 'down' && balls.length < 2) { balls.push({ x0: c.w / 2, y0: c.h * 0.9, x: c.w / 2, y: c.h * 0.9, tx: x, ty: y, k: 0 }); c.sfx('kick'); } },
    draw() {
      const g = c.g; bg(g, c.w, c.h, '#2e7d32', '#1b5e20');
      const G = goal();
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(G.x, G.y, G.w, G.h);
      g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 1; for (let x = G.x; x < G.x + G.w; x += 18) { g.beginPath(); g.moveTo(x, G.y); g.lineTo(x, G.y + G.h); g.stroke(); } for (let y = G.y; y < G.y + G.h; y += 18) { g.beginPath(); g.moveTo(G.x, y); g.lineTo(G.x + G.w, y); g.stroke(); }
      g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(G.x, G.y, G.w, G.h + 4);
      targets.forEach((T, i) => { const p = tpos(i); for (let k = 3; k > 0; k--) { g.fillStyle = k % 2 ? OR : '#fff'; g.beginPath(); g.arc(p.x, p.y, (p.r * k) / 3, 0, Math.PI * 2); g.fill(); } g.fillStyle = '#111'; g.font = `bold ${p.r * 0.6}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(T.pts), p.x, p.y); });
      for (const b of balls) { const s = 22 - b.k * 10; g.fillStyle = '#fff'; g.beginPath(); g.arc(b.x, b.y, s, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 2; g.stroke(); }
      g.fillStyle = '#fff'; g.beginPath(); g.arc(c.w / 2, c.h * 0.9, 22, 0, Math.PI * 2); g.fill();
    },
  };
  return inst;
}

// ------------------------------------------------------------------ 4. Penalty shootout
export function penaltis(c: MGCtx): MGInstance {
  let shots = 10, state: 'aim' | 'fly' | 'wait' = 'aim', k = 0, tx = 0, ty = 0, kx = 0, dive = 0, t = 0;
  const goal = () => ({ x: c.w * 0.15, y: c.h * 0.2, w: c.w * 0.7, h: c.h * 0.35 });
  const inst: MGInstance = {
    score: 0, hud: () => `⚽ ${shots} tiros`,
    update(dt) {
      t += dt; const G = goal();
      if (state === 'aim') kx = G.x + G.w / 2 + Math.sin(t * 2) * G.w * 0.1;
      if (state === 'fly') {
        k += dt * 2.2; kx += (dive - kx) * Math.min(1, dt * (5 + c.diff * 2));
        if (k >= 1) {
          state = 'wait';
          const kw = G.w * (0.18 + c.diff * 0.03);
          const saved = Math.abs(tx - kx) < kw / 2 + 10 && ty > G.y + G.h * 0.15;
          const inGoal = tx > G.x && tx < G.x + G.w && ty > G.y && ty < G.y + G.h;
          if (inGoal && !saved) { inst.score++; c.say('¡Gooool!', 'Գո՜լ։'); c.sfx('goal'); }
          else if (saved) { c.say('¡Paradón del portero!', 'Դարպասապահը փրկեց։'); c.sfx('bad'); }
          else { c.say('¡Fuera!', 'Դուրս։'); c.sfx('bad'); }
          setTimeout(() => { if (shots === 0) inst.over = true; else { state = 'aim'; k = 0; } }, 1100);
        }
      }
    },
    pointer(type, x, y) {
      if (type === 'down' && state === 'aim' && shots > 0) {
        shots--; tx = x + rnd(-10, 10); ty = y + rnd(-10, 10); state = 'fly'; k = 0; c.sfx('kick');
        const G = goal();
        dive = Math.random() < 0.3 + c.diff * 0.15 ? tx : G.x + rnd(0.15, 0.85) * G.w;
      }
    },
    draw() {
      const g = c.g; bg(g, c.w, c.h, '#2e7d32', '#1b5e20'); const G = goal();
      g.fillStyle = '#0d47a1'; g.fillRect(0, 0, c.w, G.y - 10);
      g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(G.x, G.y, G.w, G.h);
      g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(G.x, G.y, G.w, G.h + 4);
      const kw = G.w * (0.18 + c.diff * 0.03);
      g.fillStyle = '#ffd166'; g.fillRect(kx - kw / 2, G.y + G.h * 0.35, kw, G.h * 0.65);
      g.fillStyle = '#e0ac69'; g.beginPath(); g.arc(kx, G.y + G.h * 0.28, G.h * 0.09, 0, Math.PI * 2); g.fill();
      const bx = state === 'aim' ? c.w / 2 : c.w / 2 + (tx - c.w / 2) * Math.min(1, k), by = state === 'aim' ? c.h * 0.85 : c.h * 0.85 + (ty - c.h * 0.85) * Math.min(1, k);
      const r = state === 'aim' ? 20 : 20 - Math.min(1, k) * 10;
      g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by, r, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#fff'; g.font = 'bold 15px Arial'; g.textAlign = 'center'; g.fillText('Toca dónde quieres tirar · Սեղմիր այնտեղ, ուր ուզում ես հարվածել', c.w / 2, c.h - 12);
    },
  };
  return inst;
}

// ------------------------------------------------------------------ 5. Basketball
export function baloncesto(c: MGCtx): MGInstance {
  let ball = { x: 0, y: 0, vx: 0, vy: 0, fly: false }, drag: { x: number; y: number } | null = null, t = 0, scoredThis = false;
  const start = () => ({ x: c.w * 0.18, y: c.h * 0.75 });
  const hoop = () => ({ x: c.w * 0.78 + (c.diff === 2 ? Math.sin(t) * c.w * 0.05 : 0), y: c.h * 0.35, r: Math.min(c.w, c.h) * 0.06 });
  const reset = () => { const s = start(); ball = { x: s.x, y: s.y, vx: 0, vy: 0, fly: false }; scoredThis = false; };
  reset();
  const inst: MGInstance = {
    score: 0, hud: () => '🏀 Arrastra hacia atrás y suelta',
    update(dt) {
      t += dt; if (!ball.fly) return;
      const H = hoop(); const R = 16;
      const py = ball.y;
      ball.vy += 900 * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      // rim collision (two points)
      for (const rx of [H.x - H.r, H.x + H.r]) { const dx = ball.x - rx, dy = ball.y - H.y, d = Math.hypot(dx, dy); if (d < R + 4) { const nx = dx / d, ny = dy / d; const dot = ball.vx * nx + ball.vy * ny; ball.vx -= 1.6 * dot * nx; ball.vy -= 1.6 * dot * ny; ball.x = rx + nx * (R + 4); ball.y = H.y + ny * (R + 4); c.sfx('click'); } }
      // backboard
      const bbx = H.x + H.r + 12; if (ball.x + R > bbx && ball.y > H.y - H.r * 2.5 && ball.y < H.y + 10 && ball.vx > 0) { ball.vx *= -0.6; ball.x = bbx - R; }
      if (!scoredThis && py < H.y && ball.y >= H.y && Math.abs(ball.x - H.x) < H.r - 4 && ball.vy > 0) { scoredThis = true; const pts = c.diff === 2 ? 3 : 2; inst.score += pts; c.say(`¡Canasta! ${numEs(pts)} puntos.`, `Գնդակը զամբյուղում է։ ${pts} միավոր։`); c.sfx('goal'); }
      if (ball.y > c.h + 40 || ball.x > c.w + 40 || ball.x < -40) reset();
    },
    pointer(type, x, y) {
      if (type === 'down' && !ball.fly) drag = { x, y };
      if (type === 'up' && drag && !ball.fly) { const dx = drag.x - x, dy = drag.y - y; ball.vx = dx * 4.2; ball.vy = dy * 4.2; if (Math.hypot(dx, dy) > 20) { ball.fly = true; c.sfx('jump'); } drag = null; }
      if (type === 'move' && drag) { (drag as any).cx = x; (drag as any).cy = y; }
    },
    draw() {
      const g = c.g; bg(g, c.w, c.h, '#3b2a1e', '#1a120c');
      g.fillStyle = '#c58b55'; g.fillRect(0, c.h * 0.85, c.w, c.h * 0.15);
      const H = hoop();
      g.fillStyle = '#eee'; g.fillRect(H.x + H.r + 8, H.y - H.r * 2.6, 8, H.r * 2.8);
      g.strokeStyle = OR; g.lineWidth = 5; g.beginPath(); g.moveTo(H.x - H.r, H.y); g.lineTo(H.x + H.r, H.y); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.5; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(H.x - H.r + (i * 2 * H.r) / 4, H.y); g.lineTo(H.x - H.r * 0.5 + (i * H.r) / 4, H.y + H.r * 1.3); g.stroke(); }
      g.fillStyle = '#e8711a'; g.beginPath(); g.arc(ball.x, ball.y, 16, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ball.x - 16, ball.y); g.lineTo(ball.x + 16, ball.y); g.moveTo(ball.x, ball.y - 16); g.lineTo(ball.x, ball.y + 16); g.stroke();
      if (drag && (drag as any).cx !== undefined) {
        const dx = drag.x - (drag as any).cx, dy = drag.y - (drag as any).cy; let px = ball.x, py = ball.y, vx = dx * 4.2, vy = dy * 4.2;
        g.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 18; i++) { vy += 900 * 0.04; px += vx * 0.04; py += vy * 0.04; g.beginPath(); g.arc(px, py, 3, 0, Math.PI * 2); g.fill(); }
      }
    },
  };
  return inst;
}
export { rnd, cl, bg, OR };
