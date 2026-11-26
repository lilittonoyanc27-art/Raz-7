import * as THREE from 'three';
import { Level } from '../engine';
import { bus, gameEvent } from '../bus';
import { animatePerson, box, clamp, cyl, label, makePerson, mat, rand, sign, sphere, grassTexture } from '../util';
import { crowdAmbience, sfx, speak } from '../../speech';
import { getState, reward, setState, toast } from '../../store';

export type FMode = 'menu' | 'match' | 'penalty' | 'freekick' | 'training' | 'slalom' | 'obstaculos' | 'tournament';
type Team = 'A' | 'B';
type P = { mesh: THREE.Group; pos: THREE.Vector3; vel: THREE.Vector3; team: Team; gk: boolean; home: THREE.Vector2; raz?: boolean; noTouch: number; phase: number; speed: number };

export const COMMENTS: Record<string, [string, string]> = {
  start: ['¡Empieza el partido!', 'Խաղը սկսվում է։'],
  razBall: ['Raz tiene el balón.', 'Գնդակը Ռազի մոտ է։'],
  pass: ['¡Qué buen pase!', 'Ի՜նչ լավ փոխանցում։'],
  goalA: ['¡Gooool! ¡Gol de Raz, el número siete!', 'Գո՜լ։ Գոլ խփեց Ռազը՝ յոթ համարը։'],
  goalMate: ['¡Gol del equipo de Raz!', 'Գոլ Ռազի թիմից։'],
  goalB: ['Gol del equipo rival.', 'Գոլ մրցակից թիմից։'],
  save: ['¡Paradón del portero!', 'Դարպասապահի հիանալի փրկում։'],
  out: ['El balón sale fuera.', 'Գնդակը դուրս է գալիս։'],
  post: ['¡Al palo! ¡Qué mala suerte!', 'Ձողին։ Ի՜նչ անհաջողություն։'],
  steal: ['¡Raz recupera el balón!', 'Ռազը վերադարձնում է գնդակը։'],
  lost: ['El rival roba el balón.', 'Մրցակիցը խլում է գնդակը։'],
  half: ['Quedan treinta segundos.', 'Մնաց երեսուն վայրկյան։'],
  end: ['¡Final del partido!', 'Խաղի ավարտ։'],
  blocked: ['¡La barrera bloquea el tiro!', 'Պատնեշը կասեցնում է հարվածը։'],
  wide: ['¡Fuera! El tiro va desviado.', 'Դուրս։ Հարվածը շեղվեց։'],
};
export const COACH: Record<string, [string, string]> = {
  corre: ['¡Corre más rápido!', 'Ավելի արա՛գ վազիր։'],
  pasa: ['¡Pasa el balón!', 'Փոխանցի՛ր գնդակը։'],
  tira: ['¡Tira a portería!', 'Հարվածի՛ր դարպասին։'],
  defiende: ['¡Defiende!', 'Պաշտպանվի՛ր։'],
  cabeza: ['¡Levanta la cabeza!', 'Բարձրացրո՛ւ գլուխդ։'],
  pierdas: ['¡No pierdas el balón!', 'Մի՛ կորցրու գնդակը։'],
  calienta: ['¡Calienta primero!', 'Սկզբում նախավարժա՛նք արա։'],
  bien: ['¡Bien hecho!', 'Ապրե՛ս։'],
  confia: ['¡Confía en ti mismo!', 'Վստահի՛ր ինքդ քեզ։'],
  sigue: ['¡Sigue jugando!', 'Շարունակի՛ր խաղալ։'],
  salta: ['¡Salta las vallas!', 'Ցատկի՛ր արգելքների վրայով։'],
  regatea: ['¡Regatea entre los conos!', 'Անցի՛ր կոների արանքով գնդակով։'],
};

const ROUNDS: [string, string][] = [['Cuartos de final', 'Քառորդ եզրափակիչ'], ['Semifinal', 'Կիսաեզրափակիչ'], ['Final', 'Եզրափակիչ']];

export class FootballLevel extends Level {
  id: string; nameEs: string; nameHy: string;
  W: number; Lh: number; GW = 3.6; GH = 2.4;
  ball = { pos: new THREE.Vector3(0, 0.11, 0), vel: new THREE.Vector3(), mesh: new THREE.Group(), owner: null as P | null, lastTeam: 'A' as Team };
  players: P[] = [];
  razP!: P;
  mode: FMode = 'menu';
  score = { A: 0, B: 0 };
  clock = 0; duration = 150; halfWarned = false;
  pause = 0; // freeze timer after goals/outs
  charge = 0; charging = false;
  msg: [string, string] | null = null; msgT = 0;
  coachMsg: [string, string] | null = null; coachT = 0;
  difficulty = 1; round = 0;
  // set pieces
  aim = new THREE.Vector2(0, 1.2); reticle!: THREE.Mesh; shots = 0; goalsInSet = 0; kickT = -1; shotTarget = new THREE.Vector3();
  wall: THREE.Group[] = [];
  // drills
  gates: { mesh: THREE.Object3D; pos: THREE.Vector2; done: boolean; jump?: boolean }[] = [];
  drillT = 0; drillStage = 0; drillObjs: THREE.Object3D[] = [];
  training = { step: 0, t: 0, cmd: '' as string, ok: false };
  crowd?: THREE.InstancedMesh; crowdBase: number[] = []; cheer = 0;
  idleT = 0;
  stadium: boolean;

  constructor(variant: 'estadio' | 'entrenamiento') {
    super();
    this.stadium = variant === 'estadio';
    this.id = variant;
    this.nameEs = this.stadium ? 'Estadio RAZ 7' : 'Base de entrenamiento';
    this.nameHy = this.stadium ? 'RAZ 7 մարզադաշտ' : 'Մարզաբազա';
    this.W = this.stadium ? 20 : 15; this.Lh = this.stadium ? 32 : 22;
    this.spawn.set(0, 0, 4); this.spawnYaw = Math.PI;
    this.camDist = 8;
  }

