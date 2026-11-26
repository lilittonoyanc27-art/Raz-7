import type { MGCtx, MGInstance } from './types';
import { numEs } from '../data/dictionary';
import { bg, cl, OR, rnd } from './games1';

// ------------------------------------------------------------------ 6. Bowling
export function bolos(c: MGCtx): MGInstance {
  let rolls = 5, power = 0, holding = false, aimX = c.w / 2, state: 'aim' | 'roll' | 'count' = 'aim', rollT = 0;
  const laneW = () => Math.min(c.w * 0.55, 300);
  const lx = () => c.w / 2 - laneW() / 2;
  type B = { x: number; y: number; vx: number; vy: number; r: number; m: number; down?: boolean; ox?: number; oy?: number };
  let ball: B; let pins: B[] = [];
  const setup = () => {
    ball = { x: c.w / 2, y: c.h * 0.88, vx: 0, vy: 0, r: 16, m: 5 };
    pins = []; const top = c.h * 0.14, sp = laneW() * 0.11;
    for (let row = 0; row < 4; row++) for (let i = 0; i <= row; i++) { const x = c.w / 2 + (i - row / 2) * sp * 1.6, y = top + row * sp * 1.4; pins.push({ x, y, vx: 0, vy: 0, r: 9, m: 1, ox: x, oy: y }); }
    state = 'aim'; power = 0;
  };
  setup();
  const inst: MGInstance = {
    score: 0, hud: () => `🎳 ${rolls} tiradas`,
    update(dt) {
      if (holding) power = Math.min(1, power + dt * 0.8);
      if (state !== 'roll') return;
      rollT += dt;
      const all = [ball, ...pins];
      for (const b of all) { b.x += b.vx * dt; b.y += b.vy * dt; const f = b === ball ? 0.995 : 0.97; b.vx *= Math.pow(f, dt * 60); b.vy *= Math.pow(f, dt * 60); }
      if (c.diff > 0) ball.vx += Math.sin(rollT * 2) * 20 * c.diff * dt; // lane oil makes the ball curve
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
        const a = all[i], b = all[j]; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), R = a.r + b.r;
        if (d < R && d > 0.01) {
          const nx = dx / d, ny = dy / d, ov = R - d; const tm = a.m + b.m;
          a.x -= nx * ov * (b.m / tm); a.y -= ny * ov * (b.m / tm); b.x += nx * ov * (a.m / tm); b.y += ny * ov * (a.m / tm);
          const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (rv < 0) { const imp = (-1.9 * rv) / (1 / a.m + 1 / b.m); a.vx -= (imp * nx) / a.m; a.vy -= (imp * ny) / a.m; b.vx += (imp * nx) / b.m; b.vy += (imp * ny) / b.m; if (a === ball || b === ball) c.sfx('kick'); }
        }
      }
      for (const p of pins) if (!p.down && Math.hypot(p.x - p.ox!, p.y - p.oy!) > 8) p.down = true;
      const moving = all.some((b) => Math.hypot(b.vx, b.vy) > 8);
      if ((ball.y < -30 || !moving || ball.x < lx() - 10 || ball.x > lx() + laneW() + 10) && rollT > 0.6 && (ball.y < c.h * 0.3 || !moving)) {
        if (ball.x < lx() || ball.x > lx() + laneW()) { if (ball.y > c.h * 0.12) { /* gutter */ } }
        state = 'count';
        setTimeout(() => {
          const n = pins.filter((p) => p.down).length;
          inst.score += n + (n === 10 ? 5 : 0);
          c.say(n === 10 ? '¡Pleno! ¡Todos los bolos!' : n === 0 ? '¡Ningún bolo!' : `¡${numEs(n)} ${n === 1 ? 'bolo' : 'bolos'}!`, n === 10 ? 'Սթրայք։ Բոլոր կեգլիները։' : `${n} կեգլի`);
          c.sfx(n >= 7 ? 'goal' : n ? 'coin' : 'bad');
          if (rolls === 0) setTimeout(() => (inst.over = true), 800); else setTimeout(setup, 900);
        }, 700);
      }
    },
    pointer(type, x) {
      if (state !== 'aim') return;
      if (type === 'move' || type === 'down') aimX = cl(x, lx() + 20, lx() + laneW() - 20);
      if (type === 'down') { holding = true; power = 0; }
      if (type === 'up' && holding) {
        holding = false; rolls--; state = 'roll'; rollT = 0;
        const sp = 350 + power * 550; const tx = aimX, ty = c.h * 0.15; const dx = tx - ball.x, dy = ty - ball.y, d = Math.hypot(dx, dy);
        ball.vx = (dx / d) * sp; ball.vy = (dy / d) * sp; c.sfx('jump');
      }
    },
    draw() {
      const g = c.g; bg(g, c.w, c.h, '#121216', '#0a0a0c');
      g.fillStyle = '#d7a86e'; g.fillRect(lx(), 0, laneW(), c.h);
      g.fillStyle = '#333'; g.fillRect(lx() - 14, 0, 14, c.h); g.fillRect(lx() + laneW(), 0, 14, c.h);
      for (let i = 1; i < 8; i++) { g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(lx() + (i * laneW()) / 8, 0, 1, c.h); }
      for (const p of pins) { g.fillStyle = p.down ? '#888' : '#fff'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill(); g.fillStyle = '#c62828'; g.fillRect(p.x - p.r * 0.7, p.y - 2, p.r * 1.4, 3); }
      g.fillStyle = '#1d1d24'; g.beginPath(); g.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); g.fill(); g.fillStyle = OR; g.beginPath(); g.arc(ball.x - 4, ball.y - 4, 3, 0, Math.PI * 2); g.fill();
      if (state === 'aim') { g.strokeStyle = 'rgba(255,122,0,0.8)'; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(ball.x, ball.y); g.lineTo(aimX, c.h * 0.15); g.stroke(); g.setLineDash([]); }
      if (holding) { g.fillStyle = '#222'; g.fillRect(20, c.h - 40, 150, 12); g.fillStyle = OR; g.fillRect(20, c.h - 40, 150 * power, 12); }
    },
  };
  return inst;
}

