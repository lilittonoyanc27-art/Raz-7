# RAZ 7 — Spanish Open World Adventure

A 3D open-world game (React + TypeScript + Vite + Three.js) for learning Spanish (A1–A2). **Tap or click any Spanish word or phrase** to see the Armenian translation, hear it spoken, and replay it slowly.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

Deploy: Vercel (`vercel.json`) or Netlify (`netlify.toml`) work out of the box. The output folder is `dist`.

## Controls
WASD / arrows: move · Shift: run · Space: jump (on the pitch: hold to shoot) · E: interact · F: pass / ask for the ball / tackle · B: bike · M: map · P / Esc: pause · mouse drag: camera, wheel: zoom. On phones: joystick plus on-screen buttons.

## What's in the game
- **City:** stadium, training base, supermarket, café, restaurant, sports shop, school, Raz's home, airport, train station, beach, park, game center, bus stops, traffic lights, cars, pedestrians, day/night, weather, minimap and a navigator with directions in Spanish.
- **36 missions** (find, buy, talk, football, travel, secrets) plus 6 keys and 6 hidden chests. The game autosaves to localStorage.
- **Supermarket:** basket, 42 3D products, a scale (weighing by the kilo), checkout with euros and a change question, and a greengrocer dialogue.
- **Football:** friendly match, a 3-round tournament with a cup, penalties, free kicks with a defensive wall, coach-order training, slalom and obstacle drills, AI players and goalkeepers, a Spanish commentator, and coach questions after each match.
- **Café and restaurant:** pick a table, order from the menu with real phrases, pay the bill.
- **Home:** wardrobe (dress for the weather), breakfast, sports bag, calendar (Futuro Simple), TV, computer, bed.
- **Travel:** 7 Spanish cities. Buy a ticket, pack a suitcase, check in, find your gate, check into the hotel, then earn each city's medal.
- **School:** 18 grammar topics with multiple-choice and sentence-building questions.
- **Game center:** 15 mini-games, each with 3 difficulty levels, a timer, records and rewards.
- **Economy:** RAZ Coins, a shop (boots, kits, bikes, balls, accessories, home decor), and 6 levels (Principiante → Leyenda RAZ 7).

## Raz's 3D model
Raz is a full 3D human built in code (`src/game/human.ts`): a bone hierarchy with smooth, lathe-sculpted muscles, a sculpted head with a painted face, wavy hair and fingers. His kit has a fabric texture with folds: orange jersey, RAZ and a 7 on the back, black shorts, white socks and black boots. He has animations for walking, running, jumping, turning, kicking, dribbling, picking things up, talking, celebrating goals and idling.

### Adding an artist-made GLB model (recommended for a GTA-like look)
Put a rigged model at `public/models/raz.glb` with animation clips named
`idle, walk, run, jump, kick, celebrate, pickup, talk` (Mixamo-style names like "Idle" or "Running" also work).
The game loads it automatically instead of the code-built model and plays the clips through an AnimationMixer.
