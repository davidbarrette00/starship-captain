// All content and balance numbers live here.
export const COLS = 3, ROWS = 5, MAX_CREW = 8, SECTORS = 3;

export const JOBS = {
  fly: { n: 'Fly', d: 'Holds the bridge: dodging and faster trips' },
  guns: { n: 'Guns', d: 'Mans the weapons in a fight' },
  fix: { n: 'Fix', d: 'Puts out fires, seals breaches, repairs rooms' },
  heal: { n: 'Heal', d: 'Rescues the wounded and treats them' },
  grow: { n: 'Food', d: 'Tends the garden and cooks' },
  craft: { n: 'Craft', d: 'Makes scrap and medicine in the workshop' },
  fight: { n: 'Guard', d: 'Fights anyone who boards the ship' },
};

// w = power used. pr = who keeps power when there is not enough (low first).
export const MODS = {
  bridge: { n: 'Bridge', cost: 40, w: 1, pr: 3, one: 1, d: 'A pilot here helps the ship dodge and shortens trips.', up: 'Dodge more shots' },
  reactor: { n: 'Reactor', cost: 45, w: 0, pr: 0, d: 'Powers every other room.', up: 'More power' },
  life: { n: 'Life support', cost: 35, w: 1, pr: 1, d: 'Keeps air in every room.', up: 'Refills air faster' },
  shield: { n: 'Shields', cost: 50, w: 2, pr: 2, one: 1, d: 'Each layer stops one shot, then recharges.', up: 'One more layer' },
  quarters: { n: 'Quarters', cost: 25, w: 0, pr: 9, d: 'Beds. Sleeping on the floor ruins a day.', up: 'Two more beds' },
  galley: { n: 'Galley', cost: 25, w: 1, pr: 8, d: 'Hot meals fill bellies and lift spirits.', up: 'Tastier meals' },
  garden: { n: 'Garden', cost: 35, w: 1, pr: 7, d: 'Grows food when someone tends it.', up: 'Grows faster' },
  med: { n: 'Medbay', cost: 40, w: 1, pr: 4, d: 'The wounded recover here, twice as fast.', up: 'Better treatment, one more bed' },
  lounge: { n: 'Lounge', cost: 25, w: 1, pr: 10, d: 'Where the crew unwinds and makes friends.', up: 'More fun' },
  shop: { n: 'Workshop', cost: 35, w: 1, pr: 11, d: 'Turns idle hours into scrap, and medicine when you run low.', up: 'Works faster' },
  armory: { n: 'Armory', cost: 35, w: 0, pr: 12, one: 1, d: 'Everyone hits boarders harder and wears armour.', up: 'Better weapons and armour' },
  laser: { n: 'Laser', cost: 40, w: 1, pr: 5, gun: 1, d: 'Two quick shots. Shields stop them.', up: 'More damage, faster' },
  ion: { n: 'Ion gun', cost: 40, w: 1, pr: 5, gun: 1, d: 'Strips two shield layers and knocks out rooms. Barely scratches the hull.', up: 'More damage, faster' },
  rail: { n: 'Railgun', cost: 60, w: 2, pr: 5, gun: 1, d: 'Slow and heavy. Punches through one shield layer.', up: 'More damage, faster' },
  missile: { n: 'Missiles', cost: 65, w: 2, pr: 5, gun: 1, d: 'Ignores shields and starts fires. Easier to dodge.', up: 'More damage, faster' },
};
export const ESSENTIAL = ['bridge', 'reactor', 'life'];
export const REACTOR = [0, 8, 13, 19], BEDS = [0, 3, 5, 7];
export const GUNS = {
  laser: { shots: 2, hull: 5, room: 16, cd: 9, fire: .1, breach: .06, hurt: 11, dodge: 0 },
  ion: { shots: 1, hull: 2, room: 34, cd: 7, fire: 0, breach: 0, hurt: 3, dodge: 0, strip: 2 },
  rail: { shots: 1, hull: 13, room: 34, cd: 14, fire: .05, breach: .4, hurt: 20, dodge: 0, pierce: 1 },
  missile: { shots: 1, hull: 11, room: 30, cd: 16, fire: .5, breach: .12, hurt: 17, dodge: 12, pierce: 9 },
};