// ------------------------------------------------------------------ 7 & 8. Racing (bike / kart)
export function race(kind: 'bici' | 'kart') {
  return (c: MGCtx): MGInstance => {
    const N = 120; let t = 0;
    const center = () => { const pts: { x: number; y: number }[] = []; for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; const rx = c.w * 0.38, ry = c.h * 0.34; const wob = 1 + Math.sin(a * 3) * 0.12; pts.push({ x: c.w / 2 + Math.cos(a) * rx * wob, y: c.h / 2 + Math.sin(a) * ry * wob }); } return pts; };
    let C = center();
    const width = () => Math.min(c.w, c.h) * 0.11;
    const max = kind === 'kart' ? 230 : 160;
    type Car = { x: number; y: number; a: number; v: number; idx: number; lap: number; half: boolean; color: string; ai: boolean; off: number; done?: number };
    const mk = (i: number, color: string, ai: boolean): Car => ({ x: C[0].x + (i - 1.5) * 14, y: C[0].y + 10 + i * 6, a: Math.PI / 2, v: 0, idx: 0, lap: 0, half: false, color, ai, off: (i - 1.5) * 0.3 });
    const cars = [mk(0, OR, false), mk(1, '#1d4ed8', true), mk(2, '#39d353', true), mk(3, '#e91e63', true)];
    const me = cars[0];
    const boosts = kind === 'kart' ? [20, 55, 90].map((i) => i) : [];
    let finishOrder: Car[] = []; let steer = 0;
    const nearest = (x: number, y: number, from: number) => { let bi = from, bd = Infinity; for (let k = -10; k <= 10; k++) { const i = (from + k + N) % N; const d = Math.hypot(C[i].x - x, C[i].y - y); if (d < bd) { bd = d; bi = i; } } return { i: bi, d: bd }; };
    const inst: MGInstance = {
      score: 0,
      hud: () => `🏁 Vuelta ${Math.min(3, me.lap + 1)}/3 · Posición ${[...cars].sort((a, b) => b.lap * N + b.idx - (a.lap * N + a.idx)).indexOf(me) + 1}`,
      resize() { C = center(); },
      update(dt) {
        t += dt;
        const k = c.keys; let s = steer; if (k.has('arrowleft') || k.has('a')) s = -1; if (k.has('arrowright') || k.has('d')) s = 1;
        for (const car of cars) {
          if (car.done) { car.v *= 0.95; }
          if (car.ai) {
            const tgt = C[(car.idx + 6) % N]; const want = Math.atan2(tgt.y - car.y, tgt.x - car.x);
            let da = want - car.a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
            car.a += cl(da, -2.5 * dt, 2.5 * dt);
            const aiMax = max * (0.78 + c.diff * 0.1 + Math.sin(t + car.off * 5) * 0.03);
            car.v += (aiMax - car.v) * dt * 1.2;
          } else if (!car.done) {
            car.a += s * dt * 2.6 * cl(car.v / 80, 0.3, 1);
            car.v += (max - car.v) * dt * 0.8;
          }
          const n = nearest(car.x, car.y, car.idx);
          if (n.d > width()) car.v *= Math.pow(0.3, dt); // off track
          if (boosts.some((b) => Math.abs(n.i - b) < 2) && !car.ai) { car.v = max * 1.35; }
          car.x += Math.cos(car.a) * car.v * dt; car.y += Math.sin(car.a) * car.v * dt;
          if (n.i > N * 0.4 && n.i < N * 0.6) car.half = true;
          if (car.half && n.i < 5 && car.idx > N - 10) { car.lap++; car.half = false; if (car === me && car.lap < 3) c.say(`¡Vuelta ${numEs(car.lap + 1)}!`, `Շրջան ${car.lap + 1}`); }
          car.idx = n.i;
          if (car.lap >= 3 && !car.done) { car.done = t; finishOrder.push(car); if (car === me) { const pos = finishOrder.length; inst.score = [100, 70, 40, 20][pos - 1] + Math.max(0, Math.round(120 - t)); c.say(pos === 1 ? '¡Primero! ¡Has ganado la carrera!' : `Has llegado en la posición ${numEs(pos)}.`, pos === 1 ? 'Առաջինն ես։ Հաղթեցիր մրցավազքում։' : `Զբաղեցրիր ${pos}-րդ տեղը։`); c.sfx(pos === 1 ? 'win' : 'coin'); setTimeout(() => (inst.over = true), 1500); } }
        }
        // car-car push
        for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) { const a = cars[i], b = cars[j]; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d < 14 && d > 0.1) { a.x -= (dx / d) * (14 - d) / 2; a.y -= (dy / d) * (14 - d) / 2; b.x += (dx / d) * (14 - d) / 2; b.y += (dy / d) * (14 - d) / 2; } }
      },
      pointer(type, x) { if (type === 'up') steer = 0; else if (type === 'down' || type === 'move') { if (type === 'move' && steer === 0) return; steer = x < c.w / 2 ? -1 : 1; } },
      draw() {
        const g = c.g; bg(g, c.w, c.h, kind === 'kart' ? '#1b1b22' : '#3f7d35', kind === 'kart' ? '#101014' : '#2f6a2a');
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.strokeStyle = kind === 'kart' ? '#c62828' : '#8d6e63'; g.lineWidth = width() * 2 + 10; g.beginPath(); C.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath(); g.stroke();
        g.strokeStyle = '#3a3a3f'; g.lineWidth = width() * 2; g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.3)'; g.setLineDash([10, 12]); g.lineWidth = 2; g.stroke(); g.setLineDash([]);
        const s = C[0]; g.fillStyle = '#fff'; g.fillRect(s.x - width(), s.y - 3, width() * 2, 6);
        for (const b of boosts) { const p = C[b]; g.fillStyle = '#39ff14'; g.beginPath(); g.arc(p.x, p.y, 10, 0, Math.PI * 2); g.fill(); g.fillStyle = '#111'; g.font = 'bold 12px Arial'; g.textAlign = 'center'; g.fillText('»', p.x, p.y + 4); }
        for (const car of cars) {
          g.save(); g.translate(car.x, car.y); g.rotate(car.a);
          if (kind === 'kart') { g.fillStyle = car.color; g.fillRect(-11, -7, 22, 14); g.fillStyle = '#111'; g.fillRect(-9, -10, 6, 3); g.fillRect(-9, 7, 6, 3); g.fillRect(5, -10, 6, 3); g.fillRect(5, 7, 6, 3); }
          else { g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath(); g.arc(-8, 0, 5, 0, Math.PI * 2); g.arc(8, 0, 5, 0, Math.PI * 2); g.stroke(); g.fillStyle = car.color; g.fillRect(-8, -2, 16, 4); g.beginPath(); g.arc(0, 0, 5, 0, Math.PI * 2); g.fill(); }
          g.restore();
          if (car === me) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(car.x, car.y, 16, 0, Math.PI * 2); g.stroke(); }
        }
        g.fillStyle = '#fff'; g.font = 'bold 14px Arial'; g.textAlign = 'center'; g.fillText('⬅ / ➡ o toca la izquierda / derecha · ձախ / աջ', c.w / 2, c.h - 10);
      },
    };
    return inst;
  };
}

