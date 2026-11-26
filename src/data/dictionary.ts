// Spanish → Armenian dictionary. Every entry: [spanish, armenian, emoji?]
export type Entry = { es: string; hy: string; emoji?: string; cat: string };

const raw: Record<string, [string, string, string?][]> = {
  'Las frutas — Մրգեր': [
    ['la manzana', 'խնձոր', '🍎'], ['la pera', 'տանձ', '🍐'], ['el plátano', 'բանան', '🍌'],
    ['la naranja', 'նարինջ', '🍊'], ['la uva', 'խաղող', '🍇'], ['la fresa', 'ելակ', '🍓'],
    ['la sandía', 'ձմերուկ', '🍉'], ['el melocotón', 'դեղձ', '🍑'], ['la cereza', 'բալ', '🍒'],
    ['el limón', 'կիտրոն', '🍋'],
  ],
  'Las verduras — Բանջարեղեն': [
    ['el tomate', 'լոլիկ', '🍅'], ['el pepino', 'վարունգ', '🥒'], ['la patata', 'կարտոֆիլ', '🥔'],
    ['la zanahoria', 'գազար', '🥕'], ['la cebolla', 'սոխ', '🧅'], ['el pimiento', 'պղպեղ', '🫑'],
    ['la berenjena', 'սմբուկ', '🍆'], ['el ajo', 'սխտոր', '🧄'], ['la lechuga', 'հազար', '🥬'],
    ['la col', 'կաղամբ', '🥗'],
  ],
  'Los lácteos — Կաթնամթերք': [
    ['la leche', 'կաթ', '🥛'], ['el queso', 'պանիր', '🧀'], ['el yogur', 'յոգուրտ', '🥣'],
    ['la mantequilla', 'կարագ', '🧈'], ['los huevos', 'ձվեր', '🥚'],
  ],
  'Las bebidas — Ըմպելիքներ': [
    ['el agua', 'ջուր', '💧'], ['el zumo de naranja', 'նարնջի հյութ', '🧃'], ['el refresco', 'զովացուցիչ ըմպելիք', '🥤'],
    ['el batido', 'կաթնային կոկտեյլ', '🥤'], ['el chocolate caliente', 'տաք շոկոլադ', '☕'],
  ],
  'La carne y el pescado — Միս և ձուկ': [
    ['el pollo', 'հավի միս', '🍗'], ['la carne', 'միս', '🥩'], ['el jamón', 'խոզապուխտ', '🍖'],
    ['el pescado', 'ձուկ', '🐟'], ['las salchichas', 'նրբերշիկներ', '🌭'],
  ],
  'El pan y los dulces — Հաց և քաղցրեղեն': [
    ['el pan', 'հաց', '🍞'], ['la barra de pan', 'բագետ', '🥖'], ['el cruasán', 'կրուասան', '🥐'],
    ['las galletas', 'թխվածքաբլիթներ', '🍪'], ['el chocolate', 'շոկոլադ', '🍫'], ['el helado', 'պաղպաղակ', '🍦'],
    ['los caramelos', 'կոնֆետներ', '🍬'], ['la tarta', 'տորթ', '🎂'], ['el bocadillo', 'սենդվիչ (բուտերբրոդ)', '🥪'],
    ['la tortilla', 'ձվածեղ (տորտիլյա)', '🍳'], ['la pizza', 'պիցցա', '🍕'], ['la ensalada', 'աղցան', '🥗'],
    ['la paella', 'պաելյա', '🥘'], ['las patatas fritas', 'տապակած կարտոֆիլ', '🍟'], ['la hamburguesa', 'համբուրգեր', '🍔'],
  ],
  'El fútbol — Ֆուտբոլ': [
    ['el balón', 'գնդակ', '⚽'], ['la portería', 'դարպաս', '🥅'], ['el gol', 'գոլ', '🎯'],
    ['el portero', 'դարպասապահ', '🧤'], ['el defensa', 'պաշտպան', '🛡️'], ['el delantero', 'հարձակվող', '⚡'],
    ['el centrocampista', 'կիսապաշտպան', '🔁'], ['el entrenador', 'մարզիչ', '📋'], ['el partido', 'խաղ (հանդիպում)', '🏟️'],
    ['el equipo', 'թիմ', '👥'], ['el árbitro', 'մրցավար', '🟨'], ['el estadio', 'մարզադաշտ', '🏟️'],
    ['la camiseta', 'մարզաշապիկ', '👕'], ['las botas', 'բութսեր', '👟'], ['el campo', 'խաղադաշտ', '🟩'],
    ['el penalti', '11-մետրանոց հարված', '🎯'], ['el tiro libre', 'տուգանային հարված', '🦶'], ['la copa', 'գավաթ', '🏆'],
    ['la medalla', 'մեդալ', '🏅'], ['el torneo', 'մրցաշար', '🗓️'], ['el entrenamiento', 'մարզում', '🏃'],
    ['el marcador', 'հաշվետախտակ', '🔢'], ['el córner', 'անկյունային հարված', '🚩'], ['la tarjeta amarilla', 'դեղին քարտ', '🟨'],
  ],
  'La ciudad — Քաղաք': [
    ['la calle', 'փողոց', '🛣️'], ['la plaza', 'հրապարակ', '⛲'], ['el supermercado', 'սուպերմարկետ', '🛒'],
    ['la tienda', 'խանութ', '🏬'], ['el café', 'սրճարան', '☕'], ['el restaurante', 'ռեստորան', '🍽️'],
    ['el parque', 'այգի', '🌳'], ['la escuela', 'դպրոց', '🏫'], ['la casa', 'տուն', '🏠'],
    ['el aeropuerto', 'օդանավակայան', '✈️'], ['la estación de tren', 'երկաթուղային կայարան', '🚆'], ['la playa', 'լողափ', '🏖️'],
    ['el autobús', 'ավտոբուս', '🚌'], ['la parada de autobús', 'ավտոբուսի կանգառ', '🚏'], ['la bicicleta', 'հեծանիվ', '🚲'],
    ['el semáforo', 'լուսացույց', '🚦'], ['el coche', 'մեքենա', '🚗'], ['el hotel', 'հյուրանոց', '🏨'],
    ['el billete', 'տոմս', '🎫'], ['la maleta', 'ճամպրուկ', '🧳'], ['el pasaporte', 'անձնագիր', '🛂'],
    ['la puerta de embarque', 'նստեցման ելք', '🚪'], ['el avión', 'ինքնաթիռ', '✈️'], ['el tren', 'գնացք', '🚆'],
    ['el centro de juegos', 'խաղասրահ', '🎮'], ['el puente', 'կամուրջ', '🌉'], ['el mar', 'ծով', '🌊'],
    ['el mercado', 'շուկա', '🧺'], ['el museo', 'թանգարան', '🏛️'], ['la torre', 'աշտարակ', '🗼'],
  ],
  'La casa — Տուն': [
    ['el dormitorio', 'ննջասենյակ', '🛏️'], ['la cocina', 'խոհանոց', '🍳'], ['el salón', 'հյուրասենյակ', '🛋️'],
    ['la cama', 'մահճակալ', '🛏️'], ['el armario', 'զգեստապահարան', '🚪'], ['el ordenador', 'համակարգիչ', '💻'],
    ['la mesa', 'սեղան', '🪑'], ['la silla', 'աթոռ', '🪑'], ['el calendario', 'օրացույց', '📅'],
    ['la nevera', 'սառնարան', '🧊'], ['la ventana', 'պատուհան', '🪟'], ['la puerta', 'դուռ', '🚪'],
    ['la llave', 'բանալի', '🔑'], ['el cofre', 'սնդուկ', '🧰'], ['el tesoro', 'գանձ', '💎'], ['la mochila', 'ուսապարկ', '🎒'],
    ['el desayuno', 'նախաճաշ', '🥣'], ['la bolsa de deporte', 'մարզապայուսակ', '👜'], ['la toalla', 'սրբիչ', '🧺'],
  ],
  'La ropa — Հագուստ': [
    ['los pantalones cortos', 'շորտեր', '🩳'], ['la chaqueta', 'բաճկոն', '🧥'], ['el impermeable', 'անձրևանոց', '🧥'],
    ['la gorra', 'կեպի', '🧢'], ['la bufanda', 'շարֆ', '🧣'], ['los calcetines', 'գուլպաներ', '🧦'],
    ['las zapatillas', 'մարզակոշիկներ', '👟'], ['el bañador', 'լողազգեստ', '🩱'], ['las gafas de sol', 'արևային ակնոց', '🕶️'],
    ['la sudadera', 'սվիտեր (հուդի)', '🧥'], ['los guantes', 'ձեռնոցներ', '🧤'], ['el paraguas', 'անձրևանոց (հովանոց)', '☂️'],
  ],
  'El tiempo — Եղանակ': [
    ['hace sol', 'արևոտ է', '☀️'], ['llueve', 'անձրև է գալիս', '🌧️'], ['está nublado', 'ամպամած է', '☁️'],
    ['hace frío', 'ցուրտ է', '🥶'], ['hace calor', 'շոգ է', '🥵'], ['hace viento', 'քամի է', '💨'],
    ['de día', 'ցերեկը', '🌞'], ['de noche', 'գիշերը', '🌙'], ['por la mañana', 'առավոտյան', '🌅'], ['por la tarde', 'կեսօրից հետո', '🌇'],
  ],
  'Los colores — Գույներ': [
    ['rojo', 'կարմիր', '🔴'], ['azul', 'կապույտ', '🔵'], ['verde', 'կանաչ', '🟢'], ['amarillo', 'դեղին', '🟡'],
    ['naranja', 'նարնջագույն', '🟠'], ['negro', 'սև', '⚫'], ['blanco', 'սպիտակ', '⚪'], ['gris', 'մոխրագույն', '🩶'],
    ['rosa', 'վարդագույն', '🩷'], ['morado', 'մանուշակագույն', '🟣'], ['marrón', 'շագանակագույն', '🟤'],
  ],
  'Los días — Շաբաթվա օրեր': [
    ['lunes', 'երկուշաբթի'], ['martes', 'երեքշաբթի'], ['miércoles', 'չորեքշաբթի'], ['jueves', 'հինգշաբթի'],
    ['viernes', 'ուրբաթ'], ['sábado', 'շաբաթ'], ['domingo', 'կիրակի'], ['hoy', 'այսօր'], ['ayer', 'երեկ'], ['mañana', 'վաղը'],
  ],
  'Los meses — Ամիսներ': [
    ['enero', 'հունվար'], ['febrero', 'փետրվար'], ['marzo', 'մարտ'], ['abril', 'ապրիլ'], ['mayo', 'մայիս'], ['junio', 'հունիս'],
    ['julio', 'հուլիս'], ['agosto', 'օգոստոս'], ['septiembre', 'սեպտեմբեր'], ['octubre', 'հոկտեմբեր'], ['noviembre', 'նոյեմբեր'], ['diciembre', 'դեկտեմբեր'],
  ],
  'Las preposiciones — Նախդիրներ': [
    ['a la derecha', 'աջ կողմում', '➡️'], ['a la izquierda', 'ձախ կողմում', '⬅️'], ['dentro de', 'ներսում', '📥'],
    ['fuera de', 'դրսում', '📤'], ['enfrente de', 'դիմաց', '🔄'], ['al lado de', 'կողքին', '↔️'],
    ['cerca de', 'մոտ', '📍'], ['lejos de', 'հեռու', '🗺️'], ['detrás de', 'հետևում', '🔙'],
    ['delante de', 'առջևում', '🔜'], ['entre', 'միջև', '↕️'], ['encima de', 'վրա', '⬆️'], ['debajo de', 'տակ', '⬇️'],
    ['todo recto', 'ուղիղ', '⬆️'], ['gira a la derecha', 'թեքվիր աջ', '↪️'], ['gira a la izquierda', 'թեքվիր ձախ', '↩️'],
  ],
  'Los verbos — Բայեր': [
    ['ser', 'լինել (ով/ինչ)'], ['estar', 'լինել (որտեղ/ինչպես)'], ['tener', 'ունենալ'], ['hacer', 'անել'], ['ir', 'գնալ'],
    ['jugar', 'խաղալ'], ['correr', 'վազել'], ['comer', 'ուտել'], ['beber', 'խմել'], ['comprar', 'գնել'],
    ['hablar', 'խոսել'], ['entrenar', 'մարզվել'], ['marcar', 'խփել (գոլ)'], ['pasar', 'փոխանցել'], ['saltar', 'ցատկել'],
    ['dormir', 'քնել'], ['gustar', 'դուր գալ'], ['buscar', 'փնտրել'], ['encontrar', 'գտնել'], ['viajar', 'ճանապարհորդել'],
    ['ganar', 'հաղթել'], ['perder', 'պարտվել (կորցնել)'], ['tirar', 'հարվածել (նետել)'], ['defender', 'պաշտպանել'], ['necesitar', 'կարիք ունենալ'],
  ],
  'Las personas — Մարդիկ': [
    ['el amigo', 'ընկեր'], ['la madre', 'մայր'], ['el padre', 'հայր'], ['el profesor', 'ուսուցիչ'], ['el camarero', 'մատուցող'],
    ['el cajero', 'գանձապահ'], ['el turista', 'զբոսաշրջիկ'], ['el vendedor', 'վաճառող'], ['el jugador', 'խաղացող'], ['el aficionado', 'երկրպագու'],
  ],
};

