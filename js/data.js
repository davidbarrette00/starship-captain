// All content and balance numbers live here.
export const COLS = 3, ROWS = 5, MAX_GUNS = 4;
export const ELEMENTS = { heat: { n: 'Heat', c: '#ef6a4f' }, frost: { n: 'Frost', c: '#4fa9e0' }, static: { n: 'Static', c: '#9170e0' }, blast: { n: 'Blast', c: '#e9a52c' } };
export const LV = [0, 1, 1.45, 2];

// cd = seconds to charge. Every gun leaves its element on the enemy; a second element sets off a reaction.
export const PARTS = {
  laser: { n: 'Pulse laser', gun: 1, e: 'heat', dmg: 6, cd: 2.8, cost: 30, d: 'Quick and light. Keeps the heat on.' },
  plasma: { n: 'Plasma lance', gun: 1, e: 'heat', dmg: 16, cd: 6, burn: 10, cost: 40, d: 'A heavy bolt that keeps burning for 5 seconds.' },
  cryo: { n: 'Cryo ray', gun: 1, e: 'frost', dmg: 7, cd: 3.6, slow: 3, cost: 34, d: 'Slows the enemy\'s attacks for 3 seconds.' },
  hail: { n: 'Hail cannon', gun: 1, e: 'frost', dmg: 5, shots: 4, cd: 5.4, cost: 40, d: 'Four shards in one burst.' },
  ion: { n: 'Ion gun', gun: 1, e: 'static', dmg: 6, cd: 3.2, sh: 2.4, cost: 32, d: 'More than double damage to shields.' },
  arc: { n: 'Arc coil', gun: 1, e: 'static', dmg: 8, per: 3, cd: 4.8, cost: 38, d: '+3 damage for each other gun on the ship.' },
  rail: { n: 'Railgun', gun: 1, e: 'blast', dmg: 18, cd: 5.8, pierce: 1, cost: 42, d: 'Goes straight through shields.' },
  missile: { n: 'Missile rack', gun: 1, e: 'blast', dmg: 25, cd: 7.4, cost: 42, d: 'Slow to load, and worth the wait.' },
  // supports work on the parts they touch
  reactor: { n: 'Reactor', v: [0, 15, 22, 30], cost: 34, near: 1, d: v => `Guns touching it charge ${v}% faster.` },
  lens: { n: 'Focus lens', v: [0, 35, 50, 70], cost: 34, near: 1, d: v => `Perfect shots from guns touching it hit ${v}% harder.` },
  catalyst: { n: 'Catalyst', v: [0, 50, 75, 110], cost: 36, near: 1, d: v => `Reactions set off by guns touching it hit ${v}% harder.` },
  relay: { n: 'Relay', v: [0, 14, 20, 27], cost: 34, near: 1, d: v => `When a gun touching it fires, the others touching it gain ${v}% charge.` },
  capacitor: { n: 'Capacitor', v: [0, 20, 28, 38], cost: 32, near: 1, d: v => `Each parry gives guns touching it ${v}% charge.` },
  loader: { n: 'Autoloader', v: [0, 1.15, 1.3, 1.45], cost: 28, near: 1, d: v => `Guns touching it fire by themselves for ${Math.round(v * 100)}% damage if you don't.` },
  shield: { n: 'Shield tuner', v: [0, 30, 45, 60], cost: 32, d: v => `The time to block and parry is ${v}% longer.` },
  mirror: { n: 'Mirror', v: [0, 8, 13, 19], cost: 32, d: v => `Each parry sends ${v} damage back.` },
  armour: { n: 'Armour', v: [0, 22, 34, 48], cost: 28, d: v => `+${v} hull.` },
  repair: { n: 'Repair bay', v: [0, 10, 16, 24], cost: 30, d: v => `Repairs ${v} hull after each battle, and 1 for every perfect shot.` },
};
export const REACTIONS = {
  'frost+heat': { n: 'Thermal crack', dmg: 12, d: 'The hull cracks: all damage +25% for 5 seconds' },
  'heat+static': { n: 'Overload', dmg: 10, d: 'The enemy cannot attack for 2 seconds' },
  'blast+heat': { n: 'Detonate', dmg: 28, d: 'One big explosion' },
  'frost+static': { n: 'Superconduct', dmg: 7, d: 'All your guns gain 25% charge' },
  'blast+frost': { n: 'Shatter', dmg: 16, d: 'Triple damage to shields' },
  'blast+static': { n: 'Magnetise', dmg: 10, d: 'Pulls in metal: repairs 4 hull' },
};
export const pair = (a, b) => [a, b].sort().join('+');

const _ = null, o = '';
export const HULLS = {
  wren: { n: 'Wren', hull: 70, d: 'Laser and railgun. Heat and Blast set off Detonate.', scrap: 30, cells: [_, 'laser', _, o, 'reactor', o, _, 'rail', _, _, _, _, _, _, _] },
  pike: { n: 'Pike', hull: 58, d: 'Three fast guns and thin walls. Reactions all day.', scrap: 20, cells: ['laser', o, 'ion', _, 'cryo', _, _, o, _, _, _, _, _, _, _] },
  mule: { n: 'Mule', hull: 88, d: 'Tough and roomy. Punishes attackers with parries.', scrap: 30, cells: [_, 'arc', _, 'mirror', o, 'missile', o, 'armour', o, _, _, _, _, _, _] },
};
export const PAINTS = ['#ef6a4f', '#f0b23e', '#3f9f95', '#5d7fd6', '#c65b8c', '#8a9a4b'];
export const SHIPS = 'Second Wind|Stubborn Hope|Long Way Home|Paper Lantern|Lucky Penny|Patient Heron|Borrowed Time|Quick Study|Quiet Thunder|Last Bus'.split('|');

