import * as THREE from 'three';
import { Level } from '../engine';
import { bus, gameEvent } from '../bus';
import { BUS_STOPS, CHESTS, KEYS, PLACES, placeById } from '../../data/places';
import { MISSIONS, missionById } from '../../data/missions';
import { getState, reward, setState, toast } from '../../store';
import { animatePerson, box, cyl, groundTexture, label, makeCar, makePerson, mat, palm, rand, sign, sphere, textTexture, tree, windowsTexture } from '../util';
import { sfx } from '../../speech';

type Car = { mesh: THREE.Group; path: THREE.Vector2[]; seg: number; t: number; speed: number; cur: number };
type Ped = { mesh: THREE.Group; a: THREE.Vector2; b: THREE.Vector2; t: number; speed: number; phase: number; line: [string, string][] };

const SMALL_TALK: [string, string][][] = [
  [['¡Hola! ¿Qué tal?', 'Բարև՛։ Ինչպե՞ս ես։'], ['Muy bien, gracias. ¿Y tú?', 'Շատ լավ, շնորհակալություն։ Իսկ դու՞։']],
  [['¿Adónde vas?', 'Ո՞ւր ես գնում։'], ['Voy al estadio. ¡Hoy hay partido!', 'Գնում եմ մարզադաշտ։ Այսօր խաղ կա։']],
  [['Tengo que comprar fruta.', 'Ես պետք է միրգ գնեմ։'], ['El supermercado está a la izquierda de la plaza.', 'Սուպերմարկետը հրապարակից ձախ է։']],
  [['¡Eres Raz, el número siete!', 'Դու Ռազն ես՝ յոթ համարը։'], ['¡Me gusta mucho el fútbol!', 'Ինձ շատ է դուր գալիս ֆուտբոլը։']],
  [['¿Qué hora es?', 'Ժամը քանի՞սն է։'], ['__TIME__', '__TIME_HY__']],
  [['Hace buen tiempo hoy.', 'Այսօր լավ եղանակ է։'], ['Sí, vamos a la playa.', 'Այո, գնանք լողափ։']],
  [['Perdona, ¿dónde está el parque?', 'Ներողություն, որտե՞ղ է այգին։'], ['Está lejos, al noreste. Toma el autobús.', 'Հեռու է՝ հյուսիս-արևելքում։ Նստի՛ր ավտոբուս։']],
  [['¿Te gusta el helado?', 'Քեզ դուր գալի՞ս է պաղպաղակը։'], ['¡Sí, me encanta el helado de fresa!', 'Այո, ես շատ եմ սիրում ելակի պաղպաղակ։']],
  [['Mañana es sábado.', 'Վաղը շաբաթ է։'], ['¡Qué bien! No hay escuela.', 'Ի՜նչ լավ է։ Դպրոց չկա։']],
  [['Cuidado con los coches.', 'Զգույշ եղիր մեքենաներից։'], ['Cruza cuando el semáforo está en verde.', 'Անցի՛ր, երբ լուսացույցը կանաչ է։']],
];

export class CityLevel extends Level {
  id = 'city'; nameEs = 'La ciudad'; nameHy = 'Քաղաք';
  cars: Car[] = [];
  peds: Ped[] = [];
  lights: { pos: THREE.Vector2; heads: THREE.Mesh[] }[] = [];
  lightPhase = 0;
  lamps: THREE.Mesh[] = [];
  rain?: THREE.Points;
  sea?: THREE.Mesh;
  findMeshes = new Map<string, THREE.Object3D>();
  keyMeshes = new Map<string, THREE.Object3D>();
  chestMeshes = new Map<string, THREE.Object3D>();
  arrow = new THREE.Group();
  reached = new Set<string>();
  fountain?: THREE.Object3D;
  plane?: THREE.Group; planeT = 0;
  train?: THREE.Group; trainT = 0;
  tourist?: THREE.Group;

  constructor() {
    super();
    this.bounds = { x1: -152, x2: 160, z1: -150, z2: 150 };
    this.spawn.set(-70, 0, -54);
    this.spawnYaw = Math.PI;
    this.camDist = 7.5;
  }

