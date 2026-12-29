// Encounters and incidents. An event is saved as { id, d, res }, and `describe` turns it into words and choices.
import * as D from './data.js';
import * as E from './engine.js';
import { rnd, chance, ri, pick } from './engine.js';

const LINE = { scrap: 'scrap', food: 'food', fuel: 'fuel', meds: 'medicine' };
export const list = g => Object.entries(g).filter(e => e[1]).map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${LINE[k]}`).join(', ');
const give = (S, g) => { E.gain(S, g); return ` (${list(g)})`; };
const all = (S, n, v, h) => S.crew.forEach(c => E.think(c, S, n, v, h));
const d = S => E.threat(S);
// A choice where the best person for the job tries it.
function tryIt(S, label, j, base, ok, bad) {
  const c = E.best(S, j), p = Math.min(.95, base + E.skill(c, j) * .06);
  return { label, sub: `${c.name}, ${D.JOBS[j].n} ${E.skill(c, j)}`, odds: Math.round(p * 100), who: c.id, go: () => { const x = S.crew.find(o => o.id === c.id); if (chance(S, p)) { x.xp[j] = (x.xp[j] || 0) + 8; return ok(x); } return bad(x); } };
}
const hurt = (S, c, n, v) => { E.injure(S, c, n, v, { bleed: 1 }); };
const fight = S => { S.event = null; E.startBattle(S); return null; };
const leave = (label = 'Move on', text) => ({ label, go: () => text ?? null });

export const EVENTS = {
  // --- planets
  orchard: { at: 'planet', t: 'Wild orchard', x: () => 'A mild green valley, thick with fruit nobody planted. Something large has been eating it too.', c: S => [
    tryIt(S, 'Pick only what is safe', 'grow', .45, () => 'Baskets of good fruit, and nobody got bitten.' + give(S, { food: ri(S, 9, 13) }), c => { hurt(S, c, 'Bite', 18); return `${c.name} met the locals. They kept half the fruit.` + give(S, { food: 5 }); }),
    tryIt(S, 'Hunt the large thing', 'fight', .35, () => { all(S, 'Fresh roast', 8, 36); return 'It fed everyone, twice.' + give(S, { food: ri(S, 13, 17) }); }, c => { hurt(S, c, 'Mauling', 34); return `It hunted ${c.name} right back.`; }),
    leave('Stay in orbit')] },
  ore: { at: 'planet', t: 'Bare rock, rich veins', x: () => 'Scans show metal close to the surface. The ground also shows signs of sliding.', c: S => [
    tryIt(S, 'Shore up a proper mine', 'craft', .45, () => 'Slow, careful, profitable.' + give(S, { scrap: ri(S, 26, 34) }), c => { hurt(S, c, 'Crushed foot', 22); return `The roof came down on ${c.name}.` + give(S, { scrap: 10 }); }),
    { label: 'Grab what is loose', sub: 'Safe', go: () => 'A few good chunks, and away.' + give(S, { scrap: ri(S, 9, 13) }) }] },
  spring: { at: 'planet', t: 'Hot springs', x: () => 'Warm pools, still air, two moons. The crew is looking at you.', c: S => [
    { label: 'Shore leave', sub: 'Costs 12 hours', go: () => { S.t += 12; S.crew.forEach(c => { c.fun = 100; c.rest = 100; c.food = Math.max(30, c.food - 20); E.think(c, S, 'Shore leave at the springs', 18, 72); }); return 'For one night, nobody talked about air filters. Spirits are up.'; } },
    { label: 'Fill the tanks and go', go: () => 'Clean water, bottled minerals, some grumbling.' + give(S, { food: 5, meds: 1 }) }] },
  settlers: { at: 'planet', t: 'A small colony', x: () => 'Twelve people and a failing water pump. They have little, and they offer to share it.', c: S => [
    tryIt(S, 'Fix the pump', 'fix', .4, () => { all(S, 'We helped those settlers', 9, 60); return 'Water runs. They load your hold and will not hear no.' + give(S, { food: 9, meds: 2 }); }, () => 'You made it worse, and everybody was polite about it.'),
    { label: 'Trade scrap for food', sub: '10 scrap', off: S.res.scrap < 10, go: () => 'A fair swap.' + give(S, { scrap: -10, food: 10 }) },
    { label: 'Take their stores', sub: 'They cannot stop you', go: () => { S.crew.forEach(c => E.has(c, 'cold') || E.think(c, S, 'We robbed those people', -16, 96)); return 'Nobody aboard says much afterwards.' + give(S, { food: 14, scrap: 22, meds: 2 }); } }] },
  // --- wrecks
  hulk: { at: 'wreck', t: 'A silent freighter', x: () => 'Lights off, hull whole. The airlock opens when you knock.', c: S => [
    tryIt(S, 'Search it deck by deck', 'fight', .4, () => 'Whatever was in there moved away from your torches. The hold was full.' + give(S, { scrap: ri(S, 24, 34), food: 4 }), c => { hurt(S, c, 'Knife wound', 30); return `Someone was living in there. ${c.name} found out first.` + give(S, { scrap: 12 }); }),
    tryIt(S, 'Restart its reactor', 'fix', .3, () => 'It hummed long enough to fill your tanks.' + give(S, { fuel: 3, scrap: 14 }), c => { hurt(S, c, 'Burns', 26); return `It did not want restarting. ${c.name} is burned.`; }),
    leave('Leave it be')] },
  battlefield: { at: 'wreck', t: 'Old battlefield', x: () => 'Hundreds of dead ships, turning slowly. Some of the mines still work.', c: S => [
    tryIt(S, 'Weave through to the flagship', 'fly', .35, () => 'A beautiful piece of flying, and a beautiful haul.' + give(S, { scrap: ri(S, 32, 42), fuel: 1 }), () => { E.damageHull(S, 14, 'A mine from a forgotten war.'); return 'A mine clipped the hull.' + (S.over ? '' : give(S, { scrap: 14 })); }),
    { label: 'Pick over the edges', sub: 'Safe', go: () => 'Scraps, but free scraps.' + give(S, { scrap: ri(S, 10, 15) }) }] },
  medship: { at: 'wreck', t: 'Drifting hospital ship', x: () => 'Quarantine lamps still blink. The dispensary looks untouched.', c: S => [
    tryIt(S, 'Go in with full precautions', 'heal', .4, () => 'Clean gloves, clean exit.' + give(S, { meds: ri(S, 4, 6) }), c => { sick(S, c); return `${c.name} came back with the medicine and with a cough.` + give(S, { meds: 3 }); }),
    leave('Respect the lamps')] },
  // --- signals
  distress: { at: 'signal', t: 'Distress call', x: () => '"Anyone. Please. Air for six hours." The voice is young, and the position is a good place for an ambush.', c: S => [
    { label: 'Answer it', go: () => { if (chance(S, .3)) { E.say(S, 'It was a trap.', 'bad'); return fight(S); } if (S.crew.length < D.MAX_CREW) { const c = E.makeCrew(S); E.join(S, c); all(S, 'We saved someone', 8, 48); return `One survivor in a lifepod: ${c.name}, ${D.BACKS[c.back].n.toLowerCase()}. They would like to stay.`; } return 'You pass them to a passing hauler, who pays your trouble.' + give(S, { scrap: 18 }); } },
    { label: 'Turn it off', go: () => { S.crew.forEach(c => E.has(c, 'cold') || E.think(c, S, 'We left someone to die', -9, 48)); return 'The voice carries on for a while.'; } }] },
  trader: { at: 'signal', t: 'A travelling merchant', x: () => 'A patched-up barge covered in little flags. Its owner is delighted to see anyone at all.', c: S => [
    { label: 'Buy provisions', sub: '18 scrap for 9 food', off: S.res.scrap < 18, go: () => 'Mostly beans.' + give(S, { scrap: -18, food: 9 }) },
    { label: 'Buy fuel', sub: '16 scrap for 3 fuel', off: S.res.scrap < 16, go: () => 'It smells odd, but it burns.' + give(S, { scrap: -16, fuel: 3 }) },
    { label: 'Buy medicine', sub: '20 scrap for 3 medicine', off: S.res.scrap < 20, go: () => 'In date, more or less.' + give(S, { scrap: -20, meds: 3 }) },
    { label: 'Just chat', go: () => { all(S, 'Heard news from home', 6, 40); return 'News, gossip and a terrible joke. The crew repeats it for days.'; } }] },
  toll: { at: 'signal', t: 'An unofficial toll', x: () => `"Lovely ship. Shame about the tax." They want ${tollOf(S0)} scrap.`, c: S => { const n = tollOf(S); return [
    { label: 'Pay', sub: `${n} scrap`, off: S.res.scrap < n, go: () => 'They wave as you go. You do not.' + give(S, { scrap: -n }) },
    tryIt(S, 'Slip past them', 'fly', .3, () => 'Gone before they finished the sentence.', () => fight(S)),
    { label: 'Refuse', sub: 'They will attack', go: () => fight(S) }]; } },
  cache: { at: 'signal', t: 'A buoy with a lock', x: () => 'A smuggler\'s cache, ticking faintly.', c: S => [
    tryIt(S, 'Pick the lock', 'craft', .4, () => 'It opens like a pantry.' + give(S, { scrap: ri(S, 16, 26), meds: 2, fuel: 1 }), c => { hurt(S, c, 'Shrapnel', 28); return `The ticking stopped. ${c.name} was standing close.`; }),
    { label: 'Shoot it open', go: () => chance(S, .6) ? 'Half of it survived.' + give(S, { scrap: ri(S, 9, 15) }) : 'All of it burned.' }, leave()] },
  choir: { at: 'signal', t: 'Singing on every channel', x: () => 'No source, no words. Two of the crew are crying and cannot say why.', c: S => [
    { label: 'Listen', go: () => { if (chance(S, .6)) { all(S, 'The song between the stars', 14, 72); return 'It ends after an hour. Everyone sleeps well.'; } all(S, 'I still hear the singing', -9, 48); return 'It ends after an hour. Nobody feels better.'; } },
    leave('Mute it')] },
  // --- incidents that come to you
  meteor: { t: 'Rock storm', x: () => 'The sensors light up with small, fast, heavy things.', c: S => [
    tryIt(S, 'Fly through the gaps', 'fly', .35, () => 'Not one scratch.', () => rocks(S, 2)),
    { label: 'Hold steady and take it', go: () => rocks(S, 1) }] },
  fever: { t: 'Fever', x: ev => `${ev.d.name} woke up shivering, with a fever that will need treating more than once. Keep a doctor and some medicine close.`, c: () => [leave('Make up a bed')] },
  stowaway: { t: 'A stowaway', x: ev => `Someone has been eating the good biscuits. ${ev.d.c.name}, ${D.BACKS[ev.d.c.back].n.toLowerCase()}, climbs out of a crate and apologises.`, card: ev => ev.d.c, c: (S, ev) => [
    { label: 'Welcome aboard', off: S.crew.length >= D.MAX_CREW, go: () => { E.join(S, ev.d.c); return null; } },
    { label: 'Drop them at the next beacon', go: () => 'They thank you for the biscuits.' }] },
  raid: { t: 'Contact astern', x: () => 'A ship has been following your trail, and it has stopped hiding.', c: S => [
    { label: 'Battle stations', go: () => fight(S) },
    { label: 'Dump cargo and run', sub: '20 scrap', off: S.res.scrap < 20, go: () => 'They stop to pick it up.' + give(S, { scrap: -20 }) }] },
  party: { t: 'A birthday', x: ev => `It is ${ev.d.name}'s birthday. There is talk of cake.`, c: S => [
    { label: 'Throw a party', sub: '4 food', off: S.res.food < 4, go: () => { E.gain(S, { food: -4 }); S.crew.forEach(c => { c.fun = 100; E.think(c, S, 'What a party', 13, 60); }); for (let i = 1; i < S.crew.length; i++) E.bond(S, S.crew[i - 1], S.crew[i], 10); return 'The cake was beans. It was still a very good party.'; } },
    { label: 'A quiet toast', go: () => { all(S, 'A quiet toast', 3, 24); return null; } }] },
  dispute: { t: 'Raised voices', x: ev => `${ev.d.a} and ${ev.d.b} are arguing about whose turn it is to clean the filters. It is not about the filters. They want you to decide.`, c: (S, ev) => { const a = S.crew.find(c => c.id === ev.d.ia), b = S.crew.find(c => c.id === ev.d.ib); if (!a || !b) return [leave()]; const side = (x, y) => () => { E.think(x, S, 'The captain backed me', 7, 40); E.think(y, S, 'The captain took sides', -9, 40); E.bond(S, x, y, -10); return `${y.name} cleans the filters, loudly.`; }; return [
    { label: `Back ${a.name}`, go: side(a, b) }, { label: `Back ${b.name}`, go: side(b, a) },
    { label: 'Clean them yourself', sub: 'You lose some sleep', go: () => { const c = S.crew.find(c => c.cap) || a; c.rest = Math.max(5, c.rest - 40); E.bond(S, a, b, 12); return 'They end up helping. By the end they are laughing.'; } }]; } },
  short: { t: 'Something is burning', x: ev => `A cable has shorted in the ${ev.d.room}.`, c: () => [leave('Everyone, extinguishers')] },
  blight: { t: 'Spoiled stores', x: ev => `A seal failed overnight, and ${ev.d.n} food has gone bad.`, c: () => [leave('Throw it out')] },
  hush: { t: 'The quiet stretch', x: () => 'No stars ahead for a long way. People speak softly, and check on each other more than they need to.', c: () => [leave('Keep the lights warm')] },
  // --- after and during a fight
  won: { t: ev => `${ev.d.name} destroyed`, x: ev => (ev.d.boss === 3 ? 'The last gate is open. Past it hangs a small blue world with its lights on: Haven. ' : ev.d.boss ? 'The gate is open. ' : '') + `Your crew brings the salvage aboard: ${list(ev.d.g)}.`, c: (S, ev) => ev.d.boss === 3 ? [
    { label: 'Land on Haven', sub: 'Finish the journey', go: () => { E.end(S, 'won', `The ${S.ship.name} came down in a field at dawn. ${S.crew.length === 1 ? S.crew[0].name + ' walked' : 'All ' + S.crew.length + ' of you walked'} out into the grass.`); return null; } },
    { label: 'Keep flying', sub: 'Past Haven, enemies only get stronger', go: () => { E.nextSector(S); return null; } }] : [{ label: ev.d.boss ? 'Go through the gate' : 'Carry on', go: () => { if (ev.d.boss) E.nextSector(S); return null; } }] },
  surrender: { t: 'They want to talk', x: ev => `"Enough! Take what we have and let us go." ${ev.d.name} has stopped firing.`, c: S => [
    { label: 'Accept their surrender', sub: 'Most of the salvage, and no more shooting', go: () => { const r = E.truce(S); return `They unload the hold and limp away. (${list(r.g)})`; } },
    { label: 'Fight on', sub: 'All of the salvage', go: () => null }] },
  captive: { t: 'A wounded boarder', x: ev => `One of the boarders is still breathing. ${ev.d.c.name}, ${D.BACKS[ev.d.c.back].n.toLowerCase()}, looks at you and waits.`, card: ev => ev.d.c, c: (S, ev) => [
    { label: 'Offer them a place', sub: 'The crew may take a while to forgive', off: S.crew.length >= D.MAX_CREW, go: () => { const c = ev.d.c; c.inj.push({ n: 'Gunshot', sev: 45, bleed: 0, at: S.t, q: 0, inf: false }); E.join(S, c); S.crew.forEach(o => o !== c && E.bond(S, o, c, -ri(S, 5, 20))); return `${c.name} nods, then faints. Somebody should see to that wound.`; } },
    { label: 'Trade them for ransom', go: () => 'Their old crew pays up, grudgingly.' + give(S, { scrap: ri(S, 14, 22) }) },
    { label: 'Out of the airlock', go: () => { S.crew.forEach(c => E.has(c, 'cold') || E.think(c, S, 'We spaced a prisoner', -13, 72)); return 'It is quick. Nobody eats much that evening.'; } }] },
};
let S0 = null;
const tollOf = S => Math.round(14 + d(S) * 2.5);
function rocks(S, n) { let o = []; for (let i = 0; i < n; i++) { const r = pick(S, E.cells(S)); r.c.breach = 100; r.c.hp = Math.max(10, r.c.hp - 45); o.push(E.roomName(S, r.i)); for (const c of [...S.crew]) if (E.cellOf(c) === r.i) hurt(S, c, 'Shrapnel', 16); } E.damageHull(S, 4 * n, 'Rocks did it.'); return `The hull is open to space in the ${[...new Set(o)].join(' and the ')}. Get it sealed.`; }
export function sick(S, c) { c.inj.push({ n: 'Fever', sev: 16, bleed: 0, at: S.t, q: 0, inf: true }); }