  build() {
    const s = this.scene, W = this.W, L = this.Lh;
    s.background = new THREE.Color(0x87b7e8);
    const tex = grassTexture('#3f9a3a', '#378a33', 12);
    const field = new THREE.Mesh(new THREE.PlaneGeometry(W * 2 + 8, L * 2 + 10), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
    field.rotation.x = -Math.PI / 2; field.receiveShadow = true; s.add(field);
    // lines
    const lm = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const line = (w: number, d: number, x: number, z: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lm); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02, z); s.add(m); };
    line(W * 2, 0.12, 0, -L); line(W * 2, 0.12, 0, L); line(0.12, L * 2, -W, 0); line(0.12, L * 2, W, 0); line(W * 2, 0.12, 0, 0);
    const circ = new THREE.Mesh(new THREE.RingGeometry(4.5, 4.62, 40), lm); circ.rotation.x = -Math.PI / 2; circ.position.y = 0.02; s.add(circ);
    for (const sgn of [-1, 1]) {
      line(16, 0.12, 0, sgn * (L - 9)); line(0.12, 9, -8, sgn * (L - 4.5)); line(0.12, 9, 8, sgn * (L - 4.5));
      line(8, 0.12, 0, sgn * (L - 3.5)); line(0.12, 3.5, -4, sgn * (L - 1.75)); line(0.12, 3.5, 4, sgn * (L - 1.75));
      const spot = new THREE.Mesh(new THREE.CircleGeometry(0.15, 10), lm); spot.rotation.x = -Math.PI / 2; spot.position.set(0, 0.02, sgn * (L - 7)); s.add(spot);
      this.goal(sgn);
    }
    // ball
    const bm = sphere(0.11, 0xffffff, 16);
    const patches = new THREE.Mesh(new THREE.IcosahedronGeometry(0.112, 0), new THREE.MeshStandardMaterial({ color: 0x111111, wireframe: true }));
    this.ball.mesh.add(bm, patches); s.add(this.ball.mesh);
    this.ball.mesh.userData = { es: 'el balón', hy: 'գնդակ' };
    // reticle for set pieces
    this.reticle = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.35, 24), new THREE.MeshBasicMaterial({ color: 0xff7a00, side: THREE.DoubleSide, depthTest: false }));
    this.reticle.renderOrder = 5; this.reticle.visible = false; s.add(this.reticle);

    if (this.stadium) this.buildStands(); else this.buildTrainingDecor();
    this.bounds = { x1: -W - 3, x2: W + 3, z1: -L - 3, z2: L + 3 };
    // scoreboard
    const sb = sign('RAZ 7  vs  RIVAL', 'RAZ 7 ընդդեմ մրցակցի', 10, 2, '#111', '#ff7a00');
    sb.position.set(0, this.stadium ? 14 : 5, -L - 6); s.add(sb);
    // coach on the sideline
    const c = makePerson(0x111111, 0x111111, 0xc68642, 0x555555); 
    c.position.set(W + 2, 0, 0); c.rotation.y = -Math.PI / 2; s.add(c);
    const cl = label('📋 Entrenador', '#ff7a00', 0.8); cl.position.set(W + 2, 2.6, 0); s.add(cl);
    this.addInteract({ pos: new THREE.Vector3(W + 1.5, 0, 0), r: 2.5, es: 'Hablar con el entrenador', hy: 'Խոսել մարզչի հետ', icon: '📋', enabled: () => this.mode === 'menu', use: () => bus.emit('panel', { type: 'football', level: this }) });
    this.addInteract({ pos: new THREE.Vector3(0, 0, L + 2.5), r: 2.5, es: 'Salir del campo', hy: 'Դուրս գալ դաշտից', icon: '🚪', enabled: () => this.mode === 'menu', use: () => this.exit() });
    const ex = sign('Salida', 'Ելք', 2, 0.5, '#0a7d2c', '#fff'); ex.position.set(0, 2.5, L + 3); s.add(ex);
    this.mode = 'menu';
    setTimeout(() => bus.emit('panel', { type: 'football', level: this }), 300);
    if (this.stadium) crowdAmbience(true, 0.03);
  }

  private goal(sgn: number) {
    const s = this.scene, L = this.Lh, GW = this.GW, GH = this.GH;
    const g = new THREE.Group();
    const post = mat(0xffffff, { rough: 0.3 });
    g.add(box(0.12, GH, 0.12, post, -GW, GH / 2, 0), box(0.12, GH, 0.12, post, GW, GH / 2, 0), box(GW * 2 + 0.12, 0.12, 0.12, post, 0, GH, 0));
    const net = new THREE.MeshStandardMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.5 });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(GW * 2, GH, 14, 8), net); back.position.set(0, GH / 2, sgn * 2); g.add(back);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(GW * 2, 2, 14, 6), net); top.rotation.x = Math.PI / 2; top.position.set(0, GH, sgn * 1); g.add(top);
    for (const x of [-GW, GW]) { const sd = new THREE.Mesh(new THREE.PlaneGeometry(2, GH, 6, 8), net); sd.rotation.y = Math.PI / 2; sd.position.set(x, GH / 2, sgn * 1); g.add(sd); }
    g.position.z = sgn * L; s.add(g);
    g.userData = { es: 'la portería', hy: 'դարպաս' };
  }

  private buildStands() {
    const s = this.scene, W = this.W, L = this.Lh;
    const standMat = mat(0x2b2d31);
    const rows = 6;
    const q = getState().settings.quality;
    const per = q === 'low' ? 1.6 : 1.0;
    const positions: THREE.Vector3[] = [];
    for (let r = 0; r < rows; r++) {
      const off = 6 + r * 1.2, y = 0.6 + r * 0.9;
      s.add(box(W * 2 + 16, 0.9, 1.2, standMat, 0, y - 0.45, -L - off, false)); s.add(box(W * 2 + 16, 0.9, 1.2, standMat, 0, y - 0.45, L + off, false));
      s.add(box(1.2, 0.9, L * 2 + 12, standMat, -W - off, y - 0.45, 0, false)); s.add(box(1.2, 0.9, L * 2 + 12, standMat, W + off, y - 0.45, 0, false));
      for (let x = -W - 6; x < W + 6; x += per) { positions.push(new THREE.Vector3(x, y + 0.3, -L - off), new THREE.Vector3(x, y + 0.3, L + off)); }
      for (let z = -L - 4; z < L + 4; z += per) { positions.push(new THREE.Vector3(-W - off, y + 0.3, z), new THREE.Vector3(W + off, y + 0.3, z)); }
    }
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.7, 0.35), new THREE.MeshLambertMaterial(), positions.length);
    const m = new THREE.Matrix4(); const col = new THREE.Color();
    const cols = [0xff6a00, 0xff8c1a, 0x111111, 0xffffff, 0xff6a00, 0x1d4ed8, 0xffd166];
    positions.forEach((p, i) => { m.setPosition(p); inst.setMatrixAt(i, m); inst.setColorAt(i, col.set(cols[i % cols.length])); this.crowdBase.push(p.y); });
    this.crowd = inst; s.add(inst);
    this.crowd.userData.positions = positions;
    // roof & lights
    for (const [x, z] of [[-W - 12, -L - 12], [W + 12, -L - 12], [-W - 12, L + 12], [W + 12, L + 12]]) {
      const t = cyl(0.4, 0.5, 26, 0x555555, 6); t.position.set(x, 13, z); s.add(t);
      s.add(box(4, 2, 0.5, new THREE.MeshBasicMaterial({ color: 0xffffee }), x, 26, z));
    }
    const banner = sign('¡VAMOS RAZ 7!', '¡Առաջ, RAZ 7։', 14, 1.6, '#ff6a00', '#111'); banner.position.set(-W - 5.9, 2, 0); banner.rotation.y = Math.PI / 2; s.add(banner);
    const banner2 = sign('TU CIUDAD. TU EQUIPO.', 'Քո քաղաքը։ Քո թիմը։', 14, 1.6, '#111', '#ff7a00'); banner2.position.set(W + 5.9, 2, 0); banner2.rotation.y = -Math.PI / 2; s.add(banner2);
    // ad boards
    s.add(box(W * 2 + 8, 0.9, 0.2, 0x111111, 0, 0.45, -L - 4.5), box(W * 2 + 8, 0.9, 0.2, 0x111111, 0, 0.45, L + 4.5));
  }

  private buildTrainingDecor() {
    const s = this.scene, W = this.W, L = this.Lh;
    s.background = new THREE.Color(0x9ccbf0);
    for (let x = -W - 5; x <= W + 5; x += 3) { s.add(box(0.1, 3, 0.1, 0x777777, x, 1.5, -L - 5), box(0.1, 3, 0.1, 0x777777, x, 1.5, L + 5)); }
    s.add(box(W * 2 + 10, 3, 0.05, mat(0x999999, { transparent: true, opacity: 0.3 }), 0, 1.5, -L - 5));
    for (let i = 0; i < 8; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.6, 8), mat(0xff7a00)); c.position.set(W + 1.5, 0.3, -6 + i * 1.5); s.add(c); }
    const b = sign('Base de entrenamiento RAZ 7', 'RAZ 7 մարզաբազա', 12, 1.6); b.position.set(0, 4, -L - 5.1); s.add(b);
  }

  // ---------------------------------------------------------------- setup
  clearPlayers() {
    for (const p of this.players) if (!p.raz) this.scene.remove(p.mesh);
    this.players = [];
    for (const o of this.drillObjs) this.scene.remove(o);
    this.drillObjs = []; this.gates = []; this.wall = [];
    this.colliders = this.colliders.filter((c) => !(c as any).drill);
  }

  private addPlayer(team: Team, gk: boolean, hx: number, hz: number) {
    const shirt = team === 'A' ? (gk ? 0x39ff14 : 0xff6a00) : (gk ? 0xffd166 : [0x1d4ed8, 0xc62828, 0x6a1b9a][this.round % 3]);
    const mesh = makePerson(shirt, team === 'A' ? 0x111111 : 0xffffff, [0xe0ac69, 0xc68642, 0x8d5524, 0xf1c27d][this.players.length % 4], 0x1b120c, { shorts: true });
    mesh.position.set(hx, 0, hz); this.scene.add(mesh);
    mesh.userData.es = gk ? 'el portero' : team === 'A' ? 'el compañero' : 'el rival';
    mesh.userData.hy = gk ? 'դարպասապահ' : team === 'A' ? 'թիմակից' : 'մրցակից';
    const p: P = { mesh, pos: mesh.position, vel: new THREE.Vector3(), team, gk, home: new THREE.Vector2(hx, hz), noTouch: 0, phase: Math.random() * 6, speed: (gk ? 5 : 5.6) * (team === 'B' ? 0.8 + this.difficulty * 0.12 : 1) };
    this.players.push(p);
    return p;
  }

  start(mode: FMode, round = 0) {
    this.clearPlayers();
    this.mode = mode; this.round = round;
    this.difficulty = mode === 'tournament' ? 1 + round * 0.6 : 1;
    this.score = { A: 0, B: 0 }; this.clock = 0; this.halfWarned = false; this.pause = 0;
    this.shots = 0; this.goalsInSet = 0; this.kickT = -1; this.reticle.visible = false;
    this.engine.frozen = false;
    const L = this.Lh, W = this.W;
    this.razP = { mesh: this.engine.raz.root as THREE.Group, pos: this.engine.pos, vel: this.engine.vel, team: 'A', gk: false, home: new THREE.Vector2(0, 6), raz: true, noTouch: 0, phase: 0, speed: 8 };
    this.players.push(this.razP);
    this.ball.owner = null; this.ball.vel.set(0, 0, 0);
    if (mode === 'match' || mode === 'tournament') {
      this.addPlayer('A', true, 0, L - 0.8);
      this.addPlayer('A', false, -W * 0.5, L * 0.35);
      this.addPlayer('A', false, W * 0.5, -L * 0.1);
      this.addPlayer('B', true, 0, -L + 0.8);
      this.addPlayer('B', false, -W * 0.3, -L * 0.15);
      this.addPlayer('B', false, W * 0.35, -L * 0.3);
      this.addPlayer('B', false, 0, -L * 0.55);
      if (this.difficulty > 1.5) this.addPlayer('B', false, -W * 0.45, -L * 0.45);
      this.kickoff('A');
      this.say(COMMENTS.start); sfx('whistle');
      if (mode === 'tournament') toast(`Torneo RAZ 7 — ${ROUNDS[round][0]}`, `RAZ 7 մրցաշար — ${ROUNDS[round][1]}`, 'medal');
    } else if (mode === 'penalty' || mode === 'freekick') {
      this.addPlayer('B', true, 0, -L + 0.3);
      this.setPiece();
    } else if (mode === 'training') {
      this.addPlayer('A', false, -6, -4);
      this.addPlayer('B', true, 0, -L + 0.8);
      this.training = { step: 0, t: 0, cmd: '', ok: false };
      this.placeBall(0, 2);
      this.nextTrainingCmd();
    } else if (mode === 'slalom') {
      this.addPlayer('B', true, 0, -L + 0.8);
      this.buildSlalom();
    } else if (mode === 'obstaculos') {
      this.addPlayer('B', true, 0, -L + 0.8);
      this.buildObstacles();
    }
    this.publish();
  }

  kickoff(team: Team) {
    for (const p of this.players) {
      if (p.raz) { this.engine.pos.set(team === 'A' ? 0 : 0, 0, team === 'A' ? 1.2 : 6); this.engine.vel.set(0, 0, 0); this.engine.facing = Math.PI; continue; }
      p.pos.set(p.home.x, 0, p.home.y); p.vel.set(0, 0, 0);
    }
    if (team === 'B') { const f = this.players.find((p) => p.team === 'B' && !p.gk)!; f.pos.set(0, 0, -1.2); }
    this.placeBall(0, 0);
    this.engine.camYaw = 0;
  }

  placeBall(x: number, z: number) { this.ball.pos.set(x, 0.11, z); this.ball.vel.set(0, 0, 0); this.ball.owner = null; }

  // ---------------------------------------------------------------- set pieces
  setPiece() {
    const L = this.Lh;
    this.wall.forEach((w) => this.scene.remove(w)); this.wall = [];
    const e = this.engine; e.frozen = true;
    let bx = 0, bz = -L + 7;
    if (this.mode === 'freekick') {
      bx = rand(-8, 8); bz = -L + rand(17, 22);
      const dir = new THREE.Vector2(0 - bx, -L - bz).normalize();
      const wc = new THREE.Vector2(bx, bz).addScaledVector(dir, 9);
      const perp = new THREE.Vector2(-dir.y, dir.x);
      for (let i = -1; i <= 1; i++) {
        const m = makePerson(0x1d4ed8, 0xffffff, 0xc68642, 0x1b120c, { shorts: true }); m.position.set(wc.x + perp.x * i * 0.6, 0, wc.y + perp.y * i * 0.6);
        m.rotation.y = Math.atan2(-dir.x, -dir.y); this.scene.add(m); this.wall.push(m); this.drillObjs.push(m);
      }
    }
    this.placeBall(bx, bz);
    const back = new THREE.Vector2(bx - 0, bz + L).normalize(); // away from goal
    e.pos.set(bx + back.x * 1.4, 0, bz + back.y * 1.4);
    e.facing = Math.atan2(-back.x, -back.y);
    e.camYaw = Math.atan2(back.x, back.y); e.camPitch = 0.18;
    this.aim.set(rand(-1, 1), 1.0);
    this.reticle.visible = true;
    this.charge = 0; this.charging = false; this.kickT = -1;
    const gk = this.players.find((p) => p.gk)!; gk.pos.set(0, 0, -L + 0.4); gk.vel.set(0, 0, 0);
  }

  private shootSetPiece() {
    const L = this.Lh; const e = this.engine;
    const power = this.charge;
    const noise = power > 0.9 ? (power - 0.9) * 10 : 0;
    const tx = this.aim.x + rand(-0.3, 0.3) * (0.5 + noise), ty = this.aim.y + rand(-0.1, 0.4) * (0.3 + noise * 2);
    this.shotTarget.set(tx, ty, -L - 0.5);
    const from = this.ball.pos.clone();
    const dist = Math.hypot(tx - from.x, -L - from.z);
    const speed = 14 + power * 18;
    const T = dist / speed;
    const g = 9.8;
    const vy = (ty - from.y + 0.5 * g * T * T) / T;
    this.ball.vel.set((tx - from.x) / T, vy, (-L - 0.5 - from.z) / T);
    this.ball.lastTeam = 'A';
    e.raz.kick(); sfx('kick');
    this.kickT = 0; this.shots++;
    // keeper dives
    const gk = this.players.find((p) => p.gk)!;
    const guess = Math.random() < 0.35 + this.difficulty * 0.1 ? tx : rand(-this.GW, this.GW);
    (gk as any).dive = clamp(guess, -this.GW + 0.3, this.GW - 0.3);
    this.reticle.visible = false;
  }

  // ---------------------------------------------------------------- drills
  private cone(x: number, z: number, color = 0xff7a00) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 10), mat(color)); c.position.set(x, 0.35, z); c.castShadow = true; this.scene.add(c); this.drillObjs.push(c);
    return c;
  }
  private buildSlalom() {
    const L = this.Lh;
    const zs = [-4, -8, -12, -16, -20 + (L > 25 ? -2 : 4)];
    zs.forEach((z, i) => {
      const x = i % 2 ? 2.2 : -2.2;
      this.cone(x + (i % 2 ? 1.2 : -1.2), z, 0xffffff); this.cone(x, z);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.06, 6, 20), new THREE.MeshBasicMaterial({ color: 0x39ff14 }));
      ring.rotation.x = Math.PI / 2; ring.position.set(x + (i % 2 ? 0.6 : -0.6), 0.05, z); this.scene.add(ring); this.drillObjs.push(ring);
      this.gates.push({ mesh: ring, pos: new THREE.Vector2(x + (i % 2 ? 0.6 : -0.6), z), done: false });
    });
    this.engine.pos.set(0, 0, 1.5); this.engine.facing = Math.PI; this.engine.camYaw = 0;
    this.placeBall(0, 0.5);
    this.drillT = 0; this.drillStage = 0;
    this.coach(COACH.regatea);
  }
  private buildObstacles() {
    const zs = [-3, -7, -11];
    for (const z of zs) {
      const h = new THREE.Group();
      h.add(box(3, 0.08, 0.08, 0xff6a00, 0, 0.6, 0), box(0.08, 0.6, 0.08, 0xffffff, -1.5, 0.3, 0), box(0.08, 0.6, 0.08, 0xffffff, 1.5, 0.3, 0));
      h.position.set(0, 0, z); this.scene.add(h); this.drillObjs.push(h);
      const c = { x1: -1.5, x2: 1.5, z1: z - 0.1, z2: z + 0.1, h: 0.65 } as any; c.drill = true; this.colliders.push(c);
      // side barriers so you have to jump
      for (const sx of [-1, 1]) { const b = box(6, 1.2, 0.2, 0x555555, sx * 4.5, 0.6, z); this.scene.add(b); this.drillObjs.push(b); const cc = { x1: sx * 4.5 - 3, x2: sx * 4.5 + 3, z1: z - 0.15, z2: z + 0.15, h: 3 } as any; cc.drill = true; this.colliders.push(cc); }
      this.gates.push({ mesh: h, pos: new THREE.Vector2(0, z - 0.5), done: false, jump: true });
    }
    [[-2.5, -14], [2.5, -16.5]].forEach(([x, z]) => {
      this.cone(x, z);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 20), new THREE.MeshBasicMaterial({ color: 0x39ff14 }));
      ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.05, z); this.scene.add(ring); this.drillObjs.push(ring);
      this.gates.push({ mesh: ring, pos: new THREE.Vector2(x, z), done: false });
    });
    this.engine.pos.set(0, 0, 1.5); this.engine.facing = Math.PI; this.engine.camYaw = 0;
    this.placeBall(0, -this.Lh + 14);
    this.ball.mesh.visible = false;
    this.drillT = 0; this.drillStage = 0;
    this.coach(COACH.salta);
  }

  private nextTrainingCmd() {
    const seq = ['calienta', 'corre', 'pasa', 'tira', 'cabeza', 'tira'];
    const t = this.training;
    if (t.step >= seq.length) {
      this.coach(COACH.bien); sfx('win');
      reward(40, 50, ['Entrenamiento completado', 'Մարզումն ավարտված է']);
      gameEvent({ t: 'drill', id: 'training' });
      this.endToMenu('training');
      return;
    }
    t.cmd = seq[t.step]; t.t = 0; t.ok = false;
    this.coach(COACH[t.cmd]);
    // markers for warm-up / sprint
    if (t.cmd === 'calienta') {
      for (const [x, z] of [[-6, -6], [6, -6], [6, 6]]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 6, 20), new THREE.MeshBasicMaterial({ color: 0x39ff14 }));
        ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.05, z); this.scene.add(ring); this.drillObjs.push(ring);
        this.gates.push({ mesh: ring, pos: new THREE.Vector2(x, z), done: false });
      }
    }
    if (t.cmd === 'corre') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.1, 6, 20), new THREE.MeshBasicMaterial({ color: 0xff7a00 }));
      ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.05, -this.Lh + 4); this.scene.add(ring); this.drillObjs.push(ring);
      this.gates.push({ mesh: ring, pos: new THREE.Vector2(0, -this.Lh + 4), done: false });
    }
    if (t.cmd === 'pasa' || t.cmd === 'tira' || t.cmd === 'cabeza') { if (!this.ball.owner || !this.ball.owner.raz) this.placeBall(this.engine.pos.x, this.engine.pos.z - 1.2); }
  }

  private trainingUpdate(dt: number) {
    const t = this.training; t.t += dt;
    const e = this.engine;
    if (t.cmd === 'pasa' && t.ok) { t.cmd = 'wait'; t.step++; this.coach(COACH.bien); sfx('coin'); setTimeout(() => this.mode === 'training' && this.nextTrainingCmd(), 1800); }
    if (t.cmd === 'pasa' && !this.ball.owner && this.ball.vel.length() < 0.3 && e.pos.distanceTo(this.ball.pos) > 6) this.placeBall(e.pos.x, e.pos.z - 1.2);
    if (t.cmd === 'calienta' || t.cmd === 'corre') {
      for (const g of this.gates) if (!g.done && Math.hypot(e.pos.x - g.pos.x, e.pos.z - g.pos.y) < 1.4) { g.done = true; this.scene.remove(g.mesh); sfx('pop'); }
      const limit = t.cmd === 'corre' ? 9 : 40;
      if (this.gates.length && this.gates.every((g) => g.done)) { this.gates = []; this.coach(COACH.bien); sfx('coin'); t.step++; setTimeout(() => this.mode === 'training' && this.nextTrainingCmd(), 1500); t.cmd = 'wait'; }
      else if (t.t > limit) { this.gates.forEach((g) => this.scene.remove(g.mesh)); this.gates = []; this.coach(COACH.corre); t.cmd = 'wait'; setTimeout(() => this.mode === 'training' && this.nextTrainingCmd(), 1500); }
    }
  }

  private checkDrills(dt: number) {
    const e = this.engine;
    if (this.mode !== 'slalom' && this.mode !== 'obstaculos') return;
    this.drillT += dt;
    if (this.drillStage === 0) {
      const next = this.gates.find((g) => !g.done);
      if (next) {
        const close = Math.hypot(e.pos.x - next.pos.x, e.pos.z - next.pos.y) < 1.2;
        const ballOk = this.mode === 'obstaculos' || this.ball.owner?.raz;
        const passedJump = next.jump && e.pos.z < next.pos.y + 0.2;
        if ((close && ballOk && !next.jump) || passedJump) { next.done = true; (next.mesh as any).material?.color?.set?.(0x555555); sfx('pop'); }
      } else {
        this.drillStage = 1; this.coach(COACH.tira);
        if (this.mode === 'obstaculos') { this.ball.mesh.visible = true; this.placeBall(e.pos.x, e.pos.z - 1.2); }
      }
    }
  }

  // ---------------------------------------------------------------- input
  action(a: string, down: boolean): boolean {
    if (this.mode === 'menu') return false;
    if (this.mode === 'obstaculos' && this.drillStage === 0 && a === 'jump') return false;
    const isShoot = a === 'shoot' || a === 'jump';
    if (this.mode === 'penalty' || this.mode === 'freekick') {
      if (isShoot && this.kickT < 0 && this.pause <= 0) {
        if (down) { this.charging = true; this.charge = 0; }
        else if (this.charging) { this.charging = false; this.shootSetPiece(); }
      }
      return true;
    }
    if (a === 'use') return false;
    if (isShoot) {
      if (down) { this.charging = true; this.charge = 0; }
      else if (this.charging) { this.charging = false; if (this.ball.owner?.raz || this.ballNearRaz()) this.kick(this.razP, this.charge); this.charge = 0; }
      return true;
    }
    if (a === 'pass' && down) {
      if (this.ball.owner?.raz || this.ballNearRaz()) this.pass(this.razP);
      else if (this.ball.owner && this.ball.owner.team === 'A' && !this.ball.owner.gk) { this.say(['¡Pásame el balón!', 'Փոխանցի՛ր ինձ գնդակը։']); this.pass(this.ball.owner, this.razP); }
      else if (this.ball.owner && this.ball.owner.team === 'B' && this.ball.owner.pos.distanceTo(this.engine.pos) < 2.2) {
        if (Math.random() < 0.65) { this.ball.owner.noTouch = 0.8; this.ball.owner = this.razP; this.say(COMMENTS.steal); sfx('kick'); }
        else this.razP.noTouch = 0.5;
      }
      return true;
    }
    return false;
  }

  ballNearRaz() { return this.ball.pos.distanceTo(new THREE.Vector3(this.engine.pos.x, 0.11, this.engine.pos.z)) < 1.4 && this.ball.pos.y < 1; }

  kick(p: P, charge: number) {
    const dir = this.facingOf(p);
    // aim assist towards the goal when roughly facing it
    const goalZ = p.team === 'A' ? -this.Lh : this.Lh;
    const toGoal = new THREE.Vector2(clamp(p.pos.x * 0.3, -2.8, 2.8) - p.pos.x, goalZ - p.pos.z);
    const dist = toGoal.length(); toGoal.normalize();
    const d2 = new THREE.Vector2(dir.x, dir.z);
    if (d2.dot(toGoal) > 0.75 && dist < 30) { d2.lerp(toGoal, 0.6).normalize(); }
    const power = 11 + charge * 17;
    this.ball.owner = null;
    this.ball.vel.set(d2.x * power, 1.5 + charge * 4.5, d2.y * power);
    this.ball.lastTeam = p.team;
    p.noTouch = 0.35;
    if (p.raz) { this.engine.raz.kick(); if (this.mode === 'training' && (this.training.cmd === 'tira' || this.training.cmd === 'cabeza')) (this.training as any).shot = true; }
    sfx('kick');
  }

  pass(p: P, to?: P) {
    const dir = this.facingOf(p);
    let best: P | null = to ?? null, bs = -Infinity;
    if (!best) for (const q of this.players) {
      if (q === p || q.team !== p.team || q.gk) continue;
      const v = new THREE.Vector3().subVectors(q.pos, p.pos); const d = v.length(); v.normalize();
      const sc = v.x * dir.x + v.z * dir.z - d * 0.01;
      if (sc > bs) { bs = sc; best = q; }
    }
    if (!best) { this.kick(p, 0.2); return; }
    const target = best.pos.clone().addScaledVector(best.vel, 0.4);
    const v = new THREE.Vector3().subVectors(target, this.ball.pos); v.y = 0;
    const d = v.length(); v.normalize();
    const sp = clamp(d * 1.4 + 6, 8, 18);
    this.ball.owner = null; this.ball.vel.set(v.x * sp, 0.8, v.z * sp); this.ball.lastTeam = p.team; p.noTouch = 0.35;
    if (p.raz) { this.engine.raz.kick(); if (this.mode === 'training' && this.training.cmd === 'pasa') { this.training.ok = true; } }
    sfx('kick');
    if (p.raz && this.mode !== 'training') this.say(COMMENTS.pass);
  }

  facingOf(p: P) {
    if (p.raz) return new THREE.Vector3(Math.sin(this.engine.facing), 0, Math.cos(this.engine.facing));
    if (p.vel.lengthSq() > 0.01) return p.vel.clone().setY(0).normalize();
    return new THREE.Vector3(0, 0, p.team === 'A' ? -1 : 1);
  }

  // ---------------------------------------------------------------- loop
  update(dt: number) {
    const e = this.engine;
    if (this.msgT > 0) this.msgT -= dt; if (this.coachT > 0) this.coachT -= dt;
    if (this.charging) this.charge = Math.min(1, this.charge + dt * 1.1);
    this.engine.raz.dribble = !!this.ball.owner?.raz;
    this.updateCrowd(dt);
    if (this.mode === 'menu') { this.ballPhysics(dt); this.publish(); return; }
    if (this.pause > 0) { this.pause -= dt; this.ballPhysics(dt); this.animatePlayers(dt); this.publish(); return; }

    if (this.mode === 'penalty' || this.mode === 'freekick') { this.setPieceUpdate(dt); this.publish(); return; }
    if (this.mode === 'match' || this.mode === 'tournament') {
      this.clock += dt;
      if (!this.halfWarned && this.duration - this.clock < 30) { this.halfWarned = true; this.say(COMMENTS.half); }
      if (this.clock >= this.duration) { this.finishMatch(); return; }
    }
    if (this.mode === 'training') this.trainingUpdate(dt);
    this.checkDrills(dt);
    for (const p of this.players) p.noTouch = Math.max(0, p.noTouch - dt);
    this.ai(dt);
    this.possession(dt);
    this.ballPhysics(dt);
    this.animatePlayers(dt);
    // coach encouragement
    if (e.speed < 0.5) this.idleT += dt; else this.idleT = 0;
    if (this.idleT > 6 && this.mode !== 'training') { this.idleT = 0; this.coach(COACH.corre); }
    this.publish();
  }

  private setPieceUpdate(dt: number) {
    const e = this.engine; const L = this.Lh;
    const inp = e.moveInput();
    if (this.kickT < 0) {
      this.aim.x = clamp(this.aim.x + inp.x * dt * 4, -this.GW - 0.6, this.GW + 0.6);
      this.aim.y = clamp(this.aim.y + inp.y * dt * 3, 0.2, this.GH + 0.6);
      this.reticle.position.set(this.aim.x, this.aim.y, -L + 0.05);
      this.reticle.visible = true;
      e.speed = 0;
      return;
    }
    this.kickT += dt;
    const gk = this.players.find((p) => p.gk)!;
    const dive = (gk as any).dive as number;
    if (dive !== undefined && this.kickT > 0.15) {
      gk.pos.x += clamp(dive - gk.pos.x, -dt * 7, dt * 7);
      gk.mesh.rotation.z = clamp((dive - gk.pos.x) * -0.6 + (dive > 0 ? -1 : 1) * Math.min(1, this.kickT * 2) * 0.9, -1.2, 1.2);
    }
    const prevZ = this.ball.pos.z;
    this.ballPhysics(dt, true);
    // wall block
    for (const w of this.wall) {
      if (Math.abs(this.ball.pos.z - w.position.z) < 0.35 && Math.abs(this.ball.pos.x - w.position.x) < 0.45 && this.ball.pos.y < 2.0) {
        this.ball.vel.multiplyScalar(-0.3); this.say(COMMENTS.blocked); this.endShot(false); return;
      }
    }
    // keeper save
    if (Math.abs(this.ball.pos.z - gk.pos.z) < 0.6 && Math.abs(this.ball.pos.x - gk.pos.x) < 1.25 && this.ball.pos.y < 2.3) {
      const speed = this.ball.vel.length();
      const pSave = clamp(0.55 + this.difficulty * 0.1 - (speed - 18) * 0.03 - Math.abs(this.ball.pos.x - gk.pos.x) * 0.2, 0.15, 0.9);
      if (Math.random() < pSave) { this.ball.vel.set(rand(-4, 4), 2, 6); this.say(COMMENTS.save); this.endShot(false); return; }
    }
    if (prevZ > -L && this.ball.pos.z <= -L) {
      const inGoal = Math.abs(this.ball.pos.x) < this.GW - 0.1 && this.ball.pos.y < this.GH - 0.1;
      if (inGoal) { this.ball.vel.multiplyScalar(0.25); this.goalScored('A', this.mode === 'penalty' ? 'penalty' : 'freekick'); this.endShot(true); }
      else if (Math.abs(this.ball.pos.x) < this.GW + 0.2 && this.ball.pos.y < this.GH + 0.2) { this.ball.vel.z *= -0.5; this.say(COMMENTS.post); this.endShot(false); }
      else { this.say(COMMENTS.wide); this.endShot(false); }
    }
    if (this.kickT > 3) this.endShot(false);
  }

  private endShot(goal: boolean) {
    if (this.kickT < 0) return;
    this.kickT = -1;
    if (goal) this.goalsInSet++;
    else this.coach(COACH.confia);
    this.pause = 1.8;
    const total = 5;
    setTimeout(() => {
      if (this.mode !== 'penalty' && this.mode !== 'freekick') return;
      if (this.shots >= total) {
        const won = this.goalsInSet >= 3;
        toast(`Has marcado ${this.goalsInSet} de ${total}.`, `Խփեցիր ${total}-ից ${this.goalsInSet}-ը։`, won ? 'medal' : 'info');
        if (won) { reward(25 + this.goalsInSet * 5, 40, ['¡Muy bien!', 'Շատ լավ է։']); }
        else reward(5, 10);
        this.endToMenu(this.mode);
      } else this.setPiece();
    }, 1700);
  }

  private possession(dt: number) {
    const b = this.ball;
    if (b.owner) {
      const o = b.owner;
      const f = this.facingOf(o);
      const target = o.pos.clone().addScaledVector(f, 0.65); target.y = 0.11;
      b.pos.lerp(target, Math.min(1, dt * 14));
      b.vel.copy(o.vel).setY(0);
      // steal attempts
      for (const p of this.players) {
        if (p.team === o.team || p.noTouch > 0) continue;
        const d = Math.hypot(p.pos.x - b.pos.x, p.pos.z - b.pos.z);
        if (d < 0.85) {
          const rate = p.raz ? 3.5 : 0.7 * this.difficulty;
          if (Math.random() < rate * dt) {
            o.noTouch = 0.7; b.owner = p; b.lastTeam = p.team;
            if (p.raz) this.say(COMMENTS.steal); else if (o.raz) { this.say(COMMENTS.lost); this.coach(COACH.pierdas); }
          }
        }
      }
      return;
    }
    if (b.pos.y > 0.9) return;
    let best: P | null = null, bd = 0.9;
    for (const p of this.players) {
      if (p.noTouch > 0) continue;
      const d = Math.hypot(p.pos.x - b.pos.x, p.pos.z - b.pos.z);
      if (d < bd) { bd = d; best = p; }
    }
    if (best) {
      if (best.gk && best.team === 'A' && b.lastTeam === 'A' && this.mode !== 'match' && this.mode !== 'tournament') return;
      b.owner = best; b.lastTeam = best.team;
      if (best.raz && this.mode !== 'slalom' && this.mode !== 'obstaculos' && this.mode !== 'training') this.say(COMMENTS.razBall);
      if (best.gk) { (best as any).holdT = 1.0; }
    }
  }

  private ballPhysics(dt: number, free = false) {
    const b = this.ball; const L = this.Lh;
    if (b.owner && !free) { b.mesh.position.copy(b.pos); b.mesh.rotation.x -= b.vel.z * dt * 8; b.mesh.rotation.z += b.vel.x * dt * 8; return; }
    const prev = b.pos.clone();
    b.vel.y -= 9.8 * dt;
    b.pos.addScaledVector(b.vel, dt);
    if (b.pos.y < 0.11) {
      b.pos.y = 0.11;
      if (b.vel.y < -1.5) { b.vel.y = -b.vel.y * 0.5; } else b.vel.y = 0;
      const fr = Math.exp(-1.1 * dt); b.vel.x *= fr; b.vel.z *= fr;
    } else { b.vel.x *= Math.exp(-0.05 * dt); b.vel.z *= Math.exp(-0.05 * dt); }
    b.mesh.position.copy(b.pos);
    b.mesh.rotation.x -= b.vel.z * dt * 8; b.mesh.rotation.z += b.vel.x * dt * 8;
    if (free || this.mode === 'menu') { this.netCatch(); if (this.mode === 'menu') this.bounceWalls(); return; }
    // goal line crossing
    for (const sgn of [-1, 1]) {
      const line = sgn * L;
      const crossed = sgn < 0 ? prev.z > line && b.pos.z <= line : prev.z < line && b.pos.z >= line;
      if (!crossed) continue;
      const inGoal = Math.abs(b.pos.x) < this.GW - 0.1 && b.pos.y < this.GH - 0.1;
      if (inGoal) { this.goalScored(sgn < 0 ? 'A' : 'B', this.mode === 'slalom' || this.mode === 'obstaculos' ? this.mode : this.mode === 'training' ? 'training' : 'match'); return; }
      if (Math.abs(b.pos.x) < this.GW + 0.2 && b.pos.y < this.GH + 0.2) { b.vel.z *= -0.5; b.pos.z = line - sgn * 0.2; this.say(COMMENTS.post); sfx('kick'); return; }
      this.outOfPlay(sgn); return;
    }
    if (Math.abs(b.pos.x) > this.W + 0.2) this.outOfPlay(0);
    this.netCatch();
  }

  private netCatch() {
    const b = this.ball, L = this.Lh;
    if (Math.abs(b.pos.z) > L && Math.abs(b.pos.z) < L + 2.2 && Math.abs(b.pos.x) < this.GW) {
      if (Math.abs(b.pos.z) > L + 1.9) { b.vel.z *= -0.2; b.pos.z = Math.sign(b.pos.z) * (L + 1.9); }
      if (b.pos.y > this.GH) { b.vel.y = -Math.abs(b.vel.y) * 0.2; }
      b.vel.multiplyScalar(0.96);
    }
  }
  private bounceWalls() {
    const b = this.ball;
    if (Math.abs(b.pos.x) > this.W + 2.5) { b.vel.x *= -0.6; b.pos.x = Math.sign(b.pos.x) * (this.W + 2.5); }
    if (Math.abs(b.pos.z) > this.Lh + 2.5) { b.vel.z *= -0.6; b.pos.z = Math.sign(b.pos.z) * (this.Lh + 2.5); }
  }

  private outOfPlay(goalSide: number) {
    const b = this.ball;
    if (this.mode === 'slalom' || this.mode === 'obstaculos' || this.mode === 'training') {
      this.say(COMMENTS.wide); this.coach(COACH.confia);
      if (this.drillStage === 1 || this.mode === 'training') { this.placeBall(this.engine.pos.x, this.engine.pos.z - 1.2); (this.training as any).shot = false; }
      else this.placeBall(this.engine.pos.x, this.engine.pos.z - 1);
      return;
    }
    this.say(COMMENTS.out);
    const restartTeam: Team = b.lastTeam === 'A' ? 'B' : 'A';
    this.pause = 1.2;
    if (goalSide !== 0) {
      // goal kick or corner (simplified: defending keeper restarts / corner for attackers)
      const defending: Team = goalSide < 0 ? 'B' : 'A';
      if (restartTeam === defending) { const gk = this.players.find((p) => p.gk && p.team === defending)!; this.placeBall(gk.pos.x, gk.pos.z + (defending === 'B' ? 1 : -1)); b.owner = gk; (gk as any).holdT = 1.2; }
      else { const cx = Math.sign(b.pos.x || 1) * (this.W - 0.5); this.placeBall(cx, goalSide * (this.Lh - 0.5)); this.giveTo(restartTeam); this.say(['Córner para el equipo de Raz.', 'Անկյունային՝ Ռազի թիմի օգտին։']); }
    } else {
      this.placeBall(Math.sign(b.pos.x) * (this.W - 0.4), clamp(b.pos.z, -this.Lh + 1, this.Lh - 1));
      this.giveTo(restartTeam);
    }
  }

  private giveTo(team: Team) {
    let best: P | null = null, bd = Infinity;
    for (const p of this.players) if (p.team === team && !p.gk) { const d = p.pos.distanceTo(this.ball.pos); if (d < bd) { bd = d; best = p; } }
    if (best) { if (!best.raz) best.pos.set(this.ball.pos.x, 0, this.ball.pos.z); this.ball.owner = best; }
  }

  private goalScored(team: Team, mode: string) {
    const b = this.ball;
    if (this.mode === 'slalom' || this.mode === 'obstaculos') {
      if (this.drillStage !== 1) { this.placeBall(this.engine.pos.x, this.engine.pos.z - 1); return; }
      const limit = this.mode === 'slalom' ? 40 : 35;
      const ok = this.drillT <= limit;
      this.score.A++; sfx('goal'); this.cheer = 2; this.engine.raz.celebrate();
      if (ok) {
        this.coach(COACH.bien);
        const rec = getState().records['drill-' + this.mode];
        if (!rec || this.drillT < rec) setState((s) => ({ records: { ...s.records, ['drill-' + this.mode]: Math.round(this.drillT * 10) / 10 } }));
        reward(30, 40, [`¡Tiempo: ${this.drillT.toFixed(1)} segundos!`, `Ժամանակ՝ ${this.drillT.toFixed(1)} վայրկյան։`]);
        gameEvent({ t: 'drill', id: this.mode });
      } else { this.coach(COACH.corre); toast(`Demasiado lento: ${this.drillT.toFixed(1)} s. Límite: ${limit} s.`, `Շատ դանդաղ է՝ ${this.drillT.toFixed(1)} վ։ Սահման՝ ${limit} վ։`, 'bad'); }
      gameEvent({ t: 'goal', mode: this.mode });
      setTimeout(() => this.endToMenu(this.mode), 2000);
      this.mode = 'menu';
      return;
    }
    if (this.mode === 'training') {
      sfx('goal'); this.cheer = 2; this.engine.raz.celebrate();
      const shooterRaz = b.lastTeam === 'A';
      if (shooterRaz) { gameEvent({ t: 'goal', mode: 'training' }); setState((s) => ({ goals: s.goals + 1 })); }
      const t = this.training;
      if (t.cmd === 'tira' || t.cmd === 'cabeza') { this.coach(COACH.bien); t.step++; t.cmd = 'wait'; setTimeout(() => this.mode === 'training' && this.nextTrainingCmd(), 1500); }
      this.placeBall(this.engine.pos.x, this.engine.pos.z - 1.2);
      return;
    }
    this.score[team]++;
    this.cheer = team === 'A' ? 3 : 0;
    if (team === 'A') {
      const raz = this.ball.lastTeam === 'A';
      this.engine.raz.celebrate();
      sfx('goal');
      if (mode === 'penalty' || mode === 'freekick') this.say(COMMENTS.goalA);
      else this.say(raz ? COMMENTS.goalA : COMMENTS.goalMate);
      gameEvent({ t: 'goal', mode });
      setState((s) => ({ goals: s.goals + 1 }));
      this.coach(COACH.bien);
    } else { this.say(COMMENTS.goalB); this.coach(COACH.sigue); sfx('bad'); }
    if (this.mode === 'match' || this.mode === 'tournament') {
      this.pause = 2.5;
      setTimeout(() => { if (this.mode === 'match' || this.mode === 'tournament') this.kickoff(team === 'A' ? 'B' : 'A'); }, 2400);
    }
  }

  private finishMatch() {
    const r = this.score.A > this.score.B ? 'win' : this.score.A === this.score.B ? 'draw' : 'loss';
    this.say(COMMENTS.end); sfx('whistle');
    const mode = this.mode;
    const final = mode === 'tournament' && this.round === 2;
    setState((s) => ({ matches: s.matches + 1, wins: s.wins + (r === 'win' ? 1 : 0) }));
    gameEvent({ t: 'match', result: r, mode: final ? 'final' : mode });
    if (r === 'win') reward(40 + this.round * 20, 60, ['¡Victoria!', 'Հաղթանակ։']); else if (r === 'draw') reward(15, 25); else reward(5, 15);
    const stats = { us: this.score.A, them: this.score.B, result: r, mode, round: this.round };
    this.mode = 'menu';
    if (mode === 'tournament') {
      if (r === 'win' && this.round < 2) { toast(`¡Pasas a la ${ROUNDS[this.round + 1][0]}!`, `Անցնում ես ${ROUNDS[this.round + 1][1]}։`, 'medal'); }
      if (r === 'win' && this.round === 2) {
        const cup = 'Copa RAZ 7 #' + (getState().cups.length + 1);
        setState((s) => ({ cups: [...s.cups, cup] }));
        reward(100, 150, ['¡Campeones! Has ganado la Copa RAZ 7.', 'Չեմպիոններ։ Դու նվաճեցիր RAZ 7 գավաթը։']);
      }
    }
    setTimeout(() => bus.emit('dialog', { script: 'postmatch', stats, onDone: () => this.afterPostMatch(stats) }), 1200);
  }

  private afterPostMatch(stats: { result: string; mode: string; round: number }) {
    if (stats.mode === 'tournament' && stats.result === 'win' && stats.round < 2) { this.start('tournament', stats.round + 1); return; }
    this.endToMenu(stats.mode as FMode);
  }

  private endToMenu(_m: FMode | string) {
    this.mode = 'menu';
    this.clearPlayers();
    this.ball.mesh.visible = true;
    this.engine.frozen = false; this.reticle.visible = false;
    this.placeBall(0, 0);
    setTimeout(() => bus.emit('panel', { type: 'football', level: this }), 600);
  }

  exit() { crowdAmbience(false); bus.emit('exit'); }
  dispose() { crowdAmbience(false); super.dispose(); }

  // ---------------------------------------------------------------- AI
  private ai(dt: number) {
    const b = this.ball; const L = this.Lh, W = this.W;
    const owner = b.owner;
    const teamHas: Team | null = owner ? owner.team : null;
    // nearest chaser per team
    const chaser: Record<Team, P | null> = { A: null, B: null };
    for (const t of ['A', 'B'] as Team[]) {
      let bd = Infinity;
      for (const p of this.players) if (p.team === t && !p.gk && !p.raz) { const d = p.pos.distanceTo(b.pos); if (d < bd) { bd = d; chaser[t] = p; } }
    }
    for (const p of this.players) {
      if (p.raz) continue;
      const dirGoal = p.team === 'A' ? -1 : 1;
      let target = new THREE.Vector2(p.home.x, p.home.y);
      let speed = p.speed;
      if (p.gk) {
        const gz = p.team === 'A' ? L - 0.6 : -L + 0.6;
        target.set(clamp(b.pos.x * 0.5, -this.GW + 0.4, this.GW - 0.4), gz);
        const toward = (p.team === 'A' ? b.vel.z > 4 : b.vel.z < -4) && Math.abs(b.pos.z - gz) < 14 && !owner;
        if (toward) {
          const tHit = (gz - b.pos.z) / b.vel.z;
          target.x = clamp(b.pos.x + b.vel.x * tHit, -this.GW, this.GW);
          speed = 6.5 * (0.8 + this.difficulty * 0.15);
          if (Math.abs(b.pos.z - gz) < 1 && Math.abs(b.pos.x - p.pos.x) < 1.6 && b.pos.y < 2.5) {
            const sp = b.vel.length();
            const pSave = clamp((p.team === 'B' ? 0.45 + this.difficulty * 0.12 : 0.6) - (sp - 16) * 0.03, 0.1, 0.92);
            if (Math.random() < pSave) {
              if (Math.random() < 0.5) { b.vel.set(0, 0, 0); b.owner = p; (p as any).holdT = 1.2; }
              else { b.vel.set(rand(-6, 6), 3, -dirGoal * -6 * (p.team === 'A' ? 1 : -1)); b.vel.z = p.team === 'A' ? -6 : 6; }
              this.say(COMMENTS.save); b.lastTeam = p.team; p.noTouch = 0.3;
            } else p.noTouch = 0.4;
          }
        }
        if (owner === p) {
          (p as any).holdT -= dt;
          if ((p as any).holdT <= 0) this.pass(p);
        }
      } else if (owner === p) {
        // dribble toward goal, shoot or pass
        const goal = new THREE.Vector2(rand(-1.5, 1.5), dirGoal * L);
        target.copy(goal);
        speed = p.speed * 0.85;
        const dGoal = Math.hypot(goal.x - p.pos.x, goal.y - p.pos.z);
        // avoid nearest opponent
        let near: P | null = null, nd = Infinity;
        for (const q of this.players) if (q.team !== p.team && !q.gk) { const d = q.pos.distanceTo(p.pos); if (d < nd) { nd = d; near = q; } }
        if (near && nd < 3) target.x += (p.pos.x - near.pos.x) * 3;
        (p as any).decide = ((p as any).decide ?? 0) - dt;
        if ((p as any).decide <= 0) {
          (p as any).decide = 0.5;
          if (dGoal < 15 && Math.random() < 0.55) { this.faceTo(p, goal); this.kick(p, rand(0.5, 0.95)); }
          else if (nd < 2.2 && Math.random() < 0.6) this.pass(p, p.team === 'A' && Math.random() < 0.7 ? this.razP : undefined);
          else if (p.team === 'A' && Math.random() < 0.25) this.pass(p, this.razP);
        }
      } else if (teamHas === p.team) {
        // support run
        target.set(p.home.x * 1.1, clamp(b.pos.z + dirGoal * 7 + (p.home.y > 0 ? 3 : -3) * dirGoal, -L + 3, L - 3));
      } else if (chaser[p.team] === p) {
        target.set(b.pos.x, b.pos.z); speed = p.speed * 1.05;
      } else {
        // hold shape between ball and own goal
        const own = p.team === 'A' ? L : -L;
        target.set(p.home.x * 0.8 + b.pos.x * 0.2, clamp((p.home.y + b.pos.z) / 2, own > 0 ? -L : -L, L));
      }
      // move
      const dx = target.x - p.pos.x, dz = target.y - p.pos.z;
      const d = Math.hypot(dx, dz);
      const v = d > 0.3 ? Math.min(speed, d * 3) : 0;
      p.vel.x += ((d ? (dx / d) * v : 0) - p.vel.x) * Math.min(1, dt * 6);
      p.vel.z += ((d ? (dz / d) * v : 0) - p.vel.z) * Math.min(1, dt * 6);
      // separation
      for (const q of this.players) { if (q === p) continue; const sx = p.pos.x - q.pos.x, sz = p.pos.z - q.pos.z; const sd = Math.hypot(sx, sz); if (sd < 1 && sd > 0.001) { p.vel.x += (sx / sd) * 3 * dt * 10; p.vel.z += (sz / sd) * 3 * dt * 10; } }
      p.pos.addScaledVector(p.vel, dt);
      p.pos.x = clamp(p.pos.x, -W - 1, W + 1); p.pos.z = clamp(p.pos.z, -L - 1, L + 1);
    }
    // coach hint when the rival attacks
    if (owner && owner.team === 'B' && owner.pos.z > L * 0.4 && this.coachT <= 0) this.coach(COACH.defiende);
    if (owner?.raz && Math.random() < 0.002) this.coach(COACH.cabeza);
  }

  private faceTo(p: P, t: THREE.Vector2) { const v = new THREE.Vector3(t.x - p.pos.x, 0, t.y - p.pos.z).normalize(); p.vel.copy(v.multiplyScalar(Math.max(1, p.vel.length()))); }

  private animatePlayers(dt: number) {
    for (const p of this.players) {
      if (p.raz) continue;
      const sp = p.vel.length();
      p.phase += dt * (4 + sp * 1.3);
      if (sp > 0.2) p.mesh.rotation.y = Math.atan2(p.vel.x, p.vel.z);
      else if (p.gk) p.mesh.rotation.y = p.team === 'A' ? Math.PI : 0;
      if (!(p.gk && (this.mode === 'penalty' || this.mode === 'freekick'))) p.mesh.rotation.z = 0;
      animatePerson(p.mesh, p.phase, sp > 0.2 ? Math.min(0.9, 0.3 + sp * 0.1) : 0);
    }
  }

  private updateCrowd(dt: number) {
    if (!this.crowd) return;
    this.cheer = Math.max(0, this.cheer - dt);
    const pos = this.crowd.userData.positions as THREE.Vector3[];
    const m = new THREE.Matrix4(); const t = this.engine.time;
    const step = getState().settings.quality === 'low' ? 3 : 1;
    for (let i = (Math.floor(t * 30) % step); i < pos.length; i += step) {
      const jump = this.cheer > 0 ? Math.abs(Math.sin(t * 10 + i)) * 0.35 : Math.abs(Math.sin(t * 2 + i * 0.37)) * 0.04;
      m.setPosition(pos[i].x, this.crowdBase[i] + jump, pos[i].z); this.crowd.setMatrixAt(i, m);
    }
    this.crowd.instanceMatrix.needsUpdate = true;
    if (this.cheer > 0) crowdAmbience(true, 0.09); else if (this.stadium) crowdAmbience(true, 0.03);
  }

  say(m: [string, string]) { this.msg = m; this.msgT = 3.5; speak(m[0]); }
  coach(m: [string, string]) { this.coachMsg = m; this.coachT = 4; speak(m[0]); }

  private pubT = 0;
  publish() {
    this.pubT -= 1 / 60;
    if (this.pubT > 0) return; this.pubT = 0.1;
    bus.emit('football', {
      mode: this.mode, score: { ...this.score }, clock: this.clock, duration: this.duration,
      msg: this.msgT > 0 ? this.msg : null, coach: this.coachT > 0 ? this.coachMsg : null,
      charge: this.charging ? this.charge : 0, shots: this.shots, goalsInSet: this.goalsInSet,
      drillT: this.drillT, stage: this.drillStage, round: this.round, roundName: ROUNDS[this.round],
      hasBall: !!this.ball.owner?.raz, training: this.training.cmd,
    });
  }

  navTarget() {
    if (this.mode === 'match' || this.mode === 'tournament') return null;
    const g = this.gates.find((x) => !x.done);
    if (g) return new THREE.Vector3(g.pos.x, 0, g.pos.y);
    return null;
  }
}