// ------------------------------------------------------------------ 9. Parkour
export function parkour(c: MGCtx): MGInstance {
  const gy = () => c.h * 0.8; let y = 0, vy = 0, jumps = 0, dist = 0, speed = 260 + c.diff * 60, t = 0, coins = 0;
  type O = { x: number; w: number; h: number; kind: 'box' | 'gap' | 'coin' | 'high'; got?: boolean; y?: number };
  const obs: O[] = []; let next = 400;
  const jump = () => { if (jumps < 2) { vy = jumps ? -560 : -640; jumps++; c.sfx('jump'); } };
  const inst: MGInstance = {
    score: 0, hud: () => `🏃 ${Math.floor(dist / 10)} m · 🪙 ${coins}`,
    update(dt) {
      t += dt; speed += dt * 6; dist += speed * dt;
      vy += 1700 * dt; y += vy * dt;
      const px = c.w * 0.2;
      let ground = 0, overGap = false;
      for (const o of obs) { o.x -= speed * dt; if (o.kind === 'gap' && px > o.x + 6 && px < o.x + o.w - 6) overGap = true; }
      if (!overGap && y >= ground) { y = ground; vy = 0; jumps = 0; }
      if (y > c.h * 0.25) { c.say('¡Te has caído! Salta antes del agujero.', 'Ընկար։ Ցատկի՛ր փոսից առաջ։'); c.sfx('bad'); inst.over = true; }
      for (const o of obs) {
        if (o.kind === 'box' || o.kind === 'high') {
          const top = gy() - o.h, feet = gy() + y;
          if (px + 14 > o.x && px - 14 < o.x + o.w && feet > top + 4 && (o.kind === 'box' || feet - 50 < gy() - o.h + 20)) {
            if (feet - top < 18 && vy >= 0) { y = top - gy(); vy = 0; jumps = 0; } else { c.say('¡Ay! Has chocado con un obstáculo.', 'Վա՜յ։ Բախվեցիր խոչընդոտին։'); c.sfx('bad'); inst.over = true; }
          }
        }
        if (o.kind === 'coin' && !o.got && Math.abs(o.x - px) < 20 && Math.abs((gy() - (o.y ?? 60)) - (gy() + y - 25)) < 35) { o.got = true; coins++; c.sfx('coin'); if (coins % 5 === 0) c.say(`¡${numEs(coins)} monedas!`, `${coins} մետաղադրամ`); }
      }
      while (obs.length && obs[0].x < -200) obs.shift();
      next -= speed * dt;
      if (next <= 0) {
        const r = Math.random(); const x = c.w + 50;
        if (r < 0.4) obs.push({ x, w: 34, h: rnd(30, 55 + c.diff * 10), kind: 'box' });
        else if (r < 0.65) obs.push({ x, w: rnd(60, 90 + c.diff * 15), h: 0, kind: 'gap' });
        else if (r < 0.8) obs.push({ x, w: 90, h: 70, kind: 'box' });
        for (let i = 0; i < 4; i++) obs.push({ x: x + 120 + i * 34, w: 0, h: 0, kind: 'coin', y: 60 + (r > 0.5 ? 70 : 0) });
        next = rnd(320, 520) - c.diff * 40;
      }
      inst.score = Math.floor(dist / 10) + coins * 5;
    },
    pointer(type) { if (type === 'down') jump(); },
    key(k, down) { if (down && (k === ' ' || k === 'arrowup' || k === 'w')) jump(); },
    draw() {
      const g = c.g; bg(g, c.w, c.h, '#20263a', '#0e1018');
      for (let i = 0; i < 8; i++) { const bx = ((i * 160 - (dist * 0.3) % 160) + c.w * 2) % (c.w + 200) - 100; g.fillStyle = '#2a3150'; g.fillRect(bx, gy() - 120 - (i % 3) * 40, 90, 200); }
      g.fillStyle = '#3a3d42'; g.fillRect(0, gy(), c.w, c.h - gy());
      for (const o of obs) {
        if (o.kind === 'gap') { g.fillStyle = '#0b0b0d'; g.fillRect(o.x, gy(), o.w, c.h - gy()); }
        if (o.kind === 'box') { g.fillStyle = OR; g.fillRect(o.x, gy() - o.h, o.w, o.h); g.strokeStyle = '#111'; g.strokeRect(o.x, gy() - o.h, o.w, o.h); }
        if (o.kind === 'coin' && !o.got) { g.fillStyle = '#ffd166'; g.beginPath(); g.arc(o.x, gy() - (o.y ?? 60), 9, 0, Math.PI * 2); g.fill(); }
      }
      const px = c.w * 0.2, py = gy() + y;
      g.fillStyle = OR; g.fillRect(px - 10, py - 46, 20, 26); g.fillStyle = '#d9a06b'; g.beginPath(); g.arc(px, py - 54, 9, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#111'; const ph = Math.sin(t * 18) * (y === 0 ? 8 : 0); g.fillRect(px - 8 + ph, py - 20, 6, 20); g.fillRect(px + 2 - ph, py - 20, 6, 20);
      g.fillStyle = '#111'; g.font = 'bold 9px Arial'; g.fillText('7', px - 3, py - 30);
      g.fillStyle = '#fff'; g.font = 'bold 14px Arial'; g.textAlign = 'center'; g.fillText('Toca / Space para saltar (doble salto) · Սեղմիր՝ ցատկելու համար', c.w / 2, 24);
    },
  };
  return inst;
}

// ------------------------------------------------------------------ 11. Labyrinth (pseudo-3D raycaster)
export function laberinto(c: MGCtx): MGInstance {
  const N = [7, 9, 11][c.diff];
  const W = N * 2 + 1; const grid: number[][] = Array.from({ length: W }, () => Array(W).fill(1));
  const stack = [[1, 1]]; grid[1][1] = 0;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]].sort(() => Math.random() - 0.5).filter(([dx, dy]) => x + dx > 0 && x + dx < W - 1 && y + dy > 0 && y + dy < W - 1 && grid[y + dy][x + dx] === 1);
    if (!dirs.length) { stack.pop(); continue; }
    const [dx, dy] = dirs[0]; grid[y + dy / 2][x + dx / 2] = 0; grid[y + dy][x + dx] = 0; stack.push([x + dx, y + dy]);
  }
  const ex = W - 2, ey = W - 2; grid[ey][ex] = 2;
  let px = 1.5, py = 1.5, a = 0, t = 0, hintT = 0; let turn = 0, fwd = 0;
  const inst: MGInstance = {
    score: 0, hud: () => `⏱ ${Math.floor(t)} s`,
    update(dt) {
      t += dt; const k = c.keys;
      let tr = turn, f = fwd;
      if (k.has('arrowleft') || k.has('a')) tr = -1; if (k.has('arrowright') || k.has('d')) tr = 1;
      if (k.has('arrowup') || k.has('w')) f = 1; if (k.has('arrowdown') || k.has('s')) f = -1;
      a += tr * dt * 2.4;
      const nx = px + Math.cos(a) * f * dt * 2.6, ny = py + Math.sin(a) * f * dt * 2.6;
      if (grid[Math.floor(py)][Math.floor(nx + Math.sign(nx - px) * 0.2)] !== 1) px = nx;
      if (grid[Math.floor(ny + Math.sign(ny - py) * 0.2)][Math.floor(px)] !== 1) py = ny;
      if (Math.floor(px) === ex && Math.floor(py) === ey) { inst.score = Math.max(10, 150 - Math.floor(t)); c.say('¡Has encontrado la salida!', 'Գտար ելքը։'); c.sfx('win'); inst.over = true; }
      hintT -= dt;
      if (hintT <= 0) {
        hintT = 6;
        let rel = Math.atan2(ey + 0.5 - py, ex + 0.5 - px) - a; while (rel > Math.PI) rel -= Math.PI * 2; while (rel < -Math.PI) rel += Math.PI * 2;
        const d = Math.hypot(ex - px, ey - py);
        const [es, hy] = Math.abs(rel) < 0.6 ? ['La salida está delante de ti.', 'Ելքը քո առջևում է։'] : Math.abs(rel) > 2.4 ? ['La salida está detrás de ti.', 'Ելքը քո հետևում է։'] : rel > 0 ? ['La salida está a la derecha.', 'Ելքը աջ կողմում է։'] : ['La salida está a la izquierda.', 'Ելքը ձախ կողմում է։'];
        c.say(`${es} ${d < 4 ? '¡Está muy cerca!' : 'Está lejos.'}`, `${hy} ${d < 4 ? 'Շատ մոտ է։' : 'Հեռու է։'}`);
      }
    },
    pointer(type, x, y) {
      if (type === 'up') { turn = 0; fwd = 0; return; }
      if (type === 'down' || (type === 'move' && (turn || fwd))) { turn = x < c.w * 0.3 ? -1 : x > c.w * 0.7 ? 1 : 0; fwd = turn === 0 ? (y > c.h * 0.75 ? -1 : 1) : 0; }
    },
    draw() {
      const g = c.g; g.fillStyle = '#1a1c22'; g.fillRect(0, 0, c.w, c.h / 2); g.fillStyle = '#3a3d42'; g.fillRect(0, c.h / 2, c.w, c.h / 2);
      const cols = Math.min(240, Math.floor(c.w / 3)); const fov = Math.PI / 3; const cw = c.w / cols;
      for (let i = 0; i < cols; i++) {
        const ra = a - fov / 2 + (i / cols) * fov; const cs = Math.cos(ra), sn = Math.sin(ra);
        let d = 0, hit = 0, side = 0;
        // DDA
        let mx = Math.floor(px), my = Math.floor(py); const ddx = Math.abs(1 / cs), ddy = Math.abs(1 / sn);
        const sx = cs < 0 ? -1 : 1, sy = sn < 0 ? -1 : 1;
        let sdx = (cs < 0 ? px - mx : mx + 1 - px) * ddx, sdy = (sn < 0 ? py - my : my + 1 - py) * ddy;
        for (let s = 0; s < 64 && !hit; s++) { if (sdx < sdy) { sdx += ddx; mx += sx; side = 0; } else { sdy += ddy; my += sy; side = 1; } if (grid[my]?.[mx]) hit = grid[my][mx]; }
        d = (side === 0 ? sdx - ddx : sdy - ddy) * Math.cos(ra - a);
        const hh = Math.min(c.h * 2, c.h / Math.max(0.1, d));
        const shade = Math.max(0.2, 1 - d / 10) * (side ? 0.8 : 1);
        g.fillStyle = hit === 2 ? `rgba(255,${Math.floor(106 * shade + 40)},0,1)` : `rgb(${Math.floor(70 * shade)},${Math.floor(75 * shade)},${Math.floor(90 * shade)})`;
        g.fillRect(i * cw, c.h / 2 - hh / 2, cw + 1, hh);
      }
      if (c.diff === 0) {
        const s = 6; g.globalAlpha = 0.8;
        for (let yy = 0; yy < W; yy++) for (let xx = 0; xx < W; xx++) { g.fillStyle = grid[yy][xx] === 1 ? '#555' : grid[yy][xx] === 2 ? OR : '#111'; g.fillRect(10 + xx * s, 40 + yy * s, s, s); }
        g.fillStyle = '#39ff14'; g.fillRect(10 + px * s - 2, 40 + py * s - 2, 4, 4); g.globalAlpha = 1;
      }
      g.fillStyle = 'rgba(255,255,255,0.7)'; g.font = 'bold 13px Arial'; g.textAlign = 'center'; g.fillText('WASD / ⬆⬇⬅➡ · 📱 toca izquierda / centro / derecha', c.w / 2, c.h - 10);
    },
  };
  return inst;
}