export function makeEvent(S, type) {
  const seen = S.seen ||= [], ids = Object.keys(EVENTS).filter(k => EVENTS[k].at === type); let left = ids.filter(k => !seen.includes(k));
  if (!left.length) { S.seen = seen.filter(k => !ids.includes(k)); left = ids; }
  const id = pick(S, left); S.seen.push(id); return { id, d: {} };
}
export function incident(S) {
  const w = { meteor: 3, short: 3, raid: 4, fever: 3, party: 2, dispute: S.crew.length > 1 ? 2.5 : 0, stowaway: S.crew.length < 5 ? 2 : .5, blight: S.res.food > 10 ? 1.5 : 0, hush: 1 };
  if (S.lastInc) w[S.lastInc] = 0; if (S.t < 60) w.raid = w.fever = 0;
  if (S.crew.some(c => E.hp(c) < 45)) { w.raid *= .3; w.fever *= .3; w.meteor *= .5; } // the dark is patient, not cruel
  let r = rnd(S) * Object.values(w).reduce((a, b) => a + b), id; for (id in w) if ((r -= w[id]) <= 0) break;
  S.lastInc = id; const dd = {}, one = pick(S, S.crew);
  if (id === 'fever') { dd.name = one.name; sick(S, one); }
  if (id === 'party') dd.name = one.name;
  if (id === 'short') { const r = pick(S, E.cells(S).filter(c => c.m)); r.c.fire = 25; dd.room = E.roomName(S, r.i); }
  if (id === 'blight') { dd.n = Math.ceil(S.res.food * .3); E.gain(S, { food: -dd.n }); }
  if (id === 'stowaway') dd.c = E.makeCrew(S);
  if (id === 'dispute') { const [a, b] = [...S.crew].sort(() => rnd(S) - .5); Object.assign(dd, { a: a.name, b: b.name, ia: a.id, ib: b.id }); }
  if (id === 'hush') all(S, 'The quiet stretch', chance(S, .5) ? 5 : -5, 36);
  S.event = { id, d: dd }; S.fx.push({ k: 'sound', n: 'alert' });
}
export function describe(S) {
  const ev = S.event, X = EVENTS[ev.id]; S0 = S;
  return { title: typeof X.t === 'function' ? X.t(ev) : X.t, text: ev.res ?? X.x(ev), card: !ev.res && X.card ? X.card(ev) : null,
    choices: ev.res ? [{ label: 'Continue', go: () => null }] : X.c(S, ev) };
}
export function choose(S, n) {
  const ev = S.event, c = describe(S).choices[n]; if (!c || c.off) return; const out = c.go();
  if (S.event === ev) { if (out) { ev.res = out; if (!S.over) return; } S.event = null; }
}
