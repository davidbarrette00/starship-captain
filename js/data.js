// All content and balance numbers live here.
export const COLS = 5, ROWS = 6, BUDGET = 160, SHIELD = 2, BLAST = 14, DODGE = 8, MEND = 5, LATE = 7, STRIP = 14;
export const KIND = { ammo: { n: 'Uses ammo', c: '#ffb23e' }, power: { n: 'Uses power', c: '#a479ff' } };

/* Compartments. ch = letter in the plans below, w = power used, front / back = needs open space ahead or behind.
   Guns: way = how the shot travels. direct hits the first compartment in the column, lob hits any one, side hits the outermost in a row. */
export const PARTS = {
  bridge: { ch: 'B', n: 'Bridge', cost: 0, hp: 40, d: 'Lose this and the ship is lost. Keep it well covered.' },
  corridor: { ch: '+', n: 'Corridor', cost: 4, hp: 12, d: 'Cheap. Carries power and ammo between compartments.' },
  armour: { ch: '#', n: 'Armour', cost: 10, hp: 46, d: 'Soaks up hits for whatever is behind it.' },
  power: { ch: 'P', n: 'Power station', cost: 20, hp: 20, gives: 4, d: 'Gives 4 power to everything it is connected to.' },
  ammo: { ch: 'A', n: 'Ammo store', cost: 14, hp: 18, d: 'Feeds every connected gun that uses ammo. Explodes when wrecked and damages what it touches.' },
  cannon: { ch: 'c', n: 'Cannon', cost: 16, hp: 20, gun: 1, ammo: 1, way: 'direct', dmg: 11, front: 1, d: 'Hits the nearest compartment in a column.' },
  missile: { ch: 'm', n: 'Missile bay', cost: 24, hp: 18, gun: 1, ammo: 1, way: 'lob', dmg: 10, d: 'Flies over the front and hits any compartment you pick. Works from anywhere on the ship.' },
  rail: { ch: 'r', n: 'Railgun', cost: 28, hp: 20, gun: 1, ammo: 1, w: 1, way: 'direct', pierce: 2, beam: 1, dmg: 10, front: 1, d: 'Goes through and hits two compartments in a row.' },
  laser: { ch: 'l', n: 'Laser', cost: 18, hp: 18, gun: 1, w: 1, way: 'direct', beam: 1, dmg: 9, strip: 2, front: 1, d: 'No ammo needed. Burns away two shield layers.' },
  ion: { ch: 'i', n: 'Ion gun', cost: 18, hp: 18, gun: 1, w: 1, way: 'direct', beam: 1, dmg: 4, strip: 3, jam: 1, front: 1, d: 'Little damage, but it drops shields and shuts down what it hits for a turn.' },
  plasma: { ch: 'p', n: 'Plasma cannon', cost: 34, hp: 22, gun: 1, w: 3, way: 'direct', dmg: 19, front: 1, d: 'Very heavy, and very hungry for power.' },
  drones: { ch: 'd', n: 'Drone bay', cost: 22, hp: 18, gun: 1, w: 1, way: 'side', dmg: 10, d: 'Drones strike from the side and hit the outermost compartment in a row. Works from anywhere on the ship.' },
  shield: { ch: 'S', n: 'Shield', cost: 24, hp: 18, w: 2, d: 'Covers itself and the 8 compartments around it. Stops 2 hits, and regains 1 each turn.' },
  engine: { ch: 'E', n: 'Engine', cost: 14, hp: 18, w: 1, back: 1, d: 'Each engine gives 8% chance to dodge.' },
  repair: { ch: 'R', n: 'Repair bay', cost: 20, hp: 18, w: 1, d: 'Mends 5 damage each turn on the worst-hit compartment it touches.' },
};
export const ORDER = ['power', 'ammo', 'cannon', 'laser', 'armour', 'corridor', 'shield', 'engine', 'missile', 'drones', 'ion', 'rail', 'repair', 'plasma'];
export const BY = Object.fromEntries(Object.entries(PARTS).map(([k, p]) => [p.ch, k]));
export const PLANS = {
  empty: { n: 'Blank', d: 'Just a bridge. The rest is up to you.', plan: ['.....', '.....', '..B..'] },
  wren: { n: 'Wren', d: 'A cannon, a laser, and a shield around the bridge.', plan: ['c###l', 'A+B+P', '.ES..'] },
  pike: { n: 'Pike', d: 'Four guns and nothing to hide behind.', plan: ['c.l.c', 'A+B+P', '.EmE.'] },
  mule: { n: 'Mule', d: 'Thick walls and a repair bay. Slow to win, hard to kill.', plan: ['c###c', 'A+B+P', '.S+R.'] },
};
export const PAINTS = ['#e2583c', '#e8a932', '#2f9d92', '#4c78d8', '#c4507f', '#dfe5ee'];
export const SHIPS = 'Second Wind|Stubborn Hope|Long Way Home|Paper Lantern|Lucky Penny|Patient Heron|Borrowed Time|Quick Study|Quiet Thunder|Last Bus'.split('|');