const _ = null, o = '';
// Layouts, bow first. '' is an empty compartment, null is open space.
export const HULLS = {
  wren: { n: 'Wren', d: 'A balanced little explorer with a garden.', hull: 70, res: { food: 14, fuel: 5, scrap: 45, meds: 4 },
    cells: [_, 'bridge', _, 'laser', 'shield', o, 'galley', 'quarters', 'med', 'garden', 'reactor', 'life', _, _, _] },
  mule: { n: 'Mule', d: 'A roomy hauler. Tough, well stocked, lightly armed.', hull: 90, res: { food: 22, fuel: 6, scrap: 70, meds: 5 },
    cells: [_, 'bridge', _, 'quarters', 'galley', 'med', 'shield', 'reactor', 'laser', o, 'life', o, _, o, _] },
  pike: { n: 'Pike', d: 'A gunship. Two weapons, few comforts.', hull: 65, res: { food: 16, fuel: 5, scrap: 30, meds: 3 },
    cells: ['laser', 'bridge', 'ion', _, 'shield', _, 'quarters', 'reactor', 'med', _, 'life', _, _, _, _] },
};
export const PAINTS = ['#ef6a4f', '#f0b23e', '#3f9f95', '#5d7fd6', '#c65b8c', '#8a9a4b'];
export const SKINS = ['#f6d0b0', '#e2ad84', '#bd8258', '#8c5a3c', '#5f3b29'];
export const HAIRS = ['#2b1f26', '#5b3524', '#a8552d', '#e0b25a', '#c9c3bd', '#7a3f6d'];
export const STYLES = 6;

export const LEVELS = {
  calm: { n: 'Calm', d: 'Weaker enemies and longer lulls.', foe: .75, hurt: .7, gap: 1.35 },
  steady: { n: 'Steady', d: 'The way it is meant to be.', foe: 1, hurt: 1, gap: 1 },
  brutal: { n: 'Brutal', d: 'You will lose people.', foe: 1.25, hurt: 1.2, gap: .75 },
};

export const BACKS = {
  pilot: { n: 'Test pilot', sk: { fly: 5, fix: 1 } }, gunner: { n: 'Fleet gunner', sk: { guns: 5, fight: 2 } },
  engineer: { n: 'Dock engineer', sk: { fix: 5, craft: 3 } }, medic: { n: 'Ward medic', sk: { heal: 6 } },
  farmer: { n: 'Moon farmer', sk: { grow: 6, craft: 1 } }, marine: { n: 'Ex-marine', sk: { fight: 6, guns: 1 } },
  smuggler: { n: 'Smuggler', sk: { fly: 3, fight: 2, guns: 2 } }, tinker: { n: 'Tinker', sk: { craft: 5, fix: 2 } },
  cook: { n: 'Ship\'s cook', sk: { grow: 5, heal: 1 } }, vet: { n: 'Animal doctor', sk: { heal: 4, grow: 2 } },
  clerk: { n: 'Shipping clerk', sk: { craft: 2, fly: 1 } }, drifter: { n: 'Drifter', sk: { fight: 2, fix: 2, grow: 1 } },
};
export const CAPTAIN_BACKS = ['pilot', 'gunner', 'engineer', 'medic'];
export const TRAITS = {
  sunny: { n: 'Sunny', d: 'Always in better spirits', mood: 12 }, gloomy: { n: 'Gloomy', d: 'Always in worse spirits', mood: -10 },
  tough: { n: 'Tough', d: 'Takes a third less damage', hurt: .67 }, frail: { n: 'Frail', d: 'Takes more damage', hurt: 1.3 },
  quick: { n: 'Quick', d: 'Moves faster', speed: 1.4 }, slow: { n: 'Slowpoke', d: 'Moves slower', speed: .75 },
  glutton: { n: 'Big eater', d: 'Gets hungry faster', eat: 1.4 }, light: { n: 'Light sleeper', d: 'Needs less sleep', tire: .65 },
  hard: { n: 'Hard worker', d: 'Works faster', work: 1.25 }, lazy: { n: 'Lazy', d: 'Works slower', work: .8 },
  kind: { n: 'Kind', d: 'Makes friends easily', chat: .3 }, abrasive: { n: 'Abrasive', d: 'Says the wrong thing', chat: -.35 },
  cold: { n: 'Cold-blooded', d: 'Unmoved by death', cold: 1 }, brave: { n: 'Brave', d: 'Fights on when badly hurt', brave: 1 },
};
export const CLASH = [['sunny', 'gloomy'], ['tough', 'frail'], ['quick', 'slow'], ['hard', 'lazy'], ['kind', 'abrasive']];
export const NAMES = 'Mira Tobias Ines Kofi Juno Pavel Sana Otto Lien Dario Wren Amara Felix Noor Yuki Bram Tala Ezra Priya Soren Cleo Idris Maeve Hugo Zadie Rafi Nell Omar Vera Jonas Suki Abel Ruth Milo Anya Desh Greta Ike Lola Teo'.split(' ');
export const SHIPS = 'Second Wind|Stubborn Hope|Long Way Home|Paper Lantern|Lucky Penny|Patient Heron|Borrowed Time|Warm Soup|Quiet Thunder|Last Bus'.split('|');
export const SCARS = {
  eye: { n: 'Lost an eye', sk: { guns: -2, fly: -1 } }, hand: { n: 'Shaky hand', sk: { fix: -2, heal: -1 } },
  leg: { n: 'Bad leg', speed: .7 }, lung: { n: 'Weak lung', hurt: 1.15 },
};