// Timing, in seconds. fire: a charged gun. block / parry: how early a tap may be.
export const LEVELS = {
  calm: { n: 'Calm', d: 'More time to react, softer hits.', perfect: .5, quick: 1, parry: .17, block: .42, foe: .8, hit: .75, eta: 1.2 },
  steady: { n: 'Steady', d: 'Quick hands are rewarded.', perfect: .38, quick: .8, parry: .125, block: .34, foe: 1, hit: 1, eta: 1 },
  brutal: { n: 'Brutal', d: 'Very little time, very hard hits.', perfect: .3, quick: .62, parry: .095, block: .27, foe: 1.2, hit: 1.25, eta: .84 },
};
export const AUTO = 1.7, LATE = .07, BEAM = .85;

/* Attack patterns. b bolt, f fast bolt, B heavy, h beam (hold), e decoy (leave it), . short wait, _ long wait, = same lane as before */
export const FOES = {
  scout: { n: 'Pirate scout', at: 0, hp: 380, sh: 0, gap: 2.5, hit: 7, col: '#a8574a', pat: ['b', 'b_b', 'b'], cells: [_, 'engine', _, 'gun', 'core', _] },
  raider: { n: 'Raider', at: 1, hp: 480, sh: 80, gap: 2.5, hit: 7, col: '#b0713c', pat: ['b.b', 'b_b', 'b..b_b'], cells: [_, 'engine', _, 'gun', 'core', 'gun'] },
  lancer: { n: 'Lancer', at: 2, hp: 690, sh: 0, gap: 2.3, hit: 8, col: '#7c5a86', pat: ['h', 'b_h', 'b.b'], cells: ['engine', _, 'engine', 'core', 'lance', 'core'] },
  jammer: { n: 'Jammer', at: 3, hp: 710, sh: 180, gap: 2.1, hit: 8, col: '#4f7d86', pat: ['e_b', 'b.e', 'b_e.b', 'e'], cells: [_, 'engine', _, 'dish', 'core', 'gun'] },
  hive: { n: 'Drone hive', at: 5, hp: 1060, sh: 120, gap: 2.5, hit: 6, col: '#6d7c4c', pat: ['b.b.b', 'f.f', 'b.b.b.b'], cells: ['engine', 'core', 'engine', 'gun', 'gun', 'gun'] },
  hammer: { n: 'Hammerhead', at: 6, hp: 1420, sh: 0, gap: 2.2, hit: 9, col: '#8a5548', pat: ['B', 'b_B', 'B__B'], cells: ['engine', 'core', 'engine', 'gun', 'lance', 'gun'] },
  phantom: { n: 'Phantom', at: 8, hp: 1400, sh: 430, gap: 1.8, hit: 9, col: '#5a5f8f', pat: ['f', 'f_f', 'e.f', 'b.f'], cells: [_, 'engine', _, 'gun', 'core', 'gun', _, 'dish', _] },
  corsair: { n: 'Corsair', at: 10, hp: 2060, sh: 330, gap: 2.0, hit: 10, col: '#a8574a', pat: ['b.b_h', 'B.b', 'b.b.b', 'h_h'], cells: ['engine', 'core', 'engine', 'gun', 'shield', 'gun', _, 'lance', _] },
  warden: { n: 'Warden', at: 12, hp: 2480, sh: 590, gap: 1.8, hit: 10, col: '#56628f', pat: ['e.b.e', 'B_f', 'h.f', 'b.b=.b'], cells: ['engine', 'shield', 'engine', 'gun', 'core', 'gun', _, 'dish', _] },
  boss1: { n: 'The Toll Keeper', boss: 1, hp: 1380, sh: 200, gap: 2.1, hit: 9, col: '#8d4a5e', pat: ['b.b.b', 'B', 'b_h', 'b.b_B'], cells: ['engine', 'core', 'engine', 'gun', 'shield', 'gun', _, 'lance', _] },
  boss2: { n: 'The Iron Choir', boss: 2, hp: 3340, sh: 550, gap: 1.8, hit: 10, col: '#56628f', pat: ['f.f.f', 'e.b.e.b', 'h_B', 'b.b.b.b', 'e_h'], cells: ['engine', 'core', 'engine', 'gun', 'shield', 'gun', 'dish', 'lance', 'dish'] },
  boss3: { n: 'The Lamplighter', boss: 3, hp: 6090, sh: 940, gap: 1.6, hit: 11, col: '#3f3a63', pat: ['f.f.f', 'h.e.b', 'B.f_B', 'b.b.b.b=b', 'e.f.e.f', 'h_h'], cells: ['engine', 'core', 'engine', 'gun', 'shield', 'gun', 'lance', 'core', 'lance'] },
  rocks: { n: 'Asteroid field', rocks: 1, hp: 1, sh: 0, gap: 1.2, hit: 5, col: '#7a7284', pat: ['b', 'b.b', 'f', 'b_b', 'b.f'], cells: [] },
};
export const ROCK_TIME = 22;
export const NODES = {
  start: { n: 'Entry point' }, fight: { n: 'Enemy ship', d: 'Win scrap and one new part' }, elite: { n: 'Dangerous enemy', d: 'Tougher, with better parts and more scrap' },
  station: { n: 'Station', d: 'Buy parts and repairs' }, wreck: { n: 'Wreck', d: 'A free part, or a pile of scrap' }, rocks: { n: 'Asteroid field', d: 'Parry the rocks for scrap' }, gate: { n: 'Gate', d: 'Its guardian must be beaten' },
};
export const SECTOR_NAMES = ['The Shallows', 'Red Drift', 'The Long Dark', 'Beyond Haven'];
