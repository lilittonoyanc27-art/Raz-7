export type Shape = 'sphere' | 'long' | 'box' | 'bottle' | 'carton' | 'cyl' | 'cone' | 'bunch' | 'flat' | 'big';
export type Product = {
  es: string; hy: string; emoji: string; cat: string;
  price: number; perKg: boolean; kgEach?: number; shape: Shape; color: number; color2?: number;
};

// perKg products are weighed on the scale (la báscula). kgEach = weight of one piece.
export const PRODUCTS: Product[] = [
  // frutas
  { es: 'la manzana', hy: 'խնձոր', emoji: '🍎', cat: 'frutas', price: 2, perKg: true, kgEach: 0.2, shape: 'sphere', color: 0xd62828 },
  { es: 'la pera', hy: 'տանձ', emoji: '🍐', cat: 'frutas', price: 2.5, perKg: true, kgEach: 0.25, shape: 'cone', color: 0xb5c93a },
  { es: 'el plátano', hy: 'բանան', emoji: '🍌', cat: 'frutas', price: 2, perKg: true, kgEach: 0.2, shape: 'long', color: 0xf4d03f },
  { es: 'la naranja', hy: 'նարինջ', emoji: '🍊', cat: 'frutas', price: 1.5, perKg: true, kgEach: 0.25, shape: 'sphere', color: 0xff8c00 },
  { es: 'la uva', hy: 'խաղող', emoji: '🍇', cat: 'frutas', price: 4, perKg: true, kgEach: 0.5, shape: 'bunch', color: 0x6a1b9a },
  { es: 'la fresa', hy: 'ելակ', emoji: '🍓', cat: 'frutas', price: 5, perKg: true, kgEach: 0.25, shape: 'cone', color: 0xe53935 },
  { es: 'la sandía', hy: 'ձմերուկ', emoji: '🍉', cat: 'frutas', price: 1, perKg: true, kgEach: 4, shape: 'big', color: 0x2e7d32 },
  { es: 'el melocotón', hy: 'դեղձ', emoji: '🍑', cat: 'frutas', price: 3, perKg: true, kgEach: 0.2, shape: 'sphere', color: 0xffab76 },
  { es: 'la cereza', hy: 'բալ', emoji: '🍒', cat: 'frutas', price: 6, perKg: true, kgEach: 0.25, shape: 'bunch', color: 0xb71c1c },
  { es: 'el limón', hy: 'կիտրոն', emoji: '🍋', cat: 'frutas', price: 2, perKg: true, kgEach: 0.1, shape: 'sphere', color: 0xfff176 },
  // verduras
  { es: 'el tomate', hy: 'լոլիկ', emoji: '🍅', cat: 'verduras', price: 2, perKg: true, kgEach: 0.25, shape: 'sphere', color: 0xe53935 },
  { es: 'el pepino', hy: 'վարունգ', emoji: '🥒', cat: 'verduras', price: 1.5, perKg: true, kgEach: 0.25, shape: 'long', color: 0x2e7d32 },
  { es: 'la patata', hy: 'կարտոֆիլ', emoji: '🥔', cat: 'verduras', price: 1, perKg: true, kgEach: 0.25, shape: 'sphere', color: 0xc49a6c },
  { es: 'la zanahoria', hy: 'գազար', emoji: '🥕', cat: 'verduras', price: 1, perKg: true, kgEach: 0.1, shape: 'cone', color: 0xff7f11 },
  { es: 'la cebolla', hy: 'սոխ', emoji: '🧅', cat: 'verduras', price: 1, perKg: true, kgEach: 0.2, shape: 'sphere', color: 0xd7a86e },
  { es: 'el pimiento', hy: 'պղպեղ', emoji: '🫑', cat: 'verduras', price: 3, perKg: true, kgEach: 0.2, shape: 'sphere', color: 0x43a047 },
  { es: 'la berenjena', hy: 'սմբուկ', emoji: '🍆', cat: 'verduras', price: 2, perKg: true, kgEach: 0.25, shape: 'long', color: 0x4a148c },
  { es: 'el ajo', hy: 'սխտոր', emoji: '🧄', cat: 'verduras', price: 6, perKg: true, kgEach: 0.05, shape: 'sphere', color: 0xf5f5f5 },
  { es: 'la lechuga', hy: 'հազար', emoji: '🥬', cat: 'verduras', price: 1, perKg: false, shape: 'sphere', color: 0x7cb342 },
  { es: 'la col', hy: 'կաղամբ', emoji: '🥬', cat: 'verduras', price: 1.5, perKg: false, shape: 'big', color: 0xaed581 },
  // lácteos
  { es: 'la leche', hy: 'կաթ', emoji: '🥛', cat: 'lácteos', price: 1, perKg: false, shape: 'carton', color: 0xffffff, color2: 0x1d4ed8 },
  { es: 'el queso', hy: 'պանիր', emoji: '🧀', cat: 'lácteos', price: 3, perKg: false, shape: 'flat', color: 0xffd54f },
  { es: 'el yogur', hy: 'յոգուրտ', emoji: '🥣', cat: 'lácteos', price: 0.5, perKg: false, shape: 'cyl', color: 0xfafafa, color2: 0xe91e63 },
  { es: 'la mantequilla', hy: 'կարագ', emoji: '🧈', cat: 'lácteos', price: 2, perKg: false, shape: 'box', color: 0xfff59d },
  { es: 'los huevos', hy: 'ձվեր', emoji: '🥚', cat: 'lácteos', price: 2.5, perKg: false, shape: 'box', color: 0xd7ccc8 },
  // bebidas
  { es: 'el agua', hy: 'ջուր', emoji: '💧', cat: 'bebidas', price: 0.5, perKg: false, shape: 'bottle', color: 0x81d4fa },
  { es: 'el zumo de naranja', hy: 'նարնջի հյութ', emoji: '🧃', cat: 'bebidas', price: 1.5, perKg: false, shape: 'carton', color: 0xff9800, color2: 0xffffff },
  { es: 'el refresco', hy: 'զովացուցիչ ըմպելիք', emoji: '🥤', cat: 'bebidas', price: 1, perKg: false, shape: 'cyl', color: 0xc62828 },
  { es: 'el batido', hy: 'կաթնային կոկտեյլ', emoji: '🥤', cat: 'bebidas', price: 1.5, perKg: false, shape: 'bottle', color: 0xf8bbd0 },
  // carne
  { es: 'el pollo', hy: 'հավի միս', emoji: '🍗', cat: 'carne', price: 5, perKg: false, shape: 'flat', color: 0xf3c9a0 },
  { es: 'la carne', hy: 'միս', emoji: '🥩', cat: 'carne', price: 8, perKg: false, shape: 'flat', color: 0xb71c1c },
  { es: 'el jamón', hy: 'խոզապուխտ', emoji: '🍖', cat: 'carne', price: 4, perKg: false, shape: 'flat', color: 0xe57373 },
  { es: 'el pescado', hy: 'ձուկ', emoji: '🐟', cat: 'carne', price: 6, perKg: false, shape: 'long', color: 0x90a4ae },
  { es: 'las salchichas', hy: 'նրբերշիկներ', emoji: '🌭', cat: 'carne', price: 2.5, perKg: false, shape: 'long', color: 0xd84315 },
  // pan
  { es: 'el pan', hy: 'հաց', emoji: '🍞', cat: 'pan', price: 1, perKg: false, shape: 'box', color: 0xd4a056 },
  { es: 'la barra de pan', hy: 'բագետ', emoji: '🥖', cat: 'pan', price: 0.5, perKg: false, shape: 'long', color: 0xd9a35b },
  { es: 'el cruasán', hy: 'կրուասան', emoji: '🥐', cat: 'pan', price: 1, perKg: false, shape: 'long', color: 0xe0a85a },
  { es: 'las galletas', hy: 'թխվածքաբլիթներ', emoji: '🍪', cat: 'pan', price: 1.5, perKg: false, shape: 'box', color: 0x8d6e63 },
  // dulces
  { es: 'el chocolate', hy: 'շոկոլադ', emoji: '🍫', cat: 'dulces', price: 1.5, perKg: false, shape: 'flat', color: 0x4e342e },
  { es: 'el helado', hy: 'պաղպաղակ', emoji: '🍦', cat: 'dulces', price: 2, perKg: false, shape: 'cyl', color: 0xfce4ec },
  { es: 'los caramelos', hy: 'կոնֆետներ', emoji: '🍬', cat: 'dulces', price: 1, perKg: false, shape: 'box', color: 0xec407a },
  { es: 'la tarta', hy: 'տորթ', emoji: '🎂', cat: 'dulces', price: 7, perKg: false, shape: 'cyl', color: 0xfff0f5, color2: 0xe91e63 },
];
export const productByEs = (es: string) => PRODUCTS.find((p) => p.es === es)!;

export const AISLES: { cat: string; es: string; hy: string; color: number }[] = [
  { cat: 'frutas', es: 'Frutas', hy: 'Մրգեր', color: 0xff6a00 },
  { cat: 'verduras', es: 'Verduras', hy: 'Բանջարեղեն', color: 0x2e7d32 },
  { cat: 'lácteos', es: 'Lácteos', hy: 'Կաթնամթերք', color: 0x1d4ed8 },
  { cat: 'bebidas', es: 'Bebidas', hy: 'Ըմպելիքներ', color: 0x00838f },
  { cat: 'carne', es: 'Carne y pescado', hy: 'Միս և ձուկ', color: 0xb71c1c },
  { cat: 'pan', es: 'Panadería', hy: 'Հացաբուլկեղեն', color: 0x8d6e63 },
  { cat: 'dulces', es: 'Dulces', hy: 'Քաղցրեղեն', color: 0xe91e63 },
];

export function euros(n: number) {
  const e = Math.floor(n + 1e-6), c = Math.round((n - e) * 100);
  return c ? `${e},${String(c).padStart(2, '0')} €` : `${e} €`;
}
