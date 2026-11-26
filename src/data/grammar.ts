// Grammar woven into game situations. Each question: Spanish + Armenian, options with translations,
// or a "build" task where the player orders words into a sentence.
export type Opt = [string, string];
export type GQ =
  | { kind: 'choice'; ctx?: [string, string]; q: [string, string]; options: Opt[]; correct: number; explain?: [string, string] }
  | { kind: 'build'; ctx?: [string, string]; q: [string, string]; answer: string; hy: string; extra?: string[] };
export type Topic = { id: string; es: string; hy: string; icon: string; scene: [string, string]; qs: GQ[] };

const c = (q: [string, string], options: Opt[], correct: number, explain?: [string, string], ctx?: [string, string]): GQ => ({ kind: 'choice', q, options, correct, explain, ctx });
const b = (q: [string, string], answer: string, hy: string, extra?: string[]): GQ => ({ kind: 'build', q, answer, hy, extra });

export const TOPICS: Topic[] = [
  { id: 'presente', es: 'Presente de indicativo', hy: 'Ներկա ժամանակ', icon: '⏱️', scene: ['En el vestuario, antes del entrenamiento.', 'Հանդերձարանում՝ մարզումից առաջ։'], qs: [
    c(['Yo ___ al fútbol todos los días.', 'Ես ամեն օր ֆուտբոլ ___ ։'], [['juego', 'խաղում եմ'], ['juegas', 'խաղում ես'], ['juegan', 'խաղում են']], 0, ['jugar → yo juego', 'jugar → ես խաղում եմ']),
    c(['Raz ___ muy rápido.', 'Ռազը շատ արագ ___ ։'], [['corro', 'վազում եմ'], ['corre', 'վազում է'], ['corremos', 'վազում ենք']], 1),
    c(['Nosotros ___ en el estadio.', 'Մենք մարզադաշտում ___ ։'], [['entrenamos', 'մարզվում ենք'], ['entrena', 'մարզվում է'], ['entreno', 'մարզվում եմ']], 0),
    c(['¿Tú ___ agua después del partido?', 'Դու խաղից հետո ջուր ___ ։'], [['bebe', 'խմում է'], ['bebes', 'խմում ես'], ['bebo', 'խմում եմ']], 1),
    b(['Ordena: «Ես ապրում եմ Մադրիդում»', 'Դասավորի՛ր նախադասությունը'], 'Yo vivo en Madrid', 'Ես ապրում եմ Մադրիդում', ['vives']),
    b(['Ordena: «Մենք խաղում ենք ֆուտբոլ»', 'Դասավորի՛ր'], 'Nosotros jugamos al fútbol', 'Մենք ֆուտբոլ ենք խաղում', ['juega']),
  ] },
  { id: 'perfecto', es: 'Pretérito Perfecto', hy: 'Անցյալ կատարյալ (այսօր)', icon: '✅', scene: ['El entrenador pregunta qué has hecho hoy.', 'Մարզիչը հարցնում է, թե ինչ ես արել այսօր։'], qs: [
    c(['¿Qué has hecho hoy?', 'Ի՞նչ ես արել այսօր։'], [['He entrenado esta mañana.', 'Այսօր առավոտյան մարզվել եմ։'], ['Entrenaré mañana.', 'Վաղը կմարզվեմ։'], ['Entrenaba siempre.', 'Միշտ մարզվում էի։']], 0),
    c(['Hoy ___ dos goles.', 'Այսօր երկու գոլ ___ ։'], [['he marcado', 'խփել եմ'], ['marcaré', 'կխփեմ'], ['marcaba', 'խփում էի']], 0),
    c(['¿Has comido ya?', 'Արդեն կերե՞լ ես։'], [['Sí, ya he comido.', 'Այո, արդեն կերել եմ։'], ['Sí, comeré.', 'Այո, կուտեմ։']], 0),
    c(['Esta semana nosotros ___ tres partidos.', 'Այս շաբաթ մենք երեք խաղ ___ ։'], [['hemos jugado', 'խաղացել ենք'], ['jugamos mañana', 'վաղը խաղում ենք'], ['jugaremos', 'կխաղանք']], 0),
    b(['Ordena: «Ես այսօր մարզվել եմ»', 'Դասավորի՛ր'], 'Hoy he entrenado mucho', 'Այսօր ես շատ եմ մարզվել', ['entreno']),
  ] },
  { id: 'indefinido', es: 'Pretérito Indefinido', hy: 'Անցյալ կատարյալ (երեկ)', icon: '📆', scene: ['Después del partido de ayer.', 'Երեկվա խաղից հետո։'], qs: [
    c(['¿Qué hiciste ayer?', 'Ի՞նչ արեցիր երեկ։'], [['Ayer jugué un partido.', 'Երեկ խաղ խաղացի։'], ['Mañana juego.', 'Վաղը խաղում եմ։'], ['Juego ahora.', 'Հիմա խաղում եմ։']], 0),
    c(['¿Cuántos goles marcaste?', 'Քանի՞ գոլ խփեցիր։'], [['Marqué dos goles.', 'Երկու գոլ խփեցի։'], ['Marco dos goles.', 'Երկու գոլ եմ խփում։'], ['Marcaré dos goles.', 'Երկու գոլ կխփեմ։']], 0),
    c(['El sábado pasado ___ a Barcelona.', 'Անցյալ շաբաթ Բարսելոնա ___ ։'], [['fui', 'գնացի'], ['voy', 'գնում եմ'], ['iré', 'կգնամ']], 0),
    c(['Ayer Raz ___ el autobús.', 'Երեկ Ռազը ավտոբուս ___ ։'], [['tomó', 'նստեց'], ['toma', 'նստում է'], ['tomará', 'կնստի']], 0),
    b(['Ordena: «Երեկ ես երեք գոլ խփեցի»', 'Դասավորի՛ր'], 'Ayer marqué tres goles', 'Երեկ ես երեք գոլ խփեցի', ['marco']),
  ] },
  { id: 'imperfecto', es: 'Pretérito Imperfecto', hy: 'Անցյալ անկատար', icon: '🕰️', scene: ['El abuelo cuenta cómo era el fútbol antes.', 'Պապիկը պատմում է, թե ինչպիսին էր ֆուտբոլը առաջ։'], qs: [
    c(['¿Cómo era el partido?', 'Ինչպիսի՞ն էր խաղը։'], [['Era muy emocionante.', 'Շատ հուզիչ էր։'], ['Será emocionante.', 'Հուզիչ կլինի։']], 0),
    c(['Cuando era pequeño, ___ en el parque.', 'Երբ փոքր էի, այգում ___ ։'], [['jugaba', 'խաղում էի'], ['jugaré', 'կխաղամ'], ['he jugado', 'խաղացել եմ']], 0),
    c(['Antes, el estadio ___ muy pequeño.', 'Առաջ մարզադաշտը շատ փոքր ___ ։'], [['era', 'էր'], ['es', 'է'], ['será', 'կլինի']], 0),
    c(['Mientras yo corría, ___ .', 'Մինչ ես վազում էի, ___ ։'], [['llovía', 'անձրև էր գալիս'], ['lloverá', 'անձրև կգա']], 0),
    b(['Ordena: «Առաջ ես ամեն օր վազում էի»', 'Դասավորի՛ր'], 'Antes corría todos los días', 'Առաջ ես ամեն օր վազում էի', ['corro']),
  ] },
  { id: 'futuro', es: 'Futuro Simple', hy: 'Ապառնի ժամանակ', icon: '🚀', scene: ['Planes para mañana.', 'Վաղվա պլանները։'], qs: [
    c(['¿Qué harás mañana?', 'Ի՞նչ կանես վաղը։'], [['Mañana jugaré un partido.', 'Վաղը խաղ կխաղամ։'], ['Ayer jugué.', 'Երեկ խաղացի։']], 0),
    c(['El domingo nosotros ___ a Valencia.', 'Կիրակի մենք Վալենսիա ___ ։'], [['viajaremos', 'կմեկնենք'], ['viajamos ayer', 'երեկ մեկնեցինք']], 0),
    c(['Mañana ___ sol.', 'Վաղը արևոտ ___ ։'], [['hará', 'կլինի'], ['hizo', 'էր']], 0),
    c(['Algún día Raz ___ una estrella.', 'Մի օր Ռազը աստղ ___ ։'], [['será', 'կդառնա'], ['era', 'էր']], 0),
    b(['Ordena: «Վաղը ես կգնամ մարզադաշտ»', 'Դասավորի՛ր'], 'Mañana iré al estadio', 'Վաղը ես կգնամ մարզադաշտ', ['fui']),
  ] },
  { id: 'verbos', es: 'Ser, estar, tener, hacer, ir', hy: 'Հիմնական բայեր', icon: '🔑', scene: ['Presentándote al nuevo equipo.', 'Ներկայանում ես նոր թիմին։'], qs: [
    c(['Yo ___ Raz y ___ doce años.', 'Ես Ռազն ___ և տասներկու տարեկան ___ ։'], [['soy / tengo', 'եմ / եմ (ունեմ)'], ['estoy / soy', 'գտնվում եմ / եմ'], ['tengo / hago', 'ունեմ / անում եմ']], 0, ['ser = ով ես; tener … años = տարիք', 'ser — ինքնություն, tener años — տարիք']),
    c(['¿Dónde ___ el estadio?', 'Որտե՞ղ ___ մարզադաշտը։'], [['está', 'գտնվում է'], ['es', 'է'], ['tiene', 'ունի']], 0, ['estar = որտեղ', 'estar — տեղ']),
    c(['Hoy ___ mucho calor.', 'Այսօր շատ շոգ ___ ։'], [['hace', 'է (անում է)'], ['es', 'է'], ['va', 'գնում է']], 0),
    c(['Nosotros ___ al supermercado.', 'Մենք սուպերմարկետ ___ ։'], [['vamos', 'գնում ենք'], ['somos', 'ենք'], ['hacemos', 'անում ենք']], 0),
    c(['¿Cómo ___ ? — ___ cansado.', 'Ինչպե՞ս ես։ — Հոգնած եմ։'], [['estás / Estoy', 'ես / եմ (վիճակ)'], ['eres / Soy', 'ես / եմ (ինքնություն)']], 0),
    b(['Ordena: «Ես պատրաստ եմ»', 'Դասավորի՛ր'], 'Yo estoy preparado', 'Ես պատրաստ եմ', ['soy']),
  ] },
  { id: 'gustar', es: 'Gustar', hy: 'Դուր գալ', icon: '❤️', scene: ['Hablando con un amigo en el café.', 'Զրուցում ես ընկերոջ հետ սրճարանում։'], qs: [
    c(['A mí ___ el fútbol.', 'Ինձ ֆուտբոլը ___ ։'], [['me gusta', 'դուր է գալիս'], ['me gustan', 'դուր են գալիս'], ['te gusta', 'քեզ դուր է գալիս']], 0),
    c(['A Raz ___ las fresas.', 'Ռազին ելակները ___ ։'], [['le gustan', 'դուր են գալիս'], ['le gusta', 'դուր է գալիս'], ['me gustan', 'ինձ դուր են գալիս']], 0, ['plural → gustan', 'հոգնակի → gustan']),
    c(['¿Te gusta nadar?', 'Քեզ դուր գալի՞ս է լողալը։'], [['Sí, me gusta mucho.', 'Այո, շատ է դուր գալիս։'], ['Sí, te gusta.', 'Այո, քեզ դուր է գալիս։']], 0),
    c(['A nosotros ___ los partidos.', 'Մեզ խաղերը ___ ։'], [['nos gustan', 'դուր են գալիս'], ['les gusta', 'նրանց դուր է գալիս']], 0),
    b(['Ordena: «Ինձ դուր է գալիս պաղպաղակը»', 'Դասավորի՛ր'], 'Me gusta el helado', 'Ինձ դուր է գալիս պաղպաղակը', ['gustan']),
  ] },
  { id: 'tenerque', es: 'Tener que + infinitivo', hy: 'Պետք է + անորոշ դերբայ', icon: '📋', scene: ['Tu lista de tareas del día.', 'Օրվա գործերի ցուցակը։'], qs: [
    c(['Tengo que comprar fruta.', 'Ես պետք է միրգ գնեմ։'], [['Tengo que comprar fruta.', 'Պետք է միրգ գնեմ։'], ['Tengo comprar fruta.', '(սխալ)'], ['Tengo de comprar.', '(սխալ)']], 0),
    c(['Raz ___ entrenar hoy.', 'Ռազն այսօր պետք է մարզվի։'], [['tiene que', 'պետք է'], ['tiene', 'ունի'], ['es que', 'այն է, որ']], 0),
    c(['Nosotros ___ llegar a tiempo.', 'Մենք պետք է ժամանակին հասնենք։'], [['tenemos que', 'պետք է'], ['tienen que', 'նրանք պետք է']], 0),
    c(['Llueve. ¿Qué tienes que llevar?', 'Անձրև է։ Ի՞նչ պետք է վերցնես։'], [['Tengo que llevar un paraguas.', 'Պետք է անձրևանոց վերցնեմ։'], ['Tengo que llevar un bañador.', 'Պետք է լողազգեստ վերցնեմ։']], 0),
    b(['Ordena: «Ես պետք է գնամ դպրոց»', 'Դասավորի՛ր'], 'Tengo que ir a la escuela', 'Ես պետք է գնամ դպրոց', ['tienes']),
  ] },
  { id: 'gerundio', es: 'Estar + gerundio', hy: 'Հիմա կատարվող գործողություն', icon: '🔄', scene: ['¿Qué está pasando ahora en el campo?', 'Ի՞նչ է հիմա կատարվում դաշտում։'], qs: [
    c(['Raz ___ con el balón.', 'Ռազը հիմա վազում է գնդակով։'], [['está corriendo', 'վազում է (հիմա)'], ['corrió', 'վազեց'], ['correrá', 'կվազի']], 0),
    c(['¿Qué estás haciendo?', 'Ի՞նչ ես անում հիմա։'], [['Estoy entrenando.', 'Մարզվում եմ։'], ['Entrené.', 'Մարզվեցի։']], 0),
    c(['Los aficionados ___ .', 'Երկրպագուները հիմա երգում են։'], [['están cantando', 'երգում են'], ['cantaron', 'երգեցին']], 0),
    c(['Ahora ___ . ¡Coge el paraguas!', 'Հիմա անձրև է գալիս։ Վերցրո՛ւ անձրևանոցը։'], [['está lloviendo', 'անձրև է գալիս'], ['llovió', 'անձրև եկավ']], 0),
    b(['Ordena: «Ես հիմա ուտում եմ»', 'Դասավորի՛ր'], 'Estoy comiendo ahora', 'Ես հիմա ուտում եմ', ['comí']),
  ] },
  { id: 'dias', es: 'Los días de la semana', hy: 'Շաբաթվա օրերը', icon: '🗓️', scene: ['Mirando el calendario de entrenamientos.', 'Նայում ես մարզումների օրացույցին։'], qs: [
    c(['¿Qué día va después del lunes?', 'Ո՞ր օրն է երկուշաբթիից հետո։'], [['martes', 'երեքշաբթի'], ['jueves', 'հինգշաբթի'], ['domingo', 'կիրակի']], 0),
    c(['El partido es el ___ (Շաբաթ).', 'Խաղը շաբաթ օրն է։'], [['sábado', 'շաբաթ'], ['viernes', 'ուրբաթ'], ['miércoles', 'չորեքշաբթի']], 0),
    c(['¿Qué día no hay escuela?', 'Ո՞ր օրը դպրոց չկա։'], [['domingo', 'կիրակի'], ['lunes', 'երկուշաբթի'], ['martes', 'երեքշաբթի']], 0),
    c(['Hoy es jueves. Mañana es ___ .', 'Այսօր հինգշաբթի է։ Վաղը ___ է։'], [['viernes', 'ուրբաթ'], ['miércoles', 'չորեքշաբթի']], 0),
    b(['Ordena: «Երկուշաբթի օրը մարզում ունեմ»', 'Դասավորի՛ր'], 'El lunes tengo entrenamiento', 'Երկուշաբթի օրը մարզում ունեմ', ['martes']),
  ] },
  { id: 'meses', es: 'Los meses del año', hy: 'Տարվա ամիսները', icon: '📅', scene: ['Planificando el torneo.', 'Պլանավորում ես մրցաշարը։'], qs: [
    c(['El primer mes del año es ___ .', 'Տարվա առաջին ամիսը ___ է։'], [['enero', 'հունվար'], ['marzo', 'մարտ'], ['junio', 'հունիս']], 0),
    c(['En ___ hace mucho calor en España.', '___ ամսին Իսպանիայում շատ շոգ է։'], [['agosto', 'օգոստոս'], ['diciembre', 'դեկտեմբեր']], 0),
    c(['Después de abril va ___ .', 'Ապրիլից հետո ___ է։'], [['mayo', 'մայիս'], ['marzo', 'մարտ']], 0),
    c(['La Navidad es en ___ .', 'Սուրբ Ծնունդը ___ ամսին է (Իսպանիայում)։'], [['diciembre', 'դեկտեմբեր'], ['julio', 'հուլիս']], 0),
    b(['Ordena: «Իմ ծննդյան օրը հոկտեմբերին է»', 'Դասավորի՛ր'], 'Mi cumpleaños es en octubre', 'Իմ ծննդյան օրը հոկտեմբերին է', ['enero']),
  ] },
  { id: 'numeros', es: 'Los números', hy: 'Թվերը', icon: '🔢', scene: ['En el marcador y en la caja del supermercado.', 'Հաշվետախտակին և սուպերմարկետի դրամարկղում։'], qs: [
    c(['Raz lleva el número ___ .', 'Ռազը կրում է ___ համարը։'], [['siete', 'յոթ'], ['seis', 'վեց'], ['diecisiete', 'տասնյոթ']], 0),
    c(['¿Cuánto es diez más cinco?', 'Քանի՞ է տասը գումարած հինգը։'], [['quince', 'տասնհինգ'], ['catorce', 'տասնչորս'], ['cincuenta', 'հիսուն']], 0),
    c(['Un equipo de fútbol tiene ___ jugadores.', 'Ֆուտբոլային թիմը ունի ___ խաղացող։'], [['once', 'տասնմեկ'], ['doce', 'տասներկու'], ['veinte', 'քսան']], 0),
    c(['Son veinte euros. Pagas con cincuenta. El cambio es…', '20 եվրո է։ Վճարում ես 50-ով։ Մանրը…'], [['treinta euros', 'երեսուն եվրո'], ['setenta euros', 'յոթանասուն եվրո']], 0),
    c(['¿Qué número es «cuarenta y dos»?', '«Cuarenta y dos» ո՞ր թիվն է։'], [['42', '42'], ['24', '24'], ['402', '402']], 0),
  ] },
  { id: 'horas', es: 'Las horas', hy: 'Ժամերը', icon: '⏰', scene: ['¡No llegues tarde al entrenamiento!', 'Չուշանաս մարզումից։'], qs: [
    c(['¿Qué hora es? 🕒 3:00', 'Ժամը քանի՞սն է։ 3:00'], [['Son las tres.', 'Ժամը երեքն է։'], ['Es la una.', 'Ժամը մեկն է։']], 0),
    c(['🕜 1:30', '1:30'], [['Es la una y media.', 'Ժամը մեկն անց կես է։'], ['Son las dos y media.', 'Ժամը երկուսն անց կես է։']], 0),
    c(['🕗 8:15', '8:15'], [['Son las ocho y cuarto.', 'Ժամը ութն անց քառորդ է։'], ['Son las ocho menos cuarto.', 'Ժամը ութից քառորդ պակաս է։']], 0),
    c(['El entrenamiento empieza ___ cinco.', 'Մարզումը սկսվում է ժամը հինգին։'], [['a las', 'ժամը'], ['en la', 'մեջ']], 0),
    b(['Ordena: «Ժամը յոթն է»', 'Դասավորի՛ր'], 'Son las siete', 'Ժամը յոթն է', ['es']),
  ] },
  { id: 'colores', es: 'Los colores', hy: 'Գույները', icon: '🎨', scene: ['Eligiendo la equipación.', 'Ընտրում ես համազգեստը։'], qs: [
    c(['La camiseta de Raz es ___ .', 'Ռազի մարզաշապիկը ___ է։'], [['naranja', 'նարնջագույն'], ['azul', 'կապույտ'], ['verde', 'կանաչ']], 0),
    c(['El césped del campo es ___ .', 'Դաշտի խոտը ___ է։'], [['verde', 'կանաչ'], ['rojo', 'կարմիր']], 0),
    c(['El balón es ___ y negro.', 'Գնդակը ___ և սև է։'], [['blanco', 'սպիտակ'], ['morado', 'մանուշակագույն']], 0),
    c(['El semáforo para cruzar está en ___ .', 'Անցնելու համար լուսացույցը ___ է։'], [['verde', 'կանաչ'], ['rojo', 'կարմիր']], 0),
    b(['Ordena: «Իմ բութսերը սև են»', 'Դասավորի՛ր'], 'Mis botas son negras', 'Իմ բութսերը սև են', ['negro']),
  ] },
  { id: 'comida', es: 'Las frutas y las verduras', hy: 'Մրգեր և բանջարեղեն', icon: '🍎', scene: ['En la frutería del supermercado.', 'Սուպերմարկետի մրգերի բաժնում։'], qs: [
    c(['🍎 ¿Qué es?', 'Ի՞նչ է սա։'], [['la manzana', 'խնձոր'], ['la pera', 'տանձ'], ['el limón', 'կիտրոն']], 0),
    c(['🥕 ¿Qué es?', 'Ի՞նչ է սա։'], [['la zanahoria', 'գազար'], ['el pepino', 'վարունգ'], ['el ajo', 'սխտոր']], 0),
    c(['🍉 ¿Qué es?', 'Ի՞նչ է սա։'], [['la sandía', 'ձմերուկ'], ['la fresa', 'ելակ'], ['la uva', 'խաղող']], 0),
    c(['¿Qué es una verdura?', 'Ո՞րն է բանջարեղեն։'], [['la cebolla', 'սոխ'], ['la cereza', 'բալ'], ['el plátano', 'բանան']], 0),
    c(['🍆 ¿Qué es?', 'Ի՞նչ է սա։'], [['la berenjena', 'սմբուկ'], ['el pimiento', 'պղպեղ'], ['la col', 'կաղամբ']], 0),
    b(['Ordena: «Ես ուզում եմ երկու լոլիկ»', 'Դասավորի՛ր'], 'Quiero dos tomates', 'Ես ուզում եմ երկու լոլիկ', ['tomate']),
  ] },
  { id: 'preposiciones', es: 'Las preposiciones de lugar', hy: 'Տեղի նախդիրներ', icon: '📍', scene: ['Buscando cosas por la ciudad.', 'Քաղաքում իրեր ես փնտրում։'], qs: [
    c(['El balón está ___ de la portería. (ներսում)', 'Գնդակը դարպասի ներսում է։'], [['dentro', 'ներսում'], ['fuera', 'դրսում'], ['encima', 'վրա']], 0),
    c(['La tienda está ___ del café. (դիմաց)', 'Խանութը սրճարանի դիմաց է։'], [['enfrente', 'դիմաց'], ['detrás', 'հետևում'], ['debajo', 'տակ']], 0),
    c(['El portero está ___ los dos postes. (միջև)', 'Դարպասապահը երկու ձողերի միջև է։'], [['entre', 'միջև'], ['lejos de', 'հեռու'], ['al lado de', 'կողքին']], 0),
    c(['El aeropuerto está ___ de la casa. (հեռու)', 'Օդանավակայանը տնից հեռու է։'], [['lejos', 'հեռու'], ['cerca', 'մոտ']], 0),
    c(['Gira ___ (աջ) en el semáforo.', 'Լուսացույցի մոտ թեքվի՛ր աջ։'], [['a la derecha', 'աջ'], ['a la izquierda', 'ձախ'], ['todo recto', 'ուղիղ']], 0),
    b(['Ordena: «Ուսապարկը մահճակալի տակ է»', 'Դասավորի՛ր'], 'La mochila está debajo de la cama', 'Ուսապարկը մահճակալի տակ է', ['encima']),
  ] },
  { id: 'comparativos', es: 'Comparativos y superlativos', hy: 'Համեմատական և գերադրական աստիճաններ', icon: '📊', scene: ['Comparando jugadores y equipos.', 'Համեմատում ես խաղացողներին և թիմերին։'], qs: [
    c(['Raz es ___ rápido ___ su amigo.', 'Ռազն ավելի արագ է, քան իր ընկերը։'], [['más / que', 'ավելի / քան'], ['menos / de', 'պակաս / -ից'], ['tan / que', 'այնքան / որ']], 0),
    c(['El estadio es ___ grande ___ la escuela.', 'Մարզադաշտն ավելի մեծ է, քան դպրոցը։'], [['más / que', 'ավելի / քան'], ['muy / de', 'շատ / -ից']], 0),
    c(['Raz es el ___ del equipo.', 'Ռազը թիմի լավագույնն է։'], [['mejor', 'լավագույնը'], ['peor', 'վատագույնը'], ['más bueno que', 'ավելի լավ, քան']], 0),
    c(['La sandía es ___ grande que la cereza.', 'Ձմերուկն ավելի մեծ է, քան բալը։'], [['más', 'ավելի'], ['menos', 'պակաս']], 0),
    c(['Bilbao es ___ lluvioso que Málaga.', 'Բիլբաոն ավելի անձրևոտ է, քան Մալագան։'], [['más', 'ավելի'], ['menos', 'պակաս']], 0),
    b(['Ordena: «Ռազն ամենաարագ խաղացողն է»', 'Դասավորի՛ր'], 'Raz es el jugador más rápido', 'Ռազն ամենաարագ խաղացողն է', ['menos']),
  ] },
  { id: 'imperativo', es: 'El imperativo', hy: 'Հրամայական եղանակ', icon: '📣', scene: ['¡Las órdenes del entrenador!', 'Մարզչի հրամանները։'], qs: [
    c(['«Փոխանցի՛ր գնդակը» en español:', '«Փոխանցի՛ր գնդակը» իսպաներեն՝'], [['¡Pasa el balón!', 'Փոխանցի՛ր գնդակը։'], ['¡Tira a portería!', 'Հարվածի՛ր դարպասին։'], ['¡Defiende!', 'Պաշտպանվի՛ր։']], 0),
    c(['¡Corre más rápido! significa…', '¡Corre más rápido! նշանակում է…'], [['Ավելի արագ վազի՛ր։', 'Ավելի արագ վազի՛ր։'], ['Կանգնի՛ր։', 'Կանգնի՛ր։']], 0),
    c(['Para decir «Մի՛ կորցրու գնդակը»:', '«Մի՛ կորցրու գնդակը» ասելու համար՝'], [['¡No pierdas el balón!', 'Մի՛ կորցրու գնդակը։'], ['¡No pasas el balón!', '(սխալ)']], 0),
    c(['Gira ___ derecha.', 'Թեքվի՛ր աջ։'], [['a la', '-ի (դեպի)'], ['en el', 'մեջ']], 0),
    b(['Ordena: «Վստահի՛ր ինքդ քեզ»', 'Դասավորի՛ր'], 'Confía en ti mismo', 'Վստահի՛ր ինքդ քեզ', ['confías']),
    b(['Ordena: «Բարձրացրո՛ւ գլուխդ»', 'Դասավորի՛ր'], 'Levanta la cabeza', 'Բարձրացրո՛ւ գլուխդ', ['levantas']),
  ] },
];
export const topicById = (id: string) => TOPICS.find((t) => t.id === id)!;
