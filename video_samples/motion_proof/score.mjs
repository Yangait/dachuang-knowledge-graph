import { DUR, BPM, CUES } from './timeline.js';
export { DUR };

export default function score(S) {
  S.tempo(BPM);
  S.space({ room: .9, damp: .35, width: .8 });
  const drone = S.bus('drone', { gain: .48, reverb: .4, width: .65 });
  const low = S.bus('low', { gain: .25, reverb: .1 });
  const pulse = S.bus('pulse', { gain: .3, reverb: .12 });
  const sfx = S.bus('sfx', { gain: .7, reverb: .18 });
  // D minor drone; no cadence, no four-on-the-floor
  drone.add(S.pad(S.chord('D2', 'min11'), 15, { attack: 1.2, release: 4, cutoff: 900, voices: 5 }), 0, { gain: .7 });
  drone.add(S.pad(S.chord('G2', 'min11'), 15, { attack: 1.5, release: 4, cutoff: 1000, voices: 5 }), 15, { gain: .6 });
  low.add(S.sub('D2', 13, { harm: .12 }), 0, { gain: .45 });
  for (let t = 4; t < 28; t += 4) low.add(S.kick({ tone: 44, decay: .5, click: .18, drive: .15 }), t, { gain: .28 });
  for (const c of CUES) {
    if (c.sfx === 'pop') sfx.add(S.pop('D6'), c.t, { gain: .4 });
    if (c.sfx === 'tick') sfx.add(S.tick({ tone: 1900 }), c.t, { gain: .18, pan: Math.sin(c.t) * .3 });
    if (c.sfx === 'whoosh') sfx.add(S.whoosh(.7), c.t - .49, { gain: .32 });
    if (c.sfx === 'soft') sfx.add(S.bell('A4', 1.3, { ratio: 2.1, index: 1.2 }), c.t, { gain: .18 });
    if (c.sfx === 'stamp') sfx.add(S.impact({ size: .45 }), c.t, { gain: .4 });
    if (c.sfx === 'impact') { sfx.add(S.impact({ size: .8 }), c.t, { gain: .75 }); low.add(S.crash(), c.t, { gain: .15 }); }
    if (c.sfx === 'bell') sfx.add(S.bell('D5', 3.0, { ratio: 2.01, index: 1.1 }), c.t, { gain: .3 });
  }
  pulse.add(S.hat({ decay: .03, tone: 5000 }), 22.5, { gain: .08 });
}
