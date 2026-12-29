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
  tap: () => tone(520, 430, .04, 'triangle', .05), ready: () => tone(880, 1320, .07, 'triangle', .06), perfect: () => { tone(1320, 1980, .12, 'triangle', .07); tone(180, 50, .16, 'square', .05); }, quick: () => { tone(990, 1100, .08, 'triangle', .05); tone(170, 60, .12, 'square', .04); }, slow: () => tone(160, 60, .12, 'square', .035), early: () => tone(180, 120, .14, 'sawtooth', .04),
  heat: () => tone(1000, 200, .13, 'sawtooth', .03), frost: () => { tone(1700, 1100, .12, 'triangle', .05); tone(2300, 1700, .1, 'triangle', .03, .04); }, static: () => tone(300, 1700, .14, 'square', .025), blast: () => { tone(150, 32, .28, 'sawtooth', .07); tone(65, 28, .3, 'triangle', .14); },
  react: () => { tone(220, 30, .5, 'sawtooth', .1); tone(70, 24, .55, 'triangle', .2); seq([784, 1046, 1568], .14, 'triangle', .06, .05); }, parry: () => { tone(1500, 2600, .16, 'triangle', .1); tone(750, 1200, .12, 'square', .03); }, block: () => tone(520, 380, .1, 'triangle', .08), ouch: () => { tone(130, 30, .35, 'sawtooth', .09); tone(60, 25, .4, 'triangle', .18); }, chip: () => tone(200, 90, .1, 'sawtooth', .04),
  short: () => { tone(1400, 80, .4, 'sawtooth', .06); tone(90, 60, .4, 'square', .04); }, spotOn: () => seq([1175, 1568], .07, 'square', .02, .06), spot: () => seq([1046, 1568, 2093], .1, 'triangle', .08, .04), over: () => { seq([262, 392, 523, 784], .24, 'sawtooth', .035, .05); tone(90, 35, .5, 'triangle', .14); }, broke: () => tone(1800, 200, .35, 'triangle', .07), beam: () => tone(140, 420, .9, 'sawtooth', .025),
  boom: () => { tone(200, 24, .9, 'sawtooth', .12); tone(65, 22, 1.1, 'triangle', .22); }, win: () => seq([523, 659, 784, 1046], .18, 'triangle', .07, .09), warp: () => { tone(90, 700, .8, 'sawtooth', .035); tone(180, 1400, .8, 'triangle', .05); }, build: () => { tone(1300, 1000, .07, 'square', .03); tone(620, 480, .18, 'triangle', .07, .05); }, no: () => tone(200, 150, .12, 'square', .03),
};
export function play(n) { if (on && ctx?.state === 'running' && S[n]) try { S[n](); } catch { /* ignore */ } }
