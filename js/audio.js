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
  tap: () => tone(520, 430, .04, 'triangle', .05), laser: () => { tone(1100, 240, .12, 'square', .025); tone(1100, 240, .12, 'square', .02, .18); }, ion: () => tone(300, 1500, .2, 'triangle', .05),
  rail: () => { tone(1800, 60, .18, 'sawtooth', .04); tone(80, 40, .25, 'triangle', .1); }, missile: () => tone(110, 420, .5, 'sawtooth', .025),
  hit: () => { tone(160, 35, .28, 'sawtooth', .06); tone(70, 30, .3, 'triangle', .13); }, ouch: () => { tone(130, 30, .4, 'sawtooth', .09); tone(60, 25, .45, 'triangle', .18); }, block: () => tone(900, 1300, .14, 'triangle', .045),
  shot: () => tone(700, 160, .06, 'square', .02), down: () => seq([392, 294, 220], .18, 'square', .035, .11), death: () => seq([330, 262, 208, 156], .45, 'triangle', .1, .24),
  good: () => seq([523, 659, 784], .16, 'triangle', .055, .08), alert: () => seq([660, 494, 660], .14, 'square', .03, .15), jump: () => { tone(90, 700, 1.1, 'sawtooth', .035); tone(180, 1400, 1.1, 'triangle', .05); },
  vent: () => tone(900, 90, .8, 'sawtooth', .03), boom: () => { tone(200, 24, .9, 'sawtooth', .12); tone(65, 22, 1.1, 'triangle', .22); }, build: () => { tone(1300, 1000, .07, 'square', .03); tone(620, 480, .18, 'triangle', .07, .05); },
};
export function play(n) { if (on && ctx?.state === 'running' && S[n]) try { S[n](); } catch { /* ignore */ } }