// Enemy ships. cells are 3 wide, bow at the bottom.
export const FOES = {
  scout: { n: 'Pirate scout', min: 0, hull: 22, sh: 0, dodge: 6, col: '#a8574a', cells: [_, 'engine', _, 'laser', 'core', _], board: 0 },
  raider: { n: 'Raider', min: 1, hull: 30, sh: 1, dodge: 6, col: '#a8574a', cells: [_, 'engine', _, 'laser', 'shield', 'pods'], board: 1 },
  reaver: { n: 'Reaver barge', min: 3, hull: 40, sh: 0, dodge: 3, col: '#7c5a86', cells: ['engine', 'core', 'pods', 'laser', _, 'pods'], board: 3 },
  hunter: { n: 'Bounty hunter', min: 4, hull: 42, sh: 1, dodge: 14, col: '#4f7d86', cells: [_, 'engine', _, 'rail', 'shield', 'laser'], board: 0 },
  drone: { n: 'Drone hive', min: 6, hull: 48, sh: 2, dodge: 10, col: '#6d7c4c', cells: ['engine', 'shield', _, 'ion', 'core', 'laser'], board: 0 },
  burner: { n: 'Firebrand', min: 7, hull: 52, sh: 1, dodge: 8, col: '#b0713c', cells: [_, 'engine', _, 'shield', 'core', 'pods', 'missile', _, 'laser'], board: 1 },
  corsair: { n: 'Corsair', min: 9, hull: 62, sh: 2, dodge: 12, col: '#a8574a', cells: ['engine', 'shield', 'pods', 'laser', 'core', 'rail'], board: 2 },
  boss1: { n: 'The Toll Keeper', boss: 1, hull: 66, sh: 1, dodge: 4, col: '#8d4a5e', cells: ['engine', 'core', 'pods', 'laser', 'shield', 'laser'], board: 2 },
  boss2: { n: 'The Iron Choir', boss: 2, hull: 105, sh: 2, dodge: 6, col: '#56628f', cells: ['engine', 'core', 'pods', 'rail', 'shield', 'ion', 'laser', _, 'laser'], board: 3 },
  boss3: { n: 'The Lamplighter', boss: 3, hull: 150, sh: 3, dodge: 8, col: '#3f3a63', cells: ['engine', 'core', 'pods', 'missile', 'shield', 'rail', 'laser', 'pods', 'laser'], board: 3 },
};
export const ROOMS = { engine: 'Engine', core: 'Core', shield: 'Shields', pods: 'Boarding pods', laser: 'Laser', ion: 'Ion gun', rail: 'Railgun', missile: 'Missiles' };
export const NODES = {
  start: { n: 'Entry point' }, raid: { n: 'Pirates', d: 'A fight, with salvage for the winner' }, signal: { n: 'Unknown signal', d: 'Could be anything' },
  station: { n: 'Station', d: 'Buy supplies, rooms and crew' }, planet: { n: 'Wild planet', d: 'Food, ore and trouble' },
  wreck: { n: 'Wreck', d: 'Salvage for the brave' }, gate: { n: 'Gate', d: 'Its guardian must be beaten' },
};
export const SECTOR_NAMES = ['The Shallows', 'Red Drift', 'The Long Dark', 'Beyond Haven'];
export const ORDERS = {
  volley: { n: 'Volley', d: 'All guns fire now', cd: 32 }, brace: { n: 'Brace', d: 'Half damage for 8s', cd: 36 }, vent: { n: 'Vent', d: 'Empty a room of air', cd: 14 },
};
