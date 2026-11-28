// INKBOUND — "The Unwritten Name": tempo grid, the single source of truth for picture, score, mix and cue check.
// Photoplay cue-sheet sections. Every section starts on the previous one's end; beats are in that section's tempo.
export const FPS = 24;

// [name, bpm, beats, cue-sheet mood]
const SECS = [
  ['PRE',     96, 2.5, 'projector starts, curtains part (no music)'],
  ['LEADER',  96, 8,   'countdown leader 3-2-1: a tick per number, a rolled chord when the 1 is struck out'],
  ['CARD1',   96, 6,   'Misterioso pickup (premise card)'],
  ['WAKE',    96, 14,  'Misterioso (chromatic creep), sforzando on the double take'],
  ['CARD2',   96, 6,   'Agitato pickup (deduction card)'],
  ['LINEUP',  96, 14,  'Agitato tremolo; dead stop (silence) when the iris halts'],
  ['CARD3',  132, 7,   'shout card: forearm cluster + tremolo'],
  ['REDACT', 132, 19,  'Hurry (stride); descending run = the brush; plink ... plonk'],
  ['LOOK',    72, 4.5, 'SILENCE (projector only) under the held iris'],
  ['TITLE',   80, 7,   'Maestoso: the Misterioso motif in major'],
  ['END',     80, 8,   '"Descend again." held chord; the print burns; curtains close'],
];

export const SEC = {};
let t = 0;
for (const [name, bpm, beats, mood] of SECS) {
  const beat = 60 / bpm, dur = beat * beats;
  SEC[name] = { name, bpm, beats, beat, t0: t, t1: t + dur, dur, mood };
  t += dur;
}
export const DUR = +t.toFixed(4);
export const at = (name, b = 0) => SEC[name].t0 + b * SEC[name].beat;
export const secAt = tt => { for (const k in SEC) if (tt < SEC[k].t1) return SEC[k]; return SEC.END; };

// Named hits: the picture lands on these, the score writes to them (cuecheck compares them).
export const HIT = {
  curtain:   at('PRE', .5),
  three:     at('LEADER', 0),
  two:       at('LEADER', 2.5),
  one:       at('LEADER', 5),
  strike:    at('LEADER', 6.25),     // an ink bar strikes the "1" out
  card1:     at('CARD1', 0),
  wake:      at('WAKE', 0),
  rise:      at('WAKE', 1),          // he pushes himself up
  tag:       at('WAKE', 6),          // turns his lapel: the tag
  take:      at('WAKE', 9),          // double take: the tag is blank
  card2:     at('CARD2', 0),
  lineup:    at('LINEUP', 0),
  halt:      at('LINEUP', 7.5),      // the iris stops on No. 4 — silence
  move:      at('LINEUP', 10),       // ...and moves on: undecided
  card3:     at('CARD3', 0),
  redact:    at('REDACT', 0),
  brush:     at('REDACT', 6),        // he raises the brush
  bar:       at('REDACT', 7),        // the bar runs across "ALL WHO TREAD"
  barDone:   at('REDACT', 9),
  grates:    at('REDACT', 12),       // steps onto the grates ...
  nothing:   at('REDACT', 15),       // ... nothing rises: plink ... plonk
  look:      at('LOOK', 0),
  title:     at('TITLE', 0),
  end:       at('END', 0),
  burn:      at('END', 4.5),
  curtainOut: at('END', 6),
};
