// City layout shared by the 3D city, the minimap, the navigator and missions.
export type Place = { id: string; es: string; hy: string; x: number; z: number; w: number; d: number; h: number; color: string; door: [number, number]; icon: string };

export const PLACES: Place[] = [
  { id: 'casa', es: 'Casa de Raz', hy: 'Ռազի տունը', x: -70, z: -70, w: 18, d: 14, h: 8, color: '#e8e1d5', door: [-70, -62], icon: '🏠' },
  { id: 'escuela', es: 'Escuela', hy: 'Դպրոց', x: 0, z: -72, w: 34, d: 16, h: 12, color: '#c9a27a', door: [0, -63], icon: '🏫' },
  { id: 'supermercado', es: 'Supermercado', hy: 'Սուպերմարկետ', x: -72, z: 0, w: 26, d: 20, h: 9, color: '#f2f2f2', door: [-58, 0], icon: '🛒' },
  { id: 'cafe', es: 'Café Naranja', hy: '«Նարինջ» սրճարան', x: 22, z: -22, w: 12, d: 10, h: 7, color: '#ffb36b', door: [22, -16.5], icon: '☕' },
  { id: 'restaurante', es: 'Restaurante El Sol', hy: '«Արև» ռեստորան', x: -22, z: -22, w: 12, d: 10, h: 7, color: '#d16b4a', door: [-22, -16.5], icon: '🍽️' },
  { id: 'tienda', es: 'Tienda de deportes', hy: 'Սպորտային խանութ', x: 22, z: 22, w: 12, d: 10, h: 8, color: '#2b2d31', door: [22, 16.5], icon: '👟' },
  { id: 'juegos', es: 'Centro de juegos', hy: 'Խաղասրահ', x: 72, z: 0, w: 24, d: 22, h: 12, color: '#1a1a1f', door: [59, 0], icon: '🎮' },
  { id: 'estadio', es: 'Estadio RAZ 7', hy: 'RAZ 7 մարզադաշտ', x: 0, z: 74, w: 44, d: 34, h: 14, color: '#3a3d42', door: [0, 56], icon: '🏟️' },
  { id: 'entrenamiento', es: 'Base de entrenamiento', hy: 'Մարզաբազա', x: -72, z: 72, w: 26, d: 22, h: 1, color: '#3f8f3a', door: [-72, 58], icon: '⚽' },
  { id: 'estacion', es: 'Estación de tren', hy: 'Երկաթուղային կայարան', x: 72, z: 72, w: 26, d: 16, h: 10, color: '#8a6d55', door: [72, 63], icon: '🚆' },
  { id: 'aeropuerto', es: 'Aeropuerto', hy: 'Օդանավակայան', x: 132, z: 0, w: 22, d: 50, h: 11, color: '#cfd8e3', door: [120, 0], icon: '✈️' },
  { id: 'parque', es: 'Parque', hy: 'Այգի', x: 72, z: -72, w: 30, d: 30, h: 0, color: '#3a8a3a', door: [72, -56], icon: '🌳' },
  { id: 'playa', es: 'Playa', hy: 'Լողափ', x: -130, z: 0, w: 30, d: 200, h: 0, color: '#e9d39b', door: [-118, 0], icon: '🏖️' },
  { id: 'plaza', es: 'Plaza Mayor', hy: 'Կենտրոնական հրապարակ', x: 0, z: 0, w: 20, d: 20, h: 0, color: '#bdb3a3', door: [0, 0], icon: '⛲' },
];
export const placeById = (id: string) => PLACES.find((p) => p.id === id)!;

export const BUS_STOPS = [
  { id: 'plaza', es: 'Parada Plaza Mayor', hy: 'Կենտրոնական հրապարակի կանգառ', x: 8, z: 45 },
  { id: 'casa', es: 'Parada Casa', hy: 'Տան կանգառ', x: -56, z: -45 },
  { id: 'estadio', es: 'Parada Estadio', hy: 'Մարզադաշտի կանգառ', x: 25, z: 52 },
  { id: 'parque', es: 'Parada Parque', hy: 'Այգու կանգառ', x: 56, z: -45 },
  { id: 'aeropuerto', es: 'Parada Aeropuerto', hy: 'Օդանավակայանի կանգառ', x: 108, z: 12 },
  { id: 'playa', es: 'Parada Playa', hy: 'Լողափի կանգառ', x: -108, z: 12 },
];

// Hidden things: keys and chests
export const KEYS = [
  { id: 'k1', x: 15, z: -84, es: 'detrás de la escuela', hy: 'դպրոցի հետևում' },
  { id: 'k2', x: 88, z: -88, es: 'en la esquina del parque', hy: 'այգու անկյունում' },
  { id: 'k3', x: -140, z: -60, es: 'en la playa, cerca del mar', hy: 'լողափում, ծովի մոտ' },
  { id: 'k4', x: 90, z: 85, es: 'detrás de la estación', hy: 'կայարանի հետևում' },
  { id: 'k5', x: -88, z: 18, es: 'al lado del supermercado', hy: 'սուպերմարկետի կողքին' },
  { id: 'k6', x: 145, z: -35, es: 'cerca del aeropuerto', hy: 'օդանավակայանի մոտ' },
];
export const CHESTS = [
  { id: 'c1', x: -88, z: -86, coins: 40 }, { id: 'c2', x: 60, z: -86, coins: 50 }, { id: 'c3', x: -145, z: 80, coins: 60 },
  { id: 'c4', x: 30, z: 95, coins: 50 }, { id: 'c5', x: 92, z: 20, coins: 70 }, { id: 'c6', x: -30, z: 92, coins: 80 },
];
