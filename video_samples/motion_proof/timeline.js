// 30-second motion proof — one continuous object path.
export const BPM = 96;
export const BEAT = 60 / BPM;
export const BAR = BEAT * 4;
export const b = n => n * BEAT;
export const DUR = 30;

export const SHOTS = [
  { id: 'source', t0: 0, t1: 5 },
  { id: 'ast', t0: 5, t1: 10 },
  { id: 'tac', t0: 10, t1: 15 },
  { id: 'isa', t0: 15, t1: 20 },
  { id: 'alu', t0: 20, t1: 26 },
  { id: 'result', t0: 26, t1: 30 },
];

export const CUES = [
  { t: .8, sfx: 'pop' },
  { t: 2.2, sfx: 'tick' },
  { t: 3.1, sfx: 'tick' },
  { t: 5.0, sfx: 'whoosh' },
  { t: 6.7, sfx: 'tick' },
  { t: 8.5, sfx: 'soft' },
  { t: 10.0, sfx: 'whoosh' },
  { t: 11.8, sfx: 'tick' },
  { t: 13.4, sfx: 'tick' },
  { t: 15.0, sfx: 'whoosh' },
  { t: 16.8, sfx: 'stamp' },
  { t: 18.6, sfx: 'tick' },
  { t: 20.0, sfx: 'whoosh' },
  { t: 22.0, sfx: 'tick' },
  { t: 24.0, sfx: 'tick' },
  { t: 26.0, sfx: 'impact' },
  { t: 28.2, sfx: 'bell' },
];

export const HOLDS = [[0, .8], [28, 30]];
export const DROPS = [];
