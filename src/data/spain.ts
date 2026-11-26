export type Landmark = { kind: 'arch' | 'palace' | 'tower' | 'spires' | 'dome' | 'stadium' | 'lighthouse' | 'castle' | 'museum' | 'bridge' | 'market' | 'plaza'; x: number; z: number; es: string; hy: string };
export type Hidden = { x: number; z: number; es: string; hy: string; whereEs: string; whereHy: string; emoji: string };
export type Q = { q: [string, string]; options: [string, string][]; correct: number };
export type CityCfg = {
  id: string; es: string; hy: string; mapX: number; mapY: number; sea: 'none' | 'east' | 'south' | 'north'; river?: boolean;
  ground: number; buildings: string[]; descEs: string; descHy: string; weatherEs: string; weatherHy: string; hot: boolean;
  landmarks: Landmark[]; hidden: Hidden[]; local: { name: string; quiz: Q[] }; cost: number;
};

export const CITIES: CityCfg[] = [
  {
    id: 'madrid', es: 'Madrid', hy: 'Մադրիդ', mapX: 50, mapY: 47, sea: 'none', ground: 0xb7a98f, buildings: ['#e6d3b3', '#d9b99b', '#f0e2c8'], cost: 30, hot: true,
    descEs: 'La capital de España. Tiene un gran estadio, calles bonitas y muchas tiendas.', descHy: 'Իսպանիայի մայրաքաղաքը։ Ունի մեծ մարզադաշտ, գեղեցիկ փողոցներ և շատ խանութներ։',
    weatherEs: 'En Madrid hace calor y sol.', weatherHy: 'Մադրիդում շոգ է և արևոտ։',
    landmarks: [
      { kind: 'arch', x: 0, z: -30, es: 'la Puerta de Alcalá', hy: 'Ալկալայի դարպասը' },
      { kind: 'palace', x: -35, z: 10, es: 'el Palacio Real', hy: 'Թագավորական պալատը' },
      { kind: 'stadium', x: 35, z: 20, es: 'el estadio de Madrid', hy: 'Մադրիդի մարզադաշտը' },
      { kind: 'plaza', x: 0, z: 15, es: 'la Plaza Mayor de Madrid', hy: 'Մադրիդի Կենտրոնական հրապարակը' },
    ],
    hidden: [
      { x: 8, z: -30, es: 'la bufanda', hy: 'շարֆ', emoji: '🧣', whereEs: 'al lado de la Puerta de Alcalá', whereHy: 'Ալկալայի դարպասի կողքին' },
      { x: -35, z: 22, es: 'la entrada', hy: 'տոմս (մուտքի)', emoji: '🎟️', whereEs: 'delante del Palacio Real', whereHy: 'Թագավորական պալատի առջևում' },
      { x: 35, z: 36, es: 'el balón firmado', hy: 'ստորագրված գնդակ', emoji: '⚽', whereEs: 'detrás del estadio', whereHy: 'մարզադաշտի հետևում' },
    ],
    local: { name: 'Lucía', quiz: [
      { q: ['¿Cuál es la capital de España?', 'Ո՞րն է Իսպանիայի մայրաքաղաքը։'], options: [['Madrid', 'Մադրիդ'], ['Bilbao', 'Բիլբաո'], ['Málaga', 'Մալագա']], correct: 0 },
      { q: ['¿Dónde está la Puerta de Alcalá?', 'Որտե՞ղ է Ալկալայի դարպասը։'], options: [['Está en Madrid.', 'Մադրիդում է։'], ['Está en la playa.', 'Լողափում է։'], ['Está en Sevilla.', 'Սևիլիայում է։']], correct: 0 },
      { q: ['¿Qué tiempo hace en Madrid en verano?', 'Ինչպիսի՞ եղանակ է Մադրիդում ամռանը։'], options: [['Hace mucho frío.', 'Շատ ցուրտ է։'], ['Hace mucho calor.', 'Շատ շոգ է։'], ['Nieva siempre.', 'Միշտ ձյուն է գալիս։']], correct: 1 },
    ] },
  },
  {
    id: 'barcelona', es: 'Barcelona', hy: 'Բարսելոնա', mapX: 82, mapY: 30, sea: 'east', ground: 0xc9b99a, buildings: ['#f2e6d0', '#e8c9a0', '#dcd0c0'], cost: 35, hot: true,
    descEs: 'Una ciudad junto al mar, con playa y una arquitectura muy original.', descHy: 'Ծովափնյա քաղաք՝ լողափով և շատ յուրօրինակ ճարտարապետությամբ։',
    weatherEs: 'En Barcelona hace sol y un poco de viento.', weatherHy: 'Բարսելոնայում արևոտ է և մի փոքր քամի։',
    landmarks: [
      { kind: 'spires', x: -20, z: -25, es: 'la basílica de las torres', hy: 'աշտարակներով բազիլիկը' },
      { kind: 'stadium', x: -30, z: 25, es: 'el gran estadio', hy: 'մեծ մարզադաշտը' },
      { kind: 'plaza', x: 5, z: 0, es: 'la plaza con mosaicos', hy: 'խճանկարներով հրապարակը' },
    ],
    hidden: [
      { x: 45, z: 20, es: 'la concha', hy: 'խխունջի խեցի', emoji: '🐚', whereEs: 'en la playa, cerca del mar', whereHy: 'լողափում՝ ծովի մոտ' },
      { x: -20, z: -12, es: 'la postal', hy: 'բացիկ', emoji: '💌', whereEs: 'delante de la basílica', whereHy: 'բազիլիկի առջևում' },
      { x: -42, z: 25, es: 'la camiseta', hy: 'մարզաշապիկ', emoji: '👕', whereEs: 'a la izquierda del estadio', whereHy: 'մարզադաշտից ձախ' },
    ],
    local: { name: 'Jordi', quiz: [
      { q: ['¿Barcelona está cerca del mar?', 'Բարսելոնան ծովի մո՞տ է։'], options: [['Sí, está al lado del mar.', 'Այո, ծովի կողքին է։'], ['No, está muy lejos del mar.', 'Ոչ, ծովից շատ հեռու է։']], correct: 0 },
      { q: ['¿Qué hay en la playa?', 'Ի՞նչ կա լողափում։'], options: [['Hay arena y agua.', 'Ավազ և ջուր կա։'], ['Hay nieve.', 'Ձյուն կա։'], ['Hay un aeropuerto.', 'Օդանավակայան կա։']], correct: 0 },
      { q: ['¿Cuántas torres ves en la basílica?', 'Քանի՞ աշտարակ ես տեսնում բազիլիկում։'], options: [['Dos', 'Երկու'], ['Cuatro', 'Չորս'], ['Diez', 'Տասը']], correct: 1 },
    ] },
  },
  {
    id: 'valencia', es: 'Valencia', hy: 'Վալենսիա', mapX: 70, mapY: 55, sea: 'east', ground: 0xd8c7a0, buildings: ['#f5f0e6', '#e0d4bc', '#fbe8c8'], cost: 30, hot: true,
    descEs: 'Ciudad del mar, de las naranjas y de la paella. Tiene un mercado enorme.', descHy: 'Ծովի, նարինջների և պաելյայի քաղաք։ Ունի հսկայական շուկա։',
    weatherEs: 'En Valencia hace calor.', weatherHy: 'Վալենսիայում շոգ է։',
    landmarks: [
      { kind: 'market', x: -20, z: 0, es: 'el Mercado Central', hy: 'Կենտրոնական շուկան' },
      { kind: 'dome', x: 15, z: -25, es: 'la Ciudad de las Ciencias', hy: 'Գիտությունների քաղաքը' },
      { kind: 'plaza', x: 0, z: 25, es: 'la plaza de los naranjos', hy: 'նարնջենիների հրապարակը' },
    ],
    hidden: [
      { x: -20, z: 13, es: 'la naranja dorada', hy: 'ոսկե նարինջ', emoji: '🍊', whereEs: 'enfrente del mercado', whereHy: 'շուկայի դիմաց' },
      { x: 28, z: -25, es: 'el telescopio', hy: 'աստղադիտակ', emoji: '🔭', whereEs: 'al lado de la cúpula', whereHy: 'գմբեթի կողքին' },
      { x: 45, z: -10, es: 'la sombrilla', hy: 'արևանոց', emoji: '⛱️', whereEs: 'en la playa', whereHy: 'լողափում' },
    ],
    local: { name: 'Amparo', quiz: [
      { q: ['¿Qué fruta es famosa en Valencia?', 'Ո՞ր միրգն է հայտնի Վալենսիայում։'], options: [['La naranja', 'Նարինջը'], ['La sandía', 'Ձմերուկը'], ['La pera', 'Տանձը']], correct: 0 },
      { q: ['¿Qué plato es típico de Valencia?', 'Ո՞ր ուտեստն է բնորոշ Վալենսիային։'], options: [['La pizza', 'Պիցցան'], ['La paella', 'Պաելյան'], ['La hamburguesa', 'Համբուրգերը']], correct: 1 },
      { q: ['¿Dónde compras fruta fresca?', 'Որտե՞ղ ես գնում թարմ միրգ։'], options: [['En el mercado', 'Շուկայում'], ['En el estadio', 'Մարզադաշտում'], ['En el aeropuerto', 'Օդանավակայանում']], correct: 0 },
    ] },
  },
  {
    id: 'sevilla', es: 'Sevilla', hy: 'Սևիլիա', mapX: 30, mapY: 78, sea: 'none', river: true, ground: 0xd9c08f, buildings: ['#fff7e6', '#f6d9a8', '#ffffff'], cost: 35, hot: true,
    descEs: 'Ciudad histórica con calles antiguas, una torre alta y parques con naranjos.', descHy: 'Պատմական քաղաք՝ հին փողոցներով, բարձր աշտարակով և նարնջենիներով այգիներով։',
    weatherEs: 'En Sevilla hace mucho calor.', weatherHy: 'Սևիլիայում շատ շոգ է։',
    landmarks: [
      { kind: 'tower', x: 0, z: -25, es: 'la torre alta', hy: 'բարձր աշտարակը' },
      { kind: 'plaza', x: -25, z: 20, es: 'la Plaza de España', hy: 'Իսպանիայի հրապարակը' },
      { kind: 'bridge', x: 30, z: 10, es: 'el puente sobre el río', hy: 'գետի վրայի կամուրջը' },
    ],
    hidden: [
      { x: 0, z: -13, es: 'el abanico', hy: 'հովհար', emoji: '🪭', whereEs: 'delante de la torre', whereHy: 'աշտարակի առջևում' },
      { x: -38, z: 20, es: 'la guitarra', hy: 'կիթառ', emoji: '🎸', whereEs: 'a la izquierda de la plaza', whereHy: 'հրապարակից ձախ' },
      { x: 30, z: 22, es: 'el sombrero', hy: 'գլխարկ', emoji: '👒', whereEs: 'cerca del puente', whereHy: 'կամրջի մոտ' },
    ],
    local: { name: 'Manuel', quiz: [
      { q: ['¿Cómo es la torre?', 'Ինչպիսի՞ն է աշտարակը։'], options: [['Es muy alta.', 'Շատ բարձր է։'], ['Es muy pequeña.', 'Շատ փոքր է։']], correct: 0 },
      { q: ['¿Qué hay entre las dos orillas?', 'Ի՞նչ կա երկու ափերի միջև։'], options: [['Un río', 'Գետ'], ['Un supermercado', 'Սուպերմարկետ'], ['Una montaña', 'Լեռ']], correct: 0 },
      { q: ['Ayer visité la torre. ¿Cuándo visitaste la torre?', 'Երեկ այցելեցի աշտարակը։ Ե՞րբ այցելեցիր։'], options: [['Ayer', 'Երեկ'], ['Mañana', 'Վաղը'], ['Nunca', 'Երբեք']], correct: 0 },
    ] },
  },
  {
    id: 'santander', es: 'Santander', hy: 'Սանտանդեր', mapX: 40, mapY: 12, sea: 'north', ground: 0x7fae6e, buildings: ['#f0f0f0', '#d7e3ea', '#e9e2d0'], cost: 30, hot: false,
    descEs: 'Ciudad del norte con playas preciosas, un faro y un palacio junto al mar.', descHy: 'Հյուսիսային քաղաք՝ գեղեցիկ լողափերով, փարոսով և ծովափնյա պալատով։',
    weatherEs: 'En Santander está nublado y hace fresco.', weatherHy: 'Սանտանդերում ամպամած է և զով։',
    landmarks: [
      { kind: 'lighthouse', x: -35, z: -35, es: 'el faro', hy: 'փարոսը' },
      { kind: 'palace', x: 25, z: -30, es: 'el palacio junto al mar', hy: 'ծովափնյա պալատը' },
      { kind: 'plaza', x: 0, z: 20, es: 'el paseo marítimo', hy: 'ծովափնյա զբոսայգին' },
    ],
    hidden: [
      { x: -30, z: -35, es: 'el ancla', hy: 'խարիսխ', emoji: '⚓', whereEs: 'al lado del faro', whereHy: 'փարոսի կողքին' },
      { x: 25, z: -18, es: 'la cometa', hy: 'օդապարիկ (օձ)', emoji: '🪁', whereEs: 'delante del palacio', whereHy: 'պալատի առջևում' },
      { x: -10, z: -45, es: 'la estrella de mar', hy: 'ծովաստղ', emoji: '⭐', whereEs: 'en la arena, cerca del agua', whereHy: 'ավազի վրա՝ ջրի մոտ' },
    ],
    local: { name: 'Carmen', quiz: [
      { q: ['¿Qué tiempo hace hoy en Santander?', 'Ինչպիսի՞ եղանակ է այսօր Սանտանդերում։'], options: [['Está nublado.', 'Ամպամած է։'], ['Hace cuarenta grados.', 'Քառասուն աստիճան է։']], correct: 0 },
      { q: ['¿Qué ropa necesitas aquí?', 'Ի՞նչ հագուստ է քեզ պետք այստեղ։'], options: [['Una chaqueta', 'Բաճկոն'], ['Solo un bañador', 'Միայն լողազգեստ']], correct: 0 },
      { q: ['¿Qué hay al lado del mar?', 'Ի՞նչ կա ծովի կողքին։'], options: [['Un faro', 'Փարոս'], ['Un desierto', 'Անապատ']], correct: 0 },
    ] },
  },
  {
    id: 'malaga', es: 'Málaga', hy: 'Մալագա', mapX: 42, mapY: 88, sea: 'south', ground: 0xd9c59a, buildings: ['#fffaf0', '#f8e3c4', '#efe6d8'], cost: 35, hot: true,
    descEs: 'Ciudad del sur con un paseo marítimo, palmeras, cafés y un castillo en la colina.', descHy: 'Հարավային քաղաք՝ ծովափնյա զբոսայգով, արմավենիներով, սրճարաններով և բլրի վրա ամրոցով։',
    weatherEs: 'En Málaga hace sol casi todo el año.', weatherHy: 'Մալագայում արևոտ է գրեթե ամբողջ տարին։',
    landmarks: [
      { kind: 'castle', x: -30, z: -20, es: 'el castillo en la colina', hy: 'բլրի վրայի ամրոցը' },
      { kind: 'plaza', x: 15, z: 10, es: 'el café del puerto', hy: 'նավահանգստի սրճարանը' },
      { kind: 'lighthouse', x: 40, z: 35, es: 'el faro del puerto', hy: 'նավահանգստի փարոսը' },
    ],
    hidden: [
      { x: -18, z: -20, es: 'la llave antigua', hy: 'հին բանալի', emoji: '🗝️', whereEs: 'a la derecha del castillo', whereHy: 'ամրոցից աջ' },
      { x: 15, z: 22, es: 'la taza', hy: 'բաժակ', emoji: '☕', whereEs: 'delante del café', whereHy: 'սրճարանի առջևում' },
      { x: 30, z: 35, es: 'las gafas de sol', hy: 'արևային ակնոց', emoji: '🕶️', whereEs: 'cerca del faro', whereHy: 'փարոսի մոտ' },
    ],
    local: { name: 'Antonio', quiz: [
      { q: ['¿Dónde está el castillo?', 'Որտե՞ղ է ամրոցը։'], options: [['Encima de la colina', 'Բլրի վրա'], ['Debajo del mar', 'Ծովի տակ']], correct: 0 },
      { q: ['¿Qué pides en el café?', 'Ի՞նչ ես պատվիրում սրճարանում։'], options: [['Un zumo de naranja, por favor.', 'Նարնջի հյութ, խնդրում եմ։'], ['Un billete de avión.', 'Ավիատոմս։']], correct: 0 },
      { q: ['Mañana iré a la playa. ¿Qué harás mañana?', 'Վաղը կգնամ լողափ։ Ի՞նչ կանես վաղը։'], options: [['Iré a la playa.', 'Կգնամ լողափ։'], ['Fui a la playa.', 'Գնացի լողափ։']], correct: 0 },
    ] },
  },
  {
    id: 'bilbao', es: 'Bilbao', hy: 'Բիլբաո', mapX: 52, mapY: 14, sea: 'none', river: true, ground: 0x8fae7e, buildings: ['#cfd8dc', '#b0bec5', '#eceff1'], cost: 30, hot: false,
    descEs: 'Ciudad moderna con un río, puentes y un museo de metal brillante. ¡Llena de enigmas!', descHy: 'Ժամանակակից քաղաք՝ գետով, կամուրջներով և փայլուն մետաղե թանգարանով։ Լի է հանելուկներով։',
    weatherEs: 'En Bilbao llueve a menudo.', weatherHy: 'Բիլբաոյում հաճախ անձրև է գալիս։',
    landmarks: [
      { kind: 'museum', x: 20, z: -20, es: 'el museo de metal', hy: 'մետաղե թանգարանը' },
      { kind: 'bridge', x: -15, z: 0, es: 'el puente rojo', hy: 'կարմիր կամուրջը' },
      { kind: 'stadium', x: -30, z: 30, es: 'el estadio del río', hy: 'գետափնյա մարզադաշտը' },
    ],
    hidden: [
      { x: 20, z: -6, es: 'el paraguas', hy: 'անձրևանոց', emoji: '☂️', whereEs: 'delante del museo', whereHy: 'թանգարանի առջևում' },
      { x: -15, z: 12, es: 'el mapa', hy: 'քարտեզ', emoji: '🗺️', whereEs: 'cerca del puente rojo', whereHy: 'կարմիր կամրջի մոտ' },
      { x: -30, z: 16, es: 'el silbato', hy: 'սուլիչ', emoji: '📯', whereEs: 'enfrente del estadio', whereHy: 'մարզադաշտի դիմաց' },
    ],
    local: { name: 'Iker', quiz: [
      { q: ['Enigma: Tengo agua pero no soy un vaso. Paso por Bilbao. ¿Qué soy?', 'Հանելուկ՝ ջուր ունեմ, բայց բաժակ չեմ։ Անցնում եմ Բիլբաոյով։ Ի՞նչ եմ ես։'], options: [['El río', 'Գետը'], ['El museo', 'Թանգարանը'], ['El balón', 'Գնդակը']], correct: 0 },
      { q: ['Enigma: Soy de metal y brillo. Dentro hay arte. ¿Qué soy?', 'Հանելուկ՝ մետաղից եմ և փայլում եմ։ Ներսում արվեստ կա։ Ի՞նչ եմ ես։'], options: [['El puente', 'Կամուրջը'], ['El museo', 'Թանգարանը']], correct: 1 },
      { q: ['Enigma: Si llueve, me abres. ¿Qué soy?', 'Հանելուկ՝ եթե անձրև է գալիս, ինձ բացում ես։ Ի՞նչ եմ ես։'], options: [['El paraguas', 'Անձրևանոցը'], ['La nevera', 'Սառնարանը']], correct: 0 },
    ] },
  },
];
export const cityById = (id: string) => CITIES.find((c) => c.id === id)!;