export const NUMBERS = [
  'cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez',
  'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte',
  'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve',
];
const NUM_HY = ['զրո', 'մեկ', 'երկու', 'երեք', 'չորս', 'հինգ', 'վեց', 'յոթ', 'ութ', 'ինը', 'տասը',
  'տասնմեկ', 'տասներկու', 'տասներեք', 'տասնչորս', 'տասնհինգ', 'տասնվեց', 'տասնյոթ', 'տասնութ', 'տասնինը', 'քսան'];
const TENS = ['', '', 'veinte', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
const TENS_HY = ['', 'տասը', 'քսան', 'երեսուն', 'քառասուն', 'հիսուն', 'վաթսուն', 'յոթանասուն', 'ութսուն', 'իննսուն'];

export function numEs(n: number): string {
  n = Math.round(n);
  if (n < 0) return 'menos ' + numEs(-n);
  if (n < 30) return NUMBERS[n];
  if (n < 100) { const t = Math.floor(n / 10), u = n % 10; return TENS[t] + (u ? ' y ' + NUMBERS[u] : ''); }
  if (n === 100) return 'cien';
  if (n < 200) return 'ciento ' + numEs(n - 100);
  if (n < 1000) {
    const h = Math.floor(n / 100), r = n % 100;
    const H: Record<number, string> = { 2: 'doscientos', 3: 'trescientos', 4: 'cuatrocientos', 5: 'quinientos', 6: 'seiscientos', 7: 'setecientos', 8: 'ochocientos', 9: 'novecientos' };
    return H[h] + (r ? ' ' + numEs(r) : '');
  }
  if (n < 2000) return 'mil' + (n % 1000 ? ' ' + numEs(n % 1000) : '');
  return numEs(Math.floor(n / 1000)) + ' mil' + (n % 1000 ? ' ' + numEs(n % 1000) : '');
}
export function numHy(n: number): string {
  n = Math.round(n);
  if (n <= 20) return NUM_HY[n] ?? String(n);
  if (n < 100) { const t = Math.floor(n / 10), u = n % 10; return TENS_HY[t] + (u ? NUM_HY[u] : ''); }
  return String(n);
}

export const DICT: Entry[] = [];
for (const [cat, list] of Object.entries(raw)) for (const [es, hy, emoji] of list) DICT.push({ es, hy, emoji, cat });
for (let i = 0; i <= 100; i++) DICT.push({ es: numEs(i), hy: `${numHy(i)} (${i})`, cat: 'Los números — Թվեր' });

export const CATEGORIES = [...new Set(DICT.map((d) => d.cat))];

// Phrase memory: every <Es> line registers itself so the dictionary can find whole sentences too.
const phraseMap = new Map<string, string>();
const norm = (s: string) => s.toLowerCase().replace(/[¡!¿?.,;:—"«»()]/g, '').replace(/\s+/g, ' ').trim();
const stripArticle = (s: string) => s.replace(/^(el|la|los|las|un|una|unos|unas) /, '');
for (const d of DICT) { phraseMap.set(norm(d.es), d.hy); phraseMap.set(stripArticle(norm(d.es)), d.hy); }

export function registerPhrase(es: string, hy: string) { phraseMap.set(norm(es), hy); }

export function lookup(es: string): string | undefined {
  const n = norm(es);
  return phraseMap.get(n) ?? phraseMap.get(stripArticle(n));
}

/** Word-by-word gloss for words of a sentence that are in the dictionary */
export function gloss(es: string): { w: string; hy?: string }[] {
  return es.split(/\s+/).filter(Boolean).map((w) => ({ w, hy: lookup(w) }));
}

export function findEntry(es: string) { return DICT.find((d) => norm(d.es) === norm(es) || stripArticle(norm(d.es)) === norm(es)); }

export const PRODUCT_CATS = ['Las frutas — Մրգեր', 'Las verduras — Բանջարեղեն', 'Los lácteos — Կաթնամթերք', 'Las bebidas — Ըմպելիքներ', 'La carne y el pescado — Միս և ձուկ', 'El pan y los dulces — Հաց և քաղցրեղեն'];
