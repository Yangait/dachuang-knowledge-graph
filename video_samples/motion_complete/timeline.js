export const BPM = 96;
export const BEAT = 60 / BPM;
export const BAR = BEAT * 4;
export const b = n => n * BEAT;
export const DUR = 330;

export const SHOTS = [
  { id: 'source', t0: 0, t1: 40 },
  { id: 'lexer', t0: 40, t1: 80 },
  { id: 'parse', t0: 80, t1: 115 },
  { id: 'ir', t0: 115, t1: 160 },
  { id: 'codegen', t0: 160, t1: 200 },
  { id: 'link', t0: 200, t1: 235 },
  { id: 'load', t0: 235, t1: 270 },
  { id: 'exec', t0: 270, t1: 325 },
  { id: 'anatomy', t0: 325, t1: 365 },
  { id: 'alu', t0: 365, t1: 400 },
  { id: 'clock', t0: 400, t1: 415 },
  { id: 'payoff', t0: 415, t1: 420 },
];

export const CUES = [
  { t: 1.2, sfx: 'pop' }, { t: 8, sfx: 'bell' },
  { t: 20, sfx: 'tick' }, { t: 30, sfx: 'soft' }, { t: 40, sfx: 'whoosh' },
  { t: 48, sfx: 'tick' }, { t: 56, sfx: 'tick' }, { t: 66, sfx: 'soft' }, { t: 80, sfx: 'whoosh' },
  { t: 88, sfx: 'tick' }, { t: 96, sfx: 'tick' }, { t: 106, sfx: 'soft' }, { t: 115, sfx: 'whoosh' },
  { t: 124, sfx: 'tick' }, { t: 136, sfx: 'tick' }, { t: 150, sfx: 'soft' }, { t: 160, sfx: 'whoosh' },
  { t: 168, sfx: 'stamp' }, { t: 176, sfx: 'tick' }, { t: 188, sfx: 'soft' }, { t: 200, sfx: 'whoosh' },
  { t: 208, sfx: 'tick' }, { t: 216, sfx: 'tock' }, { t: 228, sfx: 'soft' }, { t: 235, sfx: 'whoosh' },
  { t: 244, sfx: 'tick' }, { t: 254, sfx: 'soft' }, { t: 270, sfx: 'whoosh' },
  { t: 278, sfx: 'tick' }, { t: 290, sfx: 'tick' }, { t: 304, sfx: 'impact' }, { t: 315, sfx: 'soft' },
  { t: 325, sfx: 'whoosh' }, { t: 334, sfx: 'tick' }, { t: 344, sfx: 'tick' }, { t: 356, sfx: 'soft' },
  { t: 365, sfx: 'whoosh' }, { t: 374, sfx: 'tick' }, { t: 384, sfx: 'stamp' }, { t: 395, sfx: 'soft' },
  { t: 400, sfx: 'whoosh' }, { t: 407, sfx: 'tick' }, { t: 415, sfx: 'bell' }, { t: 419, sfx: 'hush' },
];
export const HOLDS = [[0, 1.2], [418, 420]];
export const DROPS = [];
