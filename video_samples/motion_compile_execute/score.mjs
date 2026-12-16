// score.mjs — 210s, 96 BPM, tier 1 synth.
// Dark stage, low drone, sparse mechanical ticks. No four-on-the-floor, no pop progression.
import { DUR, BPM, CUES } from './timeline.js';
export { DUR };

const CH = [
  ['D2', 'min11'],
  ['G2', 'min11'],
  ['Bb1', 'maj9'],
  ['A1', 'sus4'],
];

export default function score(S) {
  S.tempo(BPM);
  S.space({ room: .92, damp: .34, width: .8 });

  const drone = S.bus('drone', { gain: .5, reverb: .42, width: .65 });
  const low = S.bus('low', { gain: .28, reverb: .12, width: .55 });
  const music = S.bus('music', { gain: .30, reverb: .55, duck: .35, highpass: 120, width: .8 });
  const pulse = S.bus('pulse', { gain: .35, reverb: .16, width: .7 });
  const sfx = S.bus('sfx', { gain: .72, reverb: .18, width: .8 });

  const bars = Math.round(DUR / S.bar(1)); // 84
  // long quartal pads, one per 8 bars; no functional cadence
  for (let b = 0; b < bars; b += 8) {
    const [root, q] = CH[(b / 8) % CH.length];
    const notes = S.chord(root, q);
    drone.add(S.pad(notes, S.bar(8) * .98, { attack: 3.2, release: 5.5, cutoff: 900, voices: 5, cents: 9 }), S.bar(b), { gain: .75 });
    low.add(S.sub(root, S.bar(6), { harm: .12 }), S.bar(b), { gain: .52 });
  }

  // mechanical pulse: one soft kick every two bars, only after the first section
  for (let b = 4; b < bars - 2; b += 2) {
    if (b % 8 === 0) continue;
    low.add(S.kick({ tone: 44, start: 120, decay: .5, click: .18, drive: .18 }), S.bar(b), { gain: .34 });
  }
  // very sparse offbeat tick, not a drum loop
  for (let b = 6; b < bars - 2; b += 4) {
    pulse.add(S.hat({ decay: .035, tone: 5200 }), S.bar(b) + S.beat(2.5), { gain: .08, pan: .18 });
    pulse.add(S.rim({ decay: .05, tone: 1700 }), S.bar(b + 1) + S.beat(1.5), { gain: .10, pan: -.2 });
  }

  // low string-like swells at the two large reveals
  [[37.5, 'D3'], [112.5, 'G3'], [155, 'Bb2'], [202.5, 'D3'], [240, 'F3'], [275, 'A2']].forEach(([t, n]) => {
    music.add(S.pad(S.chord(n, 'quartal'), 9, { attack: 1.8, release: 3.2, cutoff: 1200 }), t, { gain: .24 });
  });

  for (const c of CUES) {
    const t = c.t;
    if (c.sfx === 'pop') sfx.add(S.pop('D6'), t, { gain: .45 });
    if (c.sfx === 'bell') sfx.add(S.bell('D5', 2.4, { ratio: 3.5, index: 3.2 }), t, { gain: .40 });
    if (c.sfx === 'tick') sfx.add(S.tick({ tone: 2000 }), t, { gain: .20, pan: Math.sin(t * .7) * .35 });
    if (c.sfx === 'soft') sfx.add(S.bell('A4', 1.5, { ratio: 2.1, index: 1.4 }), t, { gain: .18 });
    if (c.sfx === 'stamp') { sfx.add(S.impact({ size: .45 }), t, { gain: .45 }); pulse.add(S.tick({ tone: 900 }), t, { gain: .25 }); }
    if (c.sfx === 'tock') sfx.add(S.woodblock ? S.woodblock() : S.rim({ decay: .06, tone: 1000 }), t, { gain: .22 });
    if (c.sfx === 'whoosh') sfx.add(S.whoosh(.7), t - .49, { gain: .30 });
    if (c.sfx === 'impact') { sfx.add(S.impact({ size: .85 }), t, { gain: .75 }); low.add(S.crash(), t, { gain: .18 }); S.duck(t, .6); }
    if (c.sfx === 'hush') sfx.add(S.reverseCymbal(1.4), t, { gain: .12 });
  }

  // the one bright event: 7 lands
  sfx.add(S.shimmer(2.0), 196, { gain: .25 });
  // ending: a single low bell, then let the room decay
  sfx.add(S.bell('D4', 3.6, { ratio: 2.01, index: 1.1 }), 290, { gain: .26 });
}