// ------------------------------------------------------------------ 15. Drone challenge
export function dron(c: MGCtx): MGInstance {
  const COLORS: [string, string, string][] = [['rojo', 'կարմիր', '#e53935'], ['azul', 'կապույտ', '#1e88e5'], ['verde', 'կանաչ', '#43a047'], ['amarillo', 'դեղին', '#fdd835'], ['morado', 'մանուշակագույն', '#8e24aa']];
  let y = c.h / 2, vy = 0, thrust = false, lives = 3, t = 0, speed = 170 + c.diff * 50, inv = 0;
  let want = COLORS[0];
  type Ring = { x: number; y: number; col: [string, string, string]; done?: boolean };
  type Wall = { x: number; gapY: number; gap: number };
  const rings: Ring[] = []; const walls: Wall[] = []; let next = 0;
  const pick = () => { want = COLORS[Math.floor(Math.random() * COLORS.length)]; c.say(`¡Pasa por el anillo ${want[0]}!`, `Անցի՛ր ${want[1]} օղակի միջով։`); };
  pick();
  const inst: MGInstance = {
    score: 0, hud: () => `🚁 ❤️${lives} · busca: ${want[0]} (${want[1]})`,
    update(dt) {
      t += dt; inv -= dt; speed += dt * 3;
      if (thrust || c.keys.has(' ') || c.keys.has('arrowup') || c.keys.has('w')) vy -= 1500 * dt;
      vy += 900 * dt; vy *= Math.pow(0.6, dt); y += vy * dt;
      if (y < 20) { y = 20; vy = 0; } if (y > c.h - 20) { y = c.h - 20; vy = 0; }
      next -= dt;
      if (next <= 0) {
        next = 1.9 - c.diff * 0.3;
        const gap = c.h * (0.42 - c.diff * 0.06); const gy = rnd(gap / 2 + 30, c.h - gap / 2 - 30);
        walls.push({ x: c.w + 40, gapY: gy, gap });
        const cols = [want, COLORS[(COLORS.indexOf(want) + 1 + Math.floor(Math.random() * 4)) % COLORS.length]].sort(() => Math.random() - 0.5);
        rings.push({ x: c.w + 40, y: gy - gap * 0.22, col: cols[0] }, { x: c.w + 40, y: gy + gap * 0.22, col: cols[1] });
      }
      const px = c.w * 0.25;
      for (const w of walls) { w.x -= speed * dt; if (inv <= 0 && Math.abs(w.x - px) < 26 && (y < w.gapY - w.gap / 2 + 12 || y > w.gapY + w.gap / 2 - 12)) { lives--; inv = 1.2; c.sfx('bad'); c.say('¡Cuidado con los edificios!', 'Զգույշ՝ շենքերից։'); if (lives <= 0) inst.over = true; } }
      for (const r of rings) { r.x -= speed * dt; if (!r.done && Math.abs(r.x - px) < 14 && Math.abs(r.y - y) < 26) { r.done = true; if (r.col === want) { inst.score += 10; c.sfx('coin'); c.say(`¡Bien! El anillo ${want[0]}.`, `Ապրես։ ${want[1]} օղակը։`); pick(); } else { inst.score = Math.max(0, inst.score - 5); c.sfx('bad'); c.say(`No, ese anillo es ${r.col[0]}.`, `Ոչ, այդ օղակը ${r.col[1]} է։`); } } }
      while (walls.length && walls[0].x < -60) walls.shift(); while (rings.length && rings[0].x < -60) rings.shift();
    },
    pointer(type) { thrust = type === 'down' ? true : type === 'up' ? false : thrust; },
    draw() {
      const g = c.g; bg(g, c.w, c.h, '#0f2a4a', '#ff8c4a');
      for (const w of walls) { g.fillStyle = '#2a2c31'; g.fillRect(w.x - 22, 0, 44, w.gapY - w.gap / 2); g.fillRect(w.x - 22, w.gapY + w.gap / 2, 44, c.h); g.fillStyle = '#ffd27a'; for (let yy = 10; yy < w.gapY - w.gap / 2 - 10; yy += 18) g.fillRect(w.x - 14, yy, 8, 8); for (let yy = w.gapY + w.gap / 2 + 10; yy < c.h; yy += 18) g.fillRect(w.x + 4, yy, 8, 8); }
      for (const r of rings) { if (r.done) continue; g.strokeStyle = r.col[2]; g.lineWidth = 6; g.beginPath(); g.ellipse(r.x, r.y, 8, 24, 0, 0, Math.PI * 2); g.stroke(); }
      const px = c.w * 0.25; if (inv > 0 && Math.floor(t * 10) % 2) return;
      g.fillStyle = '#111'; g.fillRect(px - 18, y - 4, 36, 8); g.fillStyle = OR; g.fillRect(px - 8, y - 8, 16, 12);
      g.strokeStyle = '#ddd'; g.lineWidth = 2; for (const dx of [-18, 18]) { g.beginPath(); g.moveTo(px + dx - 10 * Math.cos(t * 40), y - 8); g.lineTo(px + dx + 10 * Math.cos(t * 40), y - 8); g.stroke(); }
      g.fillStyle = '#fff'; g.font = 'bold 18px Arial'; g.textAlign = 'center'; g.fillText(`→ ${want[0].toUpperCase()}`, c.w / 2, 30);
      g.fillStyle = want[2]; g.beginPath(); g.arc(c.w / 2 + 70, 24, 9, 0, Math.PI * 2); g.fill();
    },
  };
  return inst;
}