// perfect / quick: seconds after the flash.
export const LEVELS = {
  calm: { n: 'Calm', d: 'More time to tap, weaker enemies.', perfect: .5, quick: .95, foe: .85, hit: .75 },
  steady: { n: 'Steady', d: 'A fair fight for a well-built ship.', perfect: .38, quick: .72, foe: 1, hit: 1 },
  brutal: { n: 'Brutal', d: 'Every weak spot will be found.', perfect: .3, quick: .55, foe: 1.2, hit: 1.25 },
};
export const AIM = { perfect: 1.5, quick: 1.2, slow: 1, early: .8 }, BRACE = { perfect: 0, quick: .65, slow: 1, early: 1 };

// Enemy ships use the same compartments and rules as yours. Front row first.
export const FOES = {
  scout: { n: 'Pirate scout', at: 0, col: '#a8574a', plan: ['.c#c.', '.+B+.', '..A..'] },
  raider: { n: 'Raider', at: 1, col: '#b0713c', plan: ['.c.c.', '.ABA.', '.EPE.'] },
  lancer: { n: 'Lancer', at: 2, col: '#7c5a86', plan: ['l.#.l', 'P+B+P', '.E.E.'] },
  bomber: { n: 'Bomber', at: 3, col: '#8a5548', plan: ['..#..', '.mAm.', '.#B#.', '..P..', '..E..'] },
  droner: { n: 'Drone carrier', at: 4, col: '#6d7c4c', plan: ['.###.', 'dPBPd', '.+#+.', '.E.E.'] },
  warded: { n: 'Warded cutter', at: 5, col: '#4f7d86', plan: ['.l#l.', '.PBP.', '..S..', '..E..'] },
  rammer: { n: 'Hammerhead', at: 6, col: '#8a5548', plan: ['r.#.r', 'A+B+A', 'P.E.P'] },
  fort: { n: 'Gun fort', at: 8, col: '#7a7284', plan: ['c#c#c', '#ABA#', 'P+S+P', '.E.E.'] },
  siege: { n: 'Siege ship', at: 9, col: '#5a5f8f', plan: ['#i#i#', 'mABAm', 'P+S+P', '..R..'] },
  dread: { n: 'Dreadnought', at: 11, col: '#a8574a', plan: ['pc+cp', 'PABAP', '+SP++', '.E.E.'] },
  boss1: { n: 'The Toll Keeper', boss: 1, col: '#8d4a5e', plan: ['c#i#c', 'A#B#A', 'P+S+P', '.E.E.'] },
  boss2: { n: 'The Iron Choir', boss: 2, col: '#56628f', plan: ['l#r#l', 'PABAP', 'mS#Sm', '#P+P#'] },
  boss3: { n: 'The Lamplighter', boss: 3, col: '#3f3a63', plan: ['pc#cp', '#ABA#', 'P#S#P', 'm+P+m', '#E#E#'] },
};
export const NODES = {
  start: { n: 'Entry point' }, fight: { n: 'Enemy ship', d: 'Win scrap to grow your ship' }, elite: { n: 'Dangerous enemy', d: 'Tougher, with much more scrap' },
  dock: { n: 'Dockyard', d: 'Free repairs, and everything costs a quarter less' }, wreck: { n: 'Wreck', d: 'Free scrap, no fight' }, gate: { n: 'Gate', d: 'Its guardian must be beaten' },
};
export const SECTOR_NAMES = ['The Shallows', 'Red Drift', 'The Long Dark', 'Beyond Haven'];