  build() {
    const s = this.scene;
    const q = getState().settings.quality;
    // ground
    const g = new THREE.Mesh(new THREE.PlaneGeometry(340, 320), new THREE.MeshStandardMaterial({ map: groundTexture('grass', 40), roughness: 0.95 }));
    g.rotation.x = -Math.PI / 2; g.receiveShadow = true; s.add(g);
    // roads
    const road = new THREE.MeshStandardMaterial({ map: groundTexture('asphalt', 18), roughness: 0.9 }), side = new THREE.MeshStandardMaterial({ map: groundTexture('pavement', 30), roughness: 0.85 }), line = mat(0xf2f2f2);
    const H = [-100, -40, 40, 100];
    for (const z of H) { s.add(box(210, 0.05, 10, road, 0, 0.02, z, false)); s.add(box(210, 0.15, 2, side, 0, 0.07, z - 6, false)); s.add(box(210, 0.15, 2, side, 0, 0.07, z + 6, false)); }
    for (const x of H) { s.add(box(10, 0.06, 210, road, x, 0.025, 0, false)); }
    // road to airport and to beach
    s.add(box(20, 0.05, 8, road, 110, 0.02, 0, false));
    // lane dashes
    const dashGeo = new THREE.PlaneGeometry(3, 0.3);
    for (const z of H) for (let x = -100; x <= 100; x += 7) {
      const d = new THREE.Mesh(dashGeo, line); d.rotation.x = -Math.PI / 2; d.position.set(x, 0.06, z); s.add(d);
    }
    for (const x of H) for (let z = -100; z <= 100; z += 7) {
      const d = new THREE.Mesh(dashGeo, line); d.rotation.x = -Math.PI / 2; d.rotation.z = Math.PI / 2; d.position.set(x, 0.07, z); s.add(d);
    }
    // zebra crossings near inner intersections
    for (const x of [-40, 40]) for (const z of [-40, 40]) {
      for (let i = -4; i <= 4; i += 1.6) { s.add(box(0.8, 0.02, 3, 0xf5f5f5, x + i, 0.07, z - 8, false)); s.add(box(3, 0.02, 0.8, 0xf5f5f5, x - 8, 0.07, z + i, false)); }
    }

    this.buildPlaces();
    this.buildFillers();
    this.buildPlaza();
    this.buildPark();
    this.buildBeach();
    this.buildAirportStation();
    this.buildTrafficLights();
    this.buildLamps();
    this.buildBusStops();
    this.buildSecrets();
    this.buildFindItems();
    this.buildCars(q === 'low' ? 6 : 12);
    this.buildPeds(q === 'low' ? 8 : 18);
    this.buildNpcs();
    // nav arrow
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1, 4), new THREE.MeshBasicMaterial({ color: 0xff7a00 }));
    cone.rotation.x = Math.PI / 2; this.arrow.add(cone); s.add(this.arrow);
    // rain
    const N = q === 'low' ? 1200 : 3000;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { pos[i * 3] = rand(-40, 40); pos[i * 3 + 1] = rand(0, 30); pos[i * 3 + 2] = rand(-40, 40); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rain = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xaaccff, size: 0.12, transparent: true, opacity: 0.7 }));
    s.add(this.rain);
    this.mapItems = PLACES.map((p) => ({ x: p.x, z: p.z, w: p.w, d: p.d, color: p.color, label: p.icon }));
  }

  private building(x: number, z: number, w: number, d: number, h: number, color: string, windows = true) {
    const tex = windows ? windowsTexture(color, '#3b4a5a', Math.max(2, Math.round(w / 3)), Math.max(2, Math.round(h / 3))) : null;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), tex ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }) : mat(color));
    m.position.set(x, h / 2, z); m.castShadow = true; m.receiveShadow = true;
    this.scene.add(m);
    this.scene.add(box(w + 0.4, 0.4, d + 0.4, 0x222222, x, h + 0.2, z));
    this.addCollider(x, z, w, d, h);
    return m;
  }

  private buildPlaces() {
    const s = this.scene;
    for (const p of PLACES) {
      if (['parque', 'playa', 'plaza', 'aeropuerto', 'estacion', 'entrenamiento', 'estadio'].includes(p.id)) continue;
      const b = this.building(p.x, p.z, p.w, p.d, p.h, p.color, p.id !== 'juegos');
      if (p.id === 'casa') {
        // pitched roof
        const roof = new THREE.Mesh(new THREE.ConeGeometry(p.w * 0.72, 5, 4), mat(0xb5462f));
        roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, p.d / p.w); roof.position.set(p.x, p.h + 2.5, p.z); roof.castShadow = true; s.add(roof);
        // garden fence & bike rack
        s.add(box(0.8, 1, 0.8, 0x444444, p.x + 7, 0.5, p.z + 9));
      }
      if (p.id === 'juegos') {
        (b.material as THREE.MeshStandardMaterial).emissive = new THREE.Color(0x220a00);
        for (let i = 0; i < 4; i++) s.add(box(p.w + 0.1, 0.25, p.d + 0.1, new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff7a00 : 0x00e5ff }), p.x, 2 + i * 2.6, p.z));
      }
      // door
      const [dx, dz] = p.door;
      const horiz = Math.abs(dz - p.z) > Math.abs(dx - p.x);
      const door = box(horiz ? 2.4 : 0.2, 3, horiz ? 0.2 : 2.4, 0x111111, dx, 1.5, dz + (horiz ? (dz > p.z ? -0.4 : 0.4) : 0));
      if (!horiz) door.position.x += dx > p.x ? -0.4 : 0.4;
      s.add(door);
      const glow = box(horiz ? 2.8 : 0.1, 0.15, horiz ? 0.1 : 2.8, new THREE.MeshBasicMaterial({ color: 0xff7a00 }), door.position.x, 3.1, door.position.z);
      s.add(glow);
      // sign
      const sg = sign(p.es, p.hy, Math.min(p.w - 1, 12), 1.8);
      if (horiz) { sg.position.set(p.x, p.h - 1.2, dz > p.z ? p.z + p.d / 2 + 0.05 : p.z - p.d / 2 - 0.05); if (dz < p.z) sg.rotation.y = Math.PI; }
      else { sg.position.set(dx > p.x ? p.x + p.w / 2 + 0.05 : p.x - p.w / 2 - 0.05, p.h - 1.2, p.z); sg.rotation.y = dx > p.x ? Math.PI / 2 : -Math.PI / 2; }
      s.add(sg);
      const icon = label(p.icon + ' ' + p.es, '#ff7a00', 1.2); icon.position.set(dx, 5.5, dz); s.add(icon);
      this.addDoor(p.id, dx, dz);
    }
    // Stadium (big oval)
    const st = placeById('estadio');
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(24, 26, 14, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0x3a3d42, side: THREE.DoubleSide }));
    stand.scale.set(1, 1, 0.75); stand.position.set(st.x, 7, st.z); stand.castShadow = true; s.add(stand);
    const ringTop = new THREE.Mesh(new THREE.TorusGeometry(25, 0.6, 6, 40), new THREE.MeshBasicMaterial({ color: 0xff7a00 }));
    ringTop.rotation.x = Math.PI / 2; ringTop.scale.set(1, 0.75, 1); ringTop.position.set(st.x, 14, st.z); s.add(ringTop);
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(36, 22), mat(0x3f8f3a)); pitch.rotation.x = -Math.PI / 2; pitch.position.set(st.x, 0.05, st.z); s.add(pitch);
    for (const [x, y] of [[-26, -18], [26, -18], [-26, 18], [26, 18]]) {
      const tw = cyl(0.3, 0.4, 22, 0x666666, 6); tw.position.set(st.x + x, 11, st.z + y * 0.9); s.add(tw);
      s.add(box(3, 1.5, 0.4, new THREE.MeshBasicMaterial({ color: 0xffffee }), st.x + x, 22, st.z + y * 0.9));
    }
    this.addCollider(st.x, st.z + 2, 46, 34, 14);
    const sgs = sign('Estadio RAZ 7', 'RAZ 7 մարզադաշտ', 16, 2.4); sgs.position.set(st.x, 11, st.z - 19.2); sgs.rotation.y = Math.PI; s.add(sgs);
    const sgs2 = sign('Estadio RAZ 7', 'RAZ 7 մարզադաշտ', 16, 2.4); sgs2.position.set(st.x, 11, st.z - 19.25); s.add(sgs2);
    const sl = label('🏟️ Estadio RAZ 7', '#ff7a00', 1.4); sl.position.set(st.door[0], 6, st.door[1]); s.add(sl);
    this.addDoor('estadio', st.door[0], st.door[1]);
    // Training base (outdoor small pitch, fenced)
    const tb = placeById('entrenamiento');
    const tp = new THREE.Mesh(new THREE.PlaneGeometry(tb.w, tb.d), mat(0x3f8f3a));
    tp.rotation.x = -Math.PI / 2; tp.position.set(tb.x, 0.04, tb.z); tp.receiveShadow = true; s.add(tp);
    for (const zz of [tb.z - tb.d / 2 + 1, tb.z + tb.d / 2 - 1]) {
      const goal = new THREE.Group();
      goal.add(box(0.15, 2, 0.15, 0xffffff, -3, 1, 0), box(0.15, 2, 0.15, 0xffffff, 3, 1, 0), box(6.2, 0.15, 0.15, 0xffffff, 0, 2, 0));
      goal.position.set(tb.x, 0, zz); s.add(goal);
    }
    for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.6, 8), mat(0xff7a00)); c.position.set(tb.x - 6 + i * 2.4, 0.3, tb.z); s.add(c); }
    // fence
    s.add(box(tb.w, 1.2, 0.1, 0x777777, tb.x, 0.6, tb.z + tb.d / 2, false));
    s.add(box(0.1, 1.2, tb.d, 0x777777, tb.x - tb.w / 2, 0.6, tb.z, false));
    this.addCollider(tb.x, tb.z + tb.d / 2, tb.w, 0.3, 1.2); this.addCollider(tb.x - tb.w / 2, tb.z, 0.3, tb.d, 1.2);
    const tsg = sign('Base de entrenamiento', 'Մարզաբազա', 10, 1.6); tsg.position.set(tb.x, 3, tb.z - tb.d / 2 - 0.5); tsg.rotation.y = Math.PI; s.add(tsg);
    const tsg2 = tsg.clone(); tsg2.rotation.y = 0; tsg2.position.z -= 0.02; s.add(tsg2);
    s.add(box(0.2, 3, 0.2, 0x444444, tb.x - 5, 1.5, tb.z - tb.d / 2 - 0.5), box(0.2, 3, 0.2, 0x444444, tb.x + 5, 1.5, tb.z - tb.d / 2 - 0.5));
  }

  private addDoor(id: string, x: number, z: number) {
    const p = placeById(id);
    this.addInteract({
      pos: new THREE.Vector3(x, 0, z), r: 3.2, es: `Entrar: ${p.es}`, hy: `Մտնել՝ ${p.hy}`, icon: p.icon,
      use: () => bus.emit('enter', { id, x, z }),
    });
  }

  private buildFillers() {
    const s = this.scene;
    const palette = ['#d9cbb8', '#c7b299', '#a9b4c2', '#e6d7c3', '#bfa58a', '#8d99a6', '#d4c4ae'];
    const spots: [number, number, number, number, number][] = [
      [-85, -20, 14, 12, 18], [-58, -25, 10, 10, 14], [-85, 25, 14, 12, 22], [-58, 25, 10, 10, 12],
      [55, -22, 10, 12, 16], [88, -22, 12, 12, 24], [55, 25, 10, 12, 14], [88, 25, 12, 12, 20],
      [-25, -85, 12, 12, 14], [25, -88, 12, 10, 10], [-25, 88, 12, 10, 12], [25, 88, 0, 0, 0],
      [-55, -85, 8, 10, 10], [-88, 55, 10, 8, 10], [88, 55, 10, 8, 16], [-25, 55, 12, 8, 10],
      [-120, -120, 18, 18, 30], [120, -120, 18, 18, 26], [120, 120, 18, 18, 34], [-120, 120, 0, 0, 0],
      [0, -120, 30, 14, 20], [0, 120, 30, 14, 18], [-60, -120, 18, 14, 22], [60, -120, 18, 14, 24], [60, 120, 18, 14, 22], [-60, 120, 18, 14, 16],
    ];
    spots.forEach(([x, z, w, d, h], i) => { if (w) this.building(x, z, w, d, h, palette[i % palette.length]); });
  }

  private buildPlaza() {
    const s = this.scene;
    const pl = new THREE.Mesh(new THREE.CircleGeometry(13, 32), mat(0xc8bca8)); pl.rotation.x = -Math.PI / 2; pl.position.y = 0.05; pl.receiveShadow = true; s.add(pl);
    const f = new THREE.Group();
    const basin = cyl(3.5, 3.8, 0.8, 0xa89f90, 24); basin.position.y = 0.4; f.add(basin);
    const water = cyl(3.2, 3.2, 0.1, 0x3fa9f5, 24); water.position.y = 0.78; water.material = mat(0x3fa9f5, { emissive: 0x0a2a44, rough: 0.1 }); f.add(water);
    const col = cyl(0.4, 0.5, 2.5, 0xa89f90); col.position.y = 1.6; f.add(col);
    const top = cyl(1.2, 0.6, 0.4, 0xa89f90); top.position.y = 2.9; f.add(top);
    s.add(f); this.fountain = f;
    this.addCollider(0, 0, 7, 7, 0.8);
    const fsg = sign('La fuente', 'Շատրվան', 3, 0.6); fsg.position.set(0, 1.2, 3.85); s.add(fsg);
    // benches
    for (const [x, z, r] of [[-9, 4, Math.PI / 2], [9, -4, -Math.PI / 2], [4, 9, Math.PI], [-4, -9, 0]] as const) {
      const b = new THREE.Group();
      b.add(box(2.4, 0.12, 0.6, 0x8b5a2b, 0, 0.5, 0), box(2.4, 0.6, 0.1, 0x8b5a2b, 0, 0.85, -0.3), box(0.1, 0.5, 0.5, 0x333333, -1, 0.25, 0), box(0.1, 0.5, 0.5, 0x333333, 1, 0.25, 0));
      b.position.set(x, 0, z); b.rotation.y = r; s.add(b); b.userData = { es: 'el banco', hy: 'նստարան' };
    }
    for (const [x, z] of [[-12, -12], [12, -12], [-12, 12], [12, 12]]) s.add(tree(x, z, 0.9));
    const ps = sign('Plaza Mayor', 'Կենտրոնական հրապարակ', 7, 1.2); ps.position.set(0, 4.3, 0); s.add(ps);
    const ps2 = ps.clone(); ps2.rotation.y = Math.PI; s.add(ps2);
  }

  private buildPark() {
    const s = this.scene; const p = placeById('parque');
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.d), mat(0x3a9440)); grass.rotation.x = -Math.PI / 2; grass.position.set(p.x, 0.03, p.z); s.add(grass);
    const pond = new THREE.Mesh(new THREE.CircleGeometry(5, 24), mat(0x2e7fbf, { rough: 0.1 })); pond.rotation.x = -Math.PI / 2; pond.position.set(p.x - 6, 0.06, p.z - 4); s.add(pond);
    this.addCollider(p.x - 6, p.z - 4, 8, 8, 0.05);
    const trees: [number, number, number][] = [[60, -60, 1], [85, -62, 1.1], [62, -84, 0.9], [78, -84, 1.6], [86, -76, 1], [70, -66, 0.8], [58, -72, 1]];
    for (const [x, z, sc] of trees) { s.add(tree(x, z, sc)); this.addCollider(x, z, 0.8, 0.8, 4); }
    const big = sign('El árbol grande', 'Մեծ ծառը', 3.5, 0.7); big.position.set(78, 2.2, -82.7); big.rotation.y = 0; s.add(big);
    const ps = sign('Parque', 'Այգի', 6, 1.2); ps.position.set(p.x, 3, p.z + p.d / 2); s.add(ps);
    s.add(box(0.2, 3, 0.2, 0x444444, p.x - 3, 1.5, p.z + p.d / 2), box(0.2, 3, 0.2, 0x444444, p.x + 3, 1.5, p.z + p.d / 2));
    // bike rental
    this.bikeRental(p.x + 8, p.z + 12);
    this.bikeRental(-58, -60);
  }

  private bikeRental(x: number, z: number) {
    const s = this.scene;
    s.add(box(3, 0.1, 1.5, 0x555555, x, 0.05, z));
    for (let i = -1; i <= 1; i++) {
      const b = new THREE.Group();
      for (const zz of [-0.5, 0.5]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 6, 14), mat(0x111111)); w.rotation.y = Math.PI / 2; w.position.set(0, 0.32, zz); b.add(w); }
      b.add(box(0.05, 0.05, 1, 0xff6a00, 0, 0.6, 0));
      b.position.set(x + i, 0, z); s.add(b);
    }
    const sg = sign('Alquiler de bicicletas', 'Հեծանիվների վարձույթ', 4, 0.6); sg.position.set(x, 1.6, z - 0.8); s.add(sg);
    const sg2 = sg.clone(); sg2.rotation.y = Math.PI; sg2.position.z -= 0.01; s.add(sg2);
    this.addInteract({
      pos: new THREE.Vector3(x, 0, z), r: 3, es: 'Alquilar una bicicleta', hy: 'Վարձել հեծանիվ', icon: '🚲',
      enabled: () => !this.engine.raz.riding,
      use: () => {
        const st = getState();
        if (!st.inventory.includes('bike-basic')) setState({ inventory: [...st.inventory, 'bike-basic'] });
        this.engine.raz.buildBike(getState().outfit.bike);
        this.engine.raz.setRiding(true); bus.emit('riding', true);
        toast('¡Ya tienes bicicleta! Pulsa B para subir o bajar.', 'Հիմա հեծանիվ ունես։ Սեղմի՛ր B՝ նստելու կամ իջնելու համար։');
        gameEvent({ t: 'bike' });
      },
    });
  }

  private buildBeach() {
    const s = this.scene;
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(40, 320), mat(0xe9d39b)); sand.rotation.x = -Math.PI / 2; sand.position.set(-132, 0.04, 0); s.add(sand);
    const seaGeo = new THREE.PlaneGeometry(200, 340, 40, 40);
    this.sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: 0x1e88c8, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.9 }));
    this.sea.rotation.x = -Math.PI / 2; this.sea.position.set(-248, 0.1, 0); s.add(this.sea);
    for (const [x, z] of [[-125, -60], [-140, -20], [-128, 20], [-138, 40], [-122, 70], [-142, 100], [-126, -100]]) s.add(palm(x, z));
    const tall = palm(-138, 40); tall.scale.set(1.3, 1.5, 1.3); s.add(tall);
    // umbrellas & towels
    for (const [x, z, c] of [[-132, -40, 0xff6a00], [-130, 0, 0xffffff], [-134, 60, 0x1d4ed8]] as const) {
      const u = new THREE.Group(); const pole = cyl(0.05, 0.05, 2.5, 0xdddddd); pole.position.y = 1.25; u.add(pole);
      const top = new THREE.Mesh(new THREE.ConeGeometry(1.8, 0.7, 10), mat(c)); top.position.y = 2.6; u.add(top);
      u.add(box(1, 0.02, 2, c, 1.3, 0.05, 0)); u.position.set(x, 0, z); s.add(u);
    }
    const bs = sign('Playa', 'Լողափ', 5, 1.2); bs.position.set(-112, 2.5, 0); bs.rotation.y = -Math.PI / 2; s.add(bs);
    // pier (bridge)
    s.add(box(4, 0.4, 30, 0x8b6b3d, -160, 0.6, -80));
    const pier = sign('El muelle', 'Նավամատույց', 4, 0.8); pier.position.set(-160, 2, -64.5); s.add(pier);
  }

  private buildAirportStation() {
    const s = this.scene;
    const a = placeById('aeropuerto');
    this.building(a.x, a.z, a.w, a.d, a.h, '#cfd8e3');
    const glass = box(0.2, 6, a.d - 4, mat(0x7fb7e6, { metal: 0.6, rough: 0.1 }), a.x - a.w / 2 - 0.1, 4, a.z); s.add(glass);
    const sg = sign('Aeropuerto', 'Օդանավակայան', 14, 2.2); sg.position.set(a.x - a.w / 2 - 0.3, a.h - 1, a.z); sg.rotation.y = -Math.PI / 2; s.add(sg);
    const tw = cyl(1.4, 1.8, 20, 0xdddddd); tw.position.set(a.x + 6, 10, a.z - 35); s.add(tw);
    const cab = cyl(3, 2.4, 3, 0x7fb7e6); cab.position.set(a.x + 6, 21, a.z - 35); s.add(cab);
    this.addCollider(a.x + 6, a.z - 35, 4, 4, 20);
    // runway & plane
    s.add(box(14, 0.05, 260, 0x333333, 152, 0.03, 0, false));
    this.plane = new THREE.Group();
    const fus = cyl(1.2, 1.2, 16, 0xf5f5f5, 14); fus.rotation.x = Math.PI / 2; this.plane.add(fus);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 8), mat(0xf5f5f5)); nose.position.z = 8; this.plane.add(nose);
    this.plane.add(box(18, 0.3, 3, 0xff6a00, 0, 0, 0), box(6, 0.2, 1.6, 0xff6a00, 0, 0.6, -7), box(0.2, 3, 2, 0xff6a00, 0, 2, -7));
    this.plane.position.set(152, 1.4, -100); s.add(this.plane);
    const ic = label('✈️ Aeropuerto', '#ff7a00', 1.4); ic.position.set(a.door[0], 6, a.door[1]); s.add(ic);
    this.addDoor('aeropuerto', a.door[0], a.door[1]);
    // train station
    const t = placeById('estacion');
    this.building(t.x, t.z, t.w, t.d, t.h, t.color);
    const clock = new THREE.Mesh(new THREE.CircleGeometry(1.6, 24), new THREE.MeshBasicMaterial({ color: 0xffffff })); clock.position.set(t.x, t.h + 1.8, t.z - t.d / 2 - 0.05); clock.rotation.y = Math.PI; s.add(clock);
    s.add(box(4, 3.5, 0.5, t.color, t.x, t.h + 1.8, t.z - t.d / 2 + 0.25));
    const tsg = sign('Estación de tren', 'Երկաթուղային կայարան', 12, 1.8); tsg.position.set(t.x, t.h - 1.3, t.z - t.d / 2 - 0.06); tsg.rotation.y = Math.PI; s.add(tsg);
    const tsg2 = sign('Estación de tren', 'Երկաթուղային կայարան', 12, 1.8); tsg2.position.set(t.x, t.h - 1.3, t.z + t.d / 2 + 0.06); s.add(tsg2);
    for (const off of [-1, 1]) s.add(box(140, 0.1, 0.2, 0x777777, 70, 0.1, 82 + off * 0.8, false));
    for (let x = 0; x < 140; x += 1.5) s.add(box(0.3, 0.05, 2.4, 0x5b4636, x, 0.05, 82, false));
    this.train = new THREE.Group();
    for (let i = 0; i < 4; i++) { const car = box(10, 3, 3, i === 0 ? 0xff6a00 : 0xdddddd, -i * 10.5, 1.8, 0); this.train.add(car); this.train.add(box(9.6, 0.8, 3.05, 0x223344, -i * 10.5, 2.4, 0)); }
    this.train.position.set(0, 0, 82); s.add(this.train);
    const ti = label('🚆 Estación', '#ff7a00', 1.2); ti.position.set(t.door[0], 6, t.door[1]); s.add(ti);
    this.addDoor('estacion', t.door[0], t.door[1]);
  }

  private buildTrafficLights() {
    const s = this.scene;
    for (const x of [-40, 40]) for (const z of [-40, 40]) {
      const heads: THREE.Mesh[] = [];
      for (const [ox, oz, axis] of [[-6.5, -6.5, 0], [6.5, 6.5, 1]] as const) {
        const pole = cyl(0.12, 0.12, 4.5, 0x222222, 6); pole.position.set(x + ox, 2.25, z + oz); s.add(pole);
        const hd = box(0.5, 1.3, 0.5, 0x111111, x + ox, 4.6, z + oz); s.add(hd);
        const red = sphere(0.17, 0x330000, 8); red.position.set(x + ox, 5, z + oz + (axis ? -0.27 : 0.27)); s.add(red);
        const green = sphere(0.17, 0x003300, 8); green.position.set(x + ox, 4.25, z + oz + (axis ? -0.27 : 0.27)); s.add(green);
        red.userData = { es: 'el semáforo en rojo', hy: 'լուսացույցը կարմիր է' };
        green.userData = { es: 'el semáforo en verde', hy: 'լուսացույցը կանաչ է' };
        heads.push(red, green);
      }
      this.lights.push({ pos: new THREE.Vector2(x, z), heads });
    }
  }

  private buildLamps() {
    const s = this.scene;
    for (const z of [-46, 46, -34, 34]) for (let x = -95; x <= 95; x += 26) {
      const p = cyl(0.08, 0.1, 5, 0x333333, 6); p.position.set(x + 3, 2.5, z); s.add(p);
      const bulb = sphere(0.3, 0xffffff, 8); bulb.material = new THREE.MeshStandardMaterial({ color: 0xfff2c4, emissive: 0x000000 }); bulb.position.set(x + 3, 5.1, z); s.add(bulb);
      this.lamps.push(bulb);
    }
  }

  private buildBusStops() {
    const s = this.scene;
    for (const b of BUS_STOPS) {
      const g = new THREE.Group();
      g.add(box(3.5, 0.12, 1.6, 0x222222, 0, 2.6, 0), box(0.1, 2.6, 1.6, 0x7fb7e6, -1.7, 1.3, 0), box(3.4, 0.08, 0.5, 0x555555, 0, 0.5, -0.4));
      const sg = sign('Parada de autobús', 'Ավտոբուսի կանգառ', 3.4, 0.5, '#ff7a00', '#111'); sg.position.set(0, 3, 0.81); g.add(sg);
      const pole = cyl(0.06, 0.06, 3, 0x333333); pole.position.set(2, 1.5, 0.7); g.add(pole);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.4, 16), new THREE.MeshBasicMaterial({ color: 0x1d4ed8 })); disc.position.set(2, 3.1, 0.76); g.add(disc);
      g.position.set(b.x, 0, b.z); s.add(g);
      this.addInteract({ pos: new THREE.Vector3(b.x, 0, b.z), r: 3.5, es: 'Tomar el autobús', hy: 'Նստել ավտոբուս', icon: '🚌', use: () => bus.emit('panel', { type: 'bus', from: b.id }) });
    }
  }

  private buildSecrets() {
    const s = this.scene; const st = getState();
    for (const k of KEYS) {
      if (st.secrets.includes(k.id)) continue;
      const g = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 6, 14), mat(0xffd700, { metal: 0.8, rough: 0.3, emissive: 0x332200 }));
      const stem = box(0.08, 0.5, 0.08, mat(0xffd700, { metal: 0.8, rough: 0.3, emissive: 0x332200 }), 0, -0.4, 0);
      g.add(ring, stem); g.position.set(k.x, 1, k.z); g.userData = { es: 'la llave dorada', hy: 'ոսկե բանալի' }; s.add(g);
      this.keyMeshes.set(k.id, g);
      this.addInteract({ pos: new THREE.Vector3(k.x, 0, k.z), r: 2.2, es: 'Coger la llave', hy: 'Վերցնել բանալին', icon: '🔑', enabled: () => !getState().secrets.includes(k.id),
        use: () => {
          setState((s2) => ({ keys: s2.keys + 1, secrets: [...s2.secrets, k.id] }));
          s.remove(g); sfx('coin'); this.engine.raz.pickup(); toast(`¡Una llave! Estaba ${k.es}.`, `Բանալի՛։ Այն ${k.hy} էր։`, 'coin'); reward(10, 15);
        } });
    }
    for (const c of CHESTS) {
      const g = new THREE.Group();
      const open = st.chests.includes(c.id);
      g.add(box(1.2, 0.7, 0.8, 0x8b5a2b, 0, 0.35, 0), box(1.25, 0.1, 0.85, 0xffd700, 0, 0.5, 0));
      const lid = box(1.2, 0.3, 0.8, 0x7a4a22, 0, 0.85, 0); if (open) { lid.rotation.x = -1.2; lid.position.z = -0.4; lid.position.y = 1.1; } g.add(lid);
      g.position.set(c.x, 0, c.z); g.userData = { es: 'el cofre', hy: 'սնդուկ' }; s.add(g); this.chestMeshes.set(c.id, g);
      this.addCollider(c.x, c.z, 1.2, 0.8, 0.9);
      this.addInteract({ pos: new THREE.Vector3(c.x, 0, c.z), r: 2.4, es: 'Abrir el cofre', hy: 'Բացել սնդուկը', icon: '🧰', enabled: () => !getState().chests.includes(c.id),
        use: () => {
          if (getState().keys <= 0) { sfx('bad'); toast('Necesitas una llave dorada.', 'Քեզ ոսկե բանալի է պետք։', 'bad'); return; }
          setState((s2) => ({ keys: s2.keys - 1, chests: [...s2.chests, c.id] }));
          lid.rotation.x = -1.2; lid.position.z = -0.4; lid.position.y = 1.1;
          sfx('win'); reward(c.coins, 40, ['¡Has abierto un cofre secreto!', 'Բացեցիր գաղտնի սնդուկը։']); gameEvent({ t: 'chest' });
        } });
    }
  }

  private buildFindItems() {
    const st = getState();
    for (const m of MISSIONS) {
      if (!m.find || st.done.includes(m.id)) continue;
      const f = m.find;
      let o: THREE.Object3D;
      if (f.id === 'balon') { o = sphere(0.35, 0xffffff, 14); const p = sphere(0.36, 0x111111, 5); p.material = new THREE.MeshStandardMaterial({ color: 0x111111, wireframe: true }); o.add(p); }
      else if (f.id === 'tesoro') { o = new THREE.Group(); o.add(box(1, 0.6, 0.7, 0x8b5a2b, 0, 0.3, 0), box(1.05, 0.12, 0.75, 0xffd700, 0, 0.62, 0)); const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), mat(0x00e5ff, { emissive: 0x006688 })); gem.position.y = 1.2; o.add(gem); }
      else if (f.id === 'mochila') { o = new THREE.Group(); o.add(box(0.6, 0.8, 0.35, f.color, 0, 0.4, 0), box(0.4, 0.3, 0.1, 0xff6a00, 0, 0.35, 0.2)); }
      else if (f.id === 'movil') { o = box(0.25, 0.04, 0.5, 0x111111, 0, 0.05, 0); o.add(box(0.21, 0.01, 0.42, new THREE.MeshBasicMaterial({ color: 0x3fa9f5 }), 0, 0.03, 0)); }
      else { o = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.06, 6, 14), mat(f.color, { metal: 0.9, rough: 0.2 })); o.add(ring); o.add(box(0.08, 0.5, 0.08, f.color, 0, -0.4, 0)); o.position.y = 1; }
      const holder = new THREE.Group(); holder.add(o); holder.position.set(f.x, 0.2, f.z); holder.userData = { es: f.es, hy: f.hy };
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 30, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xff7a00, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
      beam.position.y = 15; holder.add(beam);
      this.scene.add(holder); this.findMeshes.set(f.id, holder);
      this.addInteract({ pos: new THREE.Vector3(f.x, 0, f.z), r: 2.4, es: `Coger ${f.es}`, hy: `Վերցնել՝ ${f.hy}`, icon: f.emoji,
        enabled: () => !getState().done.includes(m.id),
        use: () => {
          this.scene.remove(holder); sfx('coin'); this.engine.raz.pickup();
          toast(`¡Has encontrado ${f.es}! Estaba ${f.whereEs}.`, `Գտար՝ ${f.hy}։ Այն ${f.whereHy} էր։`, 'coin');
          gameEvent({ t: 'pickup', id: f.id });
        } });
    }
  }

  private carPaths(): THREE.Vector2[][] {
    const lane = 2.5;
    const sq = (r: number, cw: boolean) => {
      const o = cw ? r - lane : r + lane;
      const pts = [new THREE.Vector2(-o, -o), new THREE.Vector2(o, -o), new THREE.Vector2(o, o), new THREE.Vector2(-o, o)];
      return cw ? pts : pts.reverse();
    };
    return [sq(40, true), sq(40, false), sq(100, true), sq(100, false)];
  }

  private buildCars(n: number) {
    const paths = this.carPaths();
    const colors = [0xff6a00, 0x1d4ed8, 0xeeeeee, 0x222222, 0xc62828, 0x2e7d32, 0xf9a825, 0x6a1b9a];
    for (let i = 0; i < n; i++) {
      const c = colors[i % colors.length];
      const isBus = i % 5 === 4;
      const g = makeCar(isBus ? 0x1d4ed8 : c, isBus);
      if (isBus) { const bl = sign('Autobús 7', 'Ավտոբուս 7', 2.2, 0.4, '#111', '#ff7a00'); bl.position.set(0, 2.75, 4.58); g.add(bl); }
      g.userData = isBus ? { es: 'el autobús', hy: 'ավտոբուս' } : { es: 'el coche', hy: 'մեքենա' };
      const path = paths[i % paths.length];
      const car: Car = { mesh: g, path, seg: Math.floor(Math.random() * 4), t: Math.random(), speed: isBus ? 7 : rand(8, 12), cur: 0 };
      this.scene.add(g); this.cars.push(car);
    }
  }

  private buildPeds(n: number) {
    const shirts = [0x1d4ed8, 0xc62828, 0x2e7d32, 0xf9a825, 0x6a1b9a, 0xffffff, 0x333333, 0x00838f];
    const sides = [-46, -34, 34, 46];
    for (let i = 0; i < n; i++) {
      const m = makePerson(shirts[i % shirts.length], 0x2d3142, [0xe0ac69, 0xc68642, 0x8d5524, 0xf1c27d][i % 4]);
      const horiz = i % 2 === 0;
      const lineV = sides[i % 4];
      const a = horiz ? new THREE.Vector2(rand(-90, 90), lineV) : new THREE.Vector2(lineV, rand(-90, 90));
      const b = horiz ? new THREE.Vector2(rand(-90, 90), lineV) : new THREE.Vector2(lineV, rand(-90, 90));
      const ped: Ped = { mesh: m, a, b, t: Math.random(), speed: rand(1.2, 1.8), phase: 0, line: SMALL_TALK[i % SMALL_TALK.length] };
      m.position.set(a.x, 0, a.y);
      m.userData.es = 'la persona'; m.userData.hy = 'մարդ';
      this.scene.add(m); this.peds.push(ped);
      this.addInteract({
        pos: m.position, r: 2.2, es: 'Hablar', hy: 'Խոսել', icon: '💬',
        use: () => {
          const h = Math.floor(getState().time); const mm = Math.floor((getState().time % 1) * 60);
          const lines = ped.line.map(([es, hy]) => es === '__TIME__' ? [`Son las ${h} y ${mm} minutos.`, `Ժամը ${h}-ն անց ${mm} րոպե է։`] : [es, hy]) as [string, string][];
          bus.emit('dialog', { nodes: [{ who: 'Raz', es: lines[0][0], hy: lines[0][1] }, { who: 'Vecino', es: lines[1][0], hy: lines[1][1] }] });
          gameEvent({ t: 'talk', id: 'ped' });
        },
      });
    }
  }

  private buildNpcs() {
    const s = this.scene;
    // Tourist (mission m08)
    const t = makePerson(0xf9a825, 0x5d4037, 0xf1c27d, 0xd4a017);
    const cap = sphere(0.25, 0xc62828, 10); cap.scale.set(1, 0.45, 1); cap.position.y = 1.97; t.add(cap);
    { const bp = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.22, 4, 12), mat(0x1d4ed8)); bp.position.set(0, 1.28, -0.19); bp.scale.z = 0.6; t.add(bp); }
    t.position.set(-8, 0, 8); t.rotation.y = 0.6; s.add(t); this.tourist = t;
    const tl = label('🧳 Turista', '#ffd166', 0.8); tl.position.set(-8, 2.7, 8); s.add(tl);
    this.addCollider(-8, 8, 0.7, 0.7, 2);
    this.addInteract({ pos: new THREE.Vector3(-8, 0, 8), r: 2.6, es: 'Hablar con el turista', hy: 'Խոսել զբոսաշրջիկի հետ', icon: '🧳', use: () => bus.emit('dialog', { script: 'turista' }) });
    // Coach outside training base
    const tb = placeById('entrenamiento');
    const c = makePerson(0x111111, 0x111111, 0xc68642, 0x555555);
    const whistle = sphere(0.05, 0xcccccc); whistle.position.set(0, 1.45, 0.18); c.add(whistle);
    c.position.set(tb.x + 4, 0, tb.z - tb.d / 2 - 3); s.add(c);
    const cl = label('📋 Entrenador', '#ff7a00', 0.9); cl.position.set(c.position.x, 2.7, c.position.z); s.add(cl);
    this.addCollider(c.position.x, c.position.z, 0.7, 0.7, 2);
    this.addInteract({ pos: c.position.clone(), r: 2.8, es: 'Hablar con el entrenador', hy: 'Խոսել մարզչի հետ', icon: '📋', use: () => bus.emit('dialog', { script: 'coach' }) });
    this.addInteract({ pos: new THREE.Vector3(tb.x - 3, 0, tb.z - tb.d / 2 - 1.5), r: 3, es: 'Entrar: Base de entrenamiento', hy: 'Մտնել՝ մարզաբազա', icon: '⚽', use: () => bus.emit('enter', { id: 'entrenamiento', x: tb.x - 3, z: tb.z - tb.d / 2 - 2 }) });
  }

  navTarget() {
    const st = getState();
    const m = st.active ? missionById(st.active) : null;
    if (!m || !m.target || st.done.includes(m.id)) return null;
    if (Array.isArray(m.target)) return new THREE.Vector3(m.target[0], 0, m.target[1]);
    const p = placeById(m.target);
    return new THREE.Vector3(p.door[0], 0, p.door[1]);
  }

  update(dt: number) {
    const e = this.engine; const t = e.time;
    // traffic lights: 10s cycle, axis 0 (moving along x) green first half
    this.lightPhase = (this.lightPhase + dt) % 20;
    const xGreen = this.lightPhase < 9; const zGreen = this.lightPhase >= 10 && this.lightPhase < 19;
    for (const L of this.lights) {
      const [r0, g0, r1, g1] = L.heads;
      r0.material = mat(!xGreen ? 0xff2222 : 0x330000, { emissive: !xGreen ? 0xff0000 : 0 });
      g0.material = mat(xGreen ? 0x22ff44 : 0x003300, { emissive: xGreen ? 0x00ff33 : 0 });
      r1.material = mat(!zGreen ? 0xff2222 : 0x330000, { emissive: !zGreen ? 0xff0000 : 0 });
      g1.material = mat(zGreen ? 0x22ff44 : 0x003300, { emissive: zGreen ? 0x00ff33 : 0 });
    }
    // cars
    for (const c of this.cars) {
      const a = c.path[c.seg], b = c.path[(c.seg + 1) % 4];
      const len = a.distanceTo(b);
      const dir = new THREE.Vector2().subVectors(b, a).normalize();
      const pos = new THREE.Vector2().lerpVectors(a, b, c.t);
      let target = c.speed;
      // stop for red lights near inner intersections
      const alongX = Math.abs(dir.x) > 0.5;
      for (const L of this.lights) {
        const ahead = new THREE.Vector2().subVectors(L.pos, pos).dot(dir);
        const lateral = Math.abs(alongX ? L.pos.y - pos.y : L.pos.x - pos.x);
        if (lateral < 6 && ahead > 7 && ahead < 13 && !(alongX ? xGreen : zGreen)) target = 0;
      }
      // stop for Raz
      const toP = new THREE.Vector2(e.pos.x - pos.x, e.pos.z - pos.y);
      const ah = toP.dot(dir); const lat = Math.abs(toP.x * dir.y - toP.y * dir.x);
      if (ah > 0 && ah < 7 && lat < 2) target = 0;
      // don't run into the car ahead
      for (const o of this.cars) {
        if (o === c || o.path !== c.path) continue;
        const op = new THREE.Vector2(o.mesh.position.x - pos.x, o.mesh.position.z - pos.y);
        const oa = op.dot(dir); if (oa > 0 && oa < 9 && Math.abs(op.x * dir.y - op.y * dir.x) < 2) target = 0;
      }
      c.cur += (target - c.cur) * Math.min(1, dt * 3);
      c.t += (c.cur * dt) / len;
      if (c.t >= 1) { c.t = 0; c.seg = (c.seg + 1) % 4; }
      c.mesh.position.set(pos.x, 0, pos.y);
      c.mesh.rotation.y = Math.atan2(dir.x, dir.y);
    }
    // pedestrians
    for (const p of this.peds) {
      const d = p.a.distanceTo(p.b) || 1;
      const near = Math.hypot(e.pos.x - p.mesh.position.x, e.pos.z - p.mesh.position.z) < 2.5;
      if (!near) {
        p.t += (p.speed * dt) / d;
        if (p.t >= 1) { p.t = 0; const tmp = p.a; p.a = p.b; p.b = tmp; }
        const x = p.a.x + (p.b.x - p.a.x) * p.t, z = p.a.y + (p.b.y - p.a.y) * p.t;
        p.mesh.position.set(x, 0, z);
        p.mesh.rotation.y = Math.atan2(p.b.x - p.a.x, p.b.y - p.a.y);
        p.phase += dt * 6; animatePerson(p.mesh, p.phase, 0.5);
      } else {
        p.mesh.rotation.y = Math.atan2(e.pos.x - p.mesh.position.x, e.pos.z - p.mesh.position.z);
        animatePerson(p.mesh, 0, 0);
      }
    }
    if (this.tourist) this.tourist.rotation.y = Math.atan2(e.pos.x + 8, e.pos.z - 8);
    // items bobbing
    for (const o of this.findMeshes.values()) { o.children[0].rotation.y += dt * 2; o.children[0].position.y = 0.3 + Math.sin(t * 3) * 0.2; }
    for (const o of this.keyMeshes.values()) { o.rotation.y += dt * 2; o.position.y = 1 + Math.sin(t * 3) * 0.15; }
    // sea waves
    if (this.sea) { this.sea.position.y = 0.1 + Math.sin(t * 0.8) * 0.08; }
    if (this.plane) { this.planeT += dt; const k = (this.planeT % 40) / 40; this.plane.position.z = -120 + k * 240; this.plane.position.y = k > 0.6 ? 1.4 + (k - 0.6) * 120 : 1.4; this.plane.rotation.x = k > 0.6 ? -0.2 : 0; }
    if (this.train) { this.trainT += dt; this.train.position.x = ((this.trainT * 12) % 220) - 40; }
    // night lamps
    const st = getState();
    const night = st.time < 7 || st.time > 19.5;
    for (const l of this.lamps) (l.material as THREE.MeshStandardMaterial).emissive.set(night ? 0xffd27a : 0x000000);
    // rain
    const raining = e.weather() === 'rain';
    if (this.rain) {
      this.rain.visible = raining;
      if (raining) {
        this.rain.position.set(e.pos.x, 0, e.pos.z);
        const arr = (this.rain.geometry.attributes.position as THREE.BufferAttribute);
        for (let i = 0; i < arr.count; i++) { let y = arr.getY(i) - dt * 25; if (y < 0) y += 30; arr.setY(i, y); }
        arr.needsUpdate = true;
      }
    }
    // nav arrow
    const nt = this.navTarget();
    this.arrow.visible = !!nt && st.settings.showHints;
    if (nt) {
      const ang = Math.atan2(nt.x - e.pos.x, nt.z - e.pos.z);
      this.arrow.position.set(e.pos.x + Math.sin(ang) * 1.6, e.pos.y + 0.25, e.pos.z + Math.cos(ang) * 1.6);
      this.arrow.rotation.y = ang;
    }
    // reach detection
    for (const p of PLACES) {
      const r = p.id === 'playa' ? 0 : p.id === 'parque' ? 14 : p.id === 'plaza' ? 10 : 6;
      let inside = false;
      if (p.id === 'playa') inside = e.pos.x < -114;
      else inside = Math.hypot(e.pos.x - p.door[0], e.pos.z - p.door[1]) < r;
      if (inside && !this.reached.has(p.id)) {
        this.reached.add(p.id);
        gameEvent({ t: 'reach', id: p.id });
        if (p.id === 'playa' && e.raz.riding) gameEvent({ t: 'reach', id: 'playa-bici' });
        bus.emit('placeName', p);
      } else if (!inside && this.reached.has(p.id) && (p.id === 'playa' ? e.pos.x > -108 : Math.hypot(e.pos.x - p.door[0], e.pos.z - p.door[1]) > r + 6)) this.reached.delete(p.id);
    }
    // keep inside land (water is shallow up to x=-150)
    if (this.fountain) this.fountain.rotation.y += dt * 0.2;
  }
}
