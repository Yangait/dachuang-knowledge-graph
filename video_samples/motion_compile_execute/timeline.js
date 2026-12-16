// timeline.js — picture and score read the same clock.
export const BPM = 96;
export const BEAT = 60 / BPM; // 0.625s
export const BAR = BEAT * 4; // 2.5s
export const b = n => n * BEAT;
export const bar = n => n * BAR;
export const revealOn = (hit, dur, reveal = 0) => hit - reveal * dur;

export const DUR = 300; // 120 bars at 96 BPM

export const SHOTS = [
  { id: 'hook', t0: 0, t1: 12.5 },
  { id: 'source', t0: 12.5, t1: 37.5 },
  { id: 'lexer', t0: 37.5, t1: 62.5 },
  { id: 'parse', t0: 62.5, t1: 87.5 },
  { id: 'ir', t0: 87.5, t1: 112.5 },
  { id: 'codegen', t0: 112.5, t1: 137.5 },
  { id: 'link', t0: 137.5, t1: 155 },
  { id: 'load', t0: 155, t1: 172.5 },
  { id: 'exec', t0: 172.5, t1: 202.5 },
  { id: 'cpu-anatomy', t0: 202.5, t1: 240 },
  { id: 'alu-logic', t0: 240, t1: 275 },
  { id: 'register-clock', t0: 275, t1: 290 },
  { id: 'payoff', t0: 290, t1: DUR },
];

export const CUES = [
  { t: 1.2, sfx: 'pop' },
  { t: 8.0, sfx: 'bell' },
  { t: 12.5, sfx: 'whoosh' },
  { t: 20.0, sfx: 'tick' },
  { t: 25.0, sfx: 'tick' },
  { t: 30.0, sfx: 'soft' },
  { t: 37.5, sfx: 'whoosh' },
  { t: 45.0, sfx: 'tick' },
  { t: 55.0, sfx: 'tick' },
  { t: 60.0, sfx: 'soft' },
  { t: 62.5, sfx: 'whoosh' },
  { t: 70.0, sfx: 'tick' },
  { t: 78.0, sfx: 'tick' },
  { t: 85.0, sfx: 'soft' },
  { t: 87.5, sfx: 'whoosh' },
  { t: 95.0, sfx: 'tick' },
  { t: 104.0, sfx: 'tick' },
  { t: 110.0, sfx: 'soft' },
  { t: 112.5, sfx: 'whoosh' },
  { t: 121.0, sfx: 'stamp' },
  { t: 128.0, sfx: 'tick' },
  { t: 135.0, sfx: 'soft' },
  { t: 137.5, sfx: 'whoosh' },
  { t: 145.0, sfx: 'tick' },
  { t: 151.0, sfx: 'tock' },
  { t: 155.0, sfx: 'whoosh' },
  { t: 164.0, sfx: 'tick' },
  { t: 170.0, sfx: 'soft' },
  { t: 172.5, sfx: 'whoosh' },
  { t: 181.0, sfx: 'tick' },
  { t: 190.0, sfx: 'tick' },
  { t: 196.0, sfx: 'impact' },
  { t: 202.5, sfx: 'whoosh' },
  { t: 208.0, sfx: 'tick' },
  { t: 216.0, sfx: 'tick' },
  { t: 224.0, sfx: 'soft' },
  { t: 232.0, sfx: 'tick' },
  { t: 240.0, sfx: 'whoosh' },
  { t: 248.0, sfx: 'tick' },
  { t: 256.0, sfx: 'tick' },
  { t: 264.0, sfx: 'stamp' },
  { t: 275.0, sfx: 'whoosh' },
  { t: 282.0, sfx: 'tick' },
  { t: 288.0, sfx: 'soft' },
  { t: 290.0, sfx: 'bell' },
  { t: 298.0, sfx: 'hush' },
];

export const HOLDS = [[0, 1.4], [298, 300]];
export const DROPS = [];
