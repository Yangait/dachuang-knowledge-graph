import { DUR, BPM, CUES } from './timeline.js';
export { DUR };

const K = 330 / 420;

export default function score(S) {
  S.tempo(BPM);
  S.space({ room: .92, damp: .35, width: .8 });
  const drone = S.bus('drone', { gain: .45, reverb: .42, width: .65 });
  const low = S.bus('low', { gain: .24, reverb: .1 });
  const pulse = S.bus('pulse', { gain: .28, reverb: .12 });
  const sfx = S.bus('sfx', { gain: .7, reverb: .18 });
  const chords = [['D2','min11'],['G2','min11'],['Bb1','maj9'],['A1','sus4']];
  const bars = Math.round(DUR / S.bar(1));
  for (let b = 0; b < bars; b += 8) {
    const [r, q] = chords[(b / 8) % chords.length];
    drone.add(S.pad(S.chord(r, q), S.bar(8) * .98, { attack: 3, release: 5, cutoff: 900 }), S.bar(b), { gain: .7 });
    low.add(S.sub(r, S.bar(6), { harm: .1 }), S.bar(b), { gain: .4 });
  }
  for (let t = 30; t < DUR; t += 22) low.add(S.kick({ tone: 44, decay: .5, click: .15 }), t, { gain: .25 });
  for (const c of CUES) {
    const t = c.t * K;
    if (c.sfx === 'pop') sfx.add(S.pop('D6'), t, { gain: .35 });
    if (c.sfx === 'tick') sfx.add(S.tick({ tone: 1900 }), t, { gain: .16, pan: Math.sin(t) * .3 });
    if (c.sfx === 'soft') sfx.add(S.bell('A4', 1.2, { ratio: 2.1, index: 1.1 }), t, { gain: .15 });
    if (c.sfx === 'whoosh') sfx.add(S.whoosh(.7), t - .49, { gain: .25 });
    if (c.sfx === 'stamp') sfx.add(S.impact({ size: .45 }), t, { gain: .35 });
    if (c.sfx === 'tock') sfx.add(S.rim({ decay: .06, tone: 1000 }), t, { gain: .2 });
    if (c.sfx === 'impact') sfx.add(S.impact({ size: .8 }), t, { gain: .7 });
    if (c.sfx === 'bell') sfx.add(S.bell('D4', 3, { ratio: 2.01, index: 1.1 }), t, { gain: .25 });
    if (c.sfx === 'hush') sfx.add(S.reverseCymbal(1.2), t, { gain: .1 });
  }
}
