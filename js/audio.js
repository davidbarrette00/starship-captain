// Small synthesised sounds; nothing to download.
let ctx = null, on = true;
export const setSound = v => { on = v; };
export function unlock() { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); } catch { /* no audio here */ } }
function tone(f0, f1, dur, type = 'square', vol = .05, at = 0) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
const seq = (fs, d, type, vol, gap) => fs.forEach((f, i) => tone(f, f * 1.01, d, type, vol, i * gap));
const S = {
  tap: () => tone(520, 430, .04, 'triangle', .05), flash: () => tone(1180, 1480, .07, 'triangle', .08), perfect: () => { tone(1320, 1980, .14, 'triangle', .08); }, quick: () => tone(990, 1100, .08, 'triangle', .05), early: () => tone(180, 120, .14, 'sawtooth', .04),
  ammo: () => { tone(150, 32, .28, 'sawtooth', .08); tone(65, 28, .3, 'triangle', .15); }, energy: () => { tone(1100, 180, .18, 'sawtooth', .035); tone(300, 90, .2, 'square', .03); }, block: () => { tone(1500, 2600, .16, 'triangle', .1); tone(750, 1200, .12, 'square', .03); }, shield: () => tone(700, 1100, .16, 'triangle', .07), miss: () => tone(500, 250, .15, 'triangle', .04),
  wreck: () => { tone(200, 24, .55, 'sawtooth', .1); tone(65, 22, .6, 'triangle', .18); }, blast: () => { tone(120, 20, .8, 'sawtooth', .13); tone(50, 20, .9, 'triangle', .24); }, boom: () => { tone(200, 24, .9, 'sawtooth', .12); tone(65, 22, 1.1, 'triangle', .22); }, mend: () => seq([523, 659], .1, 'triangle', .04, .06),
  stopped: () => seq([620, 930], .12, 'triangle', .06, .06), last: () => seq([330, 262], .2, 'sawtooth', .04, .12), yield: () => seq([392, 523, 659, 784], .22, 'triangle', .06, .1),
  win: () => seq([523, 659, 784, 1046], .18, 'triangle', .07, .09), warp: () => { tone(90, 700, .8, 'sawtooth', .035); tone(180, 1400, .8, 'triangle', .05); }, build: () => { tone(1300, 1000, .07, 'square', .03); tone(620, 480, .18, 'triangle', .07, .05); }, remove: () => tone(420, 240, .1, 'triangle', .06), no: () => tone(200, 150, .12, 'square', .03),
};
export function play(n) { if (on && ctx?.state === 'running' && S[n]) try { S[n](); } catch { /* ignore */ } }
