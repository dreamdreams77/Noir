"""Original photoplay score for INKBOUND — "The Unwritten Name": a cinema upright piano playing to a cue sheet.
Leader ticks → struck chord → Misterioso (the Name motif, A minor) → Agitato line-up with a dead stop → shout card
→ Hurry (stride) with a descending run for the brush → plink … plonk → SILENCE → Maestoso (the motif in A major)
→ final chord as the print burns. The piano plays every gag. All timings come from ../timeline.json."""
import sys, os, json
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '../../..'))
sys.path.insert(0, ROOT)
from core.audio import sampler as S
from core.audio.sfx import SR

S.seed(1926)
TL = json.load(open(os.path.join(HERE, '../timeline.json')))
SEC, HIT, DUR = TL['SEC'], TL['HIT'], TL['DUR']
def at(name, b=0.0): return SEC[name]['t0'] + b * SEC[name]['beat']
def bt(name): return SEC[name]['beat']

EV = []
KEYS = {}
P = 'upright'
def n(t, p, d, v=.6, pan=0.): EV.append((t, P, p, d, v, pan))
def chord(t, ps, d, v=.6, pan=0., roll=0.):
    for i, p in enumerate(ps): n(t + i * roll, p, d, v * (1 - .04 * i), pan)
def key(name, t): KEYS[name] = round(t, 4)
NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
def m2n(m): return NAMES[m % 12] + str(m // 12 - 1)
def midi(p): return int(round(S.midi(p)))
WHITE = [0, 2, 4, 5, 7, 9, 11]
def gliss(t, p0, p1, d, v0=.55, v1=.75, white=True):
    a, b = midi(p0), midi(p1); step = 1 if b > a else -1
    notes = [m for m in range(a, b + step, step) if (not white or m % 12 in WHITE)]
    for i, m in enumerate(notes):
        u = i / max(1, len(notes) - 1); n(t + u * d, m2n(m), .25, v0 + (v1 - v0) * u, (u - .5) * .4)
def trem(t, ps, d, rate=14, v=.5, cres=0.):
    k = 0; tt = t
    while tt < t + d - 1e-6:
        u = (tt - t) / d
        for p in ps[k % 2]: n(tt, p, 1 / rate * 1.2, v + cres * u, 0)
        tt += 1 / rate; k += 1
def stride(name, b0, b1, bass, chords, v=.5):
    B = bt(name); b = b0
    while b < b1 - 1e-6:
        i = int(round(b - b0))
        n(at(name, b), bass[i % len(bass)], B * .45, v, -.25); chord(at(name, b + .5), chords[i % len(chords)], B * .35, v * .72, -.1)
        b += 1

# the Name motif (A minor): E4 A4 C5 B4 | A4 G#4 A4 – – (beat offsets, pitch, length in beats)
NAME = [(0, 'E4', 1), (1, 'A4', 1), (2, 'C5', 1.5), (3.5, 'B4', .5), (4, 'A4', 1), (5, 'G#4', 1), (6, 'A4', 2)]

# ---------------- LEADER · ticks, then the struck chord ----------------
for nm in ('three', 'two', 'one'):
    key(nm, HIT[nm]); n(HIT[nm], 'A5', .12, .32, .3); n(HIT[nm], 'A1', .2, .45, -.3)
key('strike', HIT['strike'])
chord(HIT['strike'], ['A1', 'E2', 'Bb2'], 1.6, .85, -.3); chord(HIT['strike'], ['C#4', 'G4', 'Bb4', 'E5'], 1.4, .8, .2, roll=.02)   # diminished sforzando

# ---------------- CARD1 · the motif enters, alone ----------------
key('card1', at('CARD1'))
for b, p, l in NAME[:4]: n(at('CARD1', b), p, l * bt('CARD1') * .95, .46, .15)
n(at('CARD1', 0), 'A2', bt('CARD1') * 4, .32, -.25); n(at('CARD1', 4), 'F2', bt('CARD1') * 2, .3, -.25)

# ---------------- WAKE · Misterioso: chromatic creep in the bass ----------------
key('wake', at('WAKE'))
creep = ['A1', 'A#1', 'B1', 'C2', 'C#2', 'D2', 'D#2', 'E2']
for i in range(8): n(at('WAKE', i * .75), creep[i], bt('WAKE') * .4, .42, -.3)
key('rise', at('WAKE', 1)); chord(at('WAKE', 1), ['A2', 'E3', 'A3', 'C4'], 1.2, .4, 0, roll=.06)          # pushing himself up: a slow rolled chord
for k in range(6): n(at('WAKE', 3.6 + k * .2), 'E6' if k % 2 == 0 else 'F6', .08, .28, .3)                # dusting off his coat
for b, p, l in NAME[4:]: n(at('WAKE', b), p, l * bt('WAKE') * .9, .42, .15)
key('tag', at('WAKE', 6)); tt = at('WAKE', 6.2); k = 0                                                     # reading the tag: a nervous trill
while tt < at('WAKE', 8.7):
    n(tt, 'B4' if k % 2 == 0 else 'C5', .11, .3 + .12 * (tt - at('WAKE', 6.2)) / (at('WAKE', 8.7) - at('WAKE', 6.2)), .1); k += 1; tt += .11
n(at('WAKE', 6), 'E2', bt('WAKE') * 2.6, .32, -.3)
key('take', at('WAKE', 9))
chord(at('WAKE', 9), ['G#1', 'D2'], 1.0, .95, -.3); chord(at('WAKE', 9), ['F4', 'G#4', 'B4', 'D5'], .2, .9, .2)   # the double take
trem(at('WAKE', 9.3), [['F4', 'B4'], ['G#4', 'D5']], at('WAKE', 13.6) - at('WAKE', 9.3), 14, .4, -.2)

# ---------------- CARD2 · Agitato pickup ----------------
key('card2', at('CARD2'))
for i in range(6): chord(at('CARD2', i), ['A3', 'A4'] if i % 2 == 0 else ['A#3', 'A#4'], .2, .45 + i * .03, .15); n(at('CARD2', i), 'A1', .2, .45, -.3)

# ---------------- LINEUP · tremolo searching, a dead stop on No. 4, then on ----------------
key('lineup', at('LINEUP'))
trem(at('LINEUP'), [['C#4', 'G4'], ['E4', 'A#4']], HIT['halt'] - at('LINEUP') - .05, 12, .24, .3)
for i in range(7): n(at('LINEUP', i), ['A1', 'A1', 'G#1', 'G1', 'F#1', 'F1', 'E1'][i], .25, .45, -.3)
key('halt', HIT['halt']); chord(HIT['halt'], ['E1', 'E2'], .35, .7, -.3)          # the iris stops — and so does the piano
key('move', HIT['move'])
n(HIT['move'], 'D#5', .5, .4, .2); n(HIT['move'] + .45, 'C5', .7, .35, .2)       # "…or not?"
trem(at('LINEUP', 10.6), [['C#4', 'G4'], ['E4', 'A#4']], at('LINEUP', 13.2) - at('LINEUP', 10.6), 12, .22, .2)
chord(at('LINEUP', 13.3), ['A1', 'E2', 'A2'], .6, .5, -.3)

# ---------------- CARD3 · the shout: forearm cluster + tremolo ----------------
key('card3', at('CARD3'))
chord(at('CARD3'), ['C1', 'C#1', 'D1', 'D#1', 'E1', 'F1'], .9, .9, -.3)
trem(at('CARD3', .3), [['D4', 'G#4', 'D5'], ['F4', 'B4', 'F5']], SEC['CARD3']['dur'] - .5, 16, .5, .1)

# ---------------- REDACT · Hurry (132): stride in, the brush, plink … plonk ----------------
key('redact', at('REDACT'))
HB = [['A1', 'E2', 'A1', 'E2', 'F1', 'C2'], [['A3', 'C4', 'E4'], ['A3', 'C4', 'E4'], ['A3', 'D4', 'F4'], ['G#3', 'B3', 'E4']]]
stride('REDACT', 0, 6, HB[0], HB[1], .48)
for i, p in enumerate(['E5', 'A5', 'C6', 'B5', 'A5', 'G#5', 'A5', 'E5', 'A5', 'C6', 'E6', 'D6']): n(at('REDACT', i * .5), p, bt('REDACT') * .45, .45, .2)
key('brush', HIT['brush']); n(HIT['brush'] - .05, 'B6', .1, .35, .3); n(HIT['brush'], 'C7', .3, .45, .3)              # a wink: grace note
key('bar', HIT['bar']); gliss(HIT['bar'], 'C7', 'C4', HIT['barDone'] - HIT['bar'] - .05, .6, .5)                     # the brush stroke: a long descending run
key('barDone', HIT['barDone']); chord(HIT['barDone'], ['C2', 'G2', 'C3'], .9, .65, -.3); chord(HIT['barDone'], ['E5', 'G5', 'C6'], .7, .62, .2, roll=.015)
stride('REDACT', 10.5, 14.5, ['C2', 'G1', 'C2', 'G1'], [['E3', 'G3', 'C4'], ['D3', 'G3', 'B3']], .4)
key('grates', HIT['grates']); trem(HIT['grates'] + .1, [['F#5', 'C6'], ['A5', 'D#6']], HIT['nothing'] - HIT['grates'] - .2, 16, .2, .15)
key('nothing', HIT['nothing']); n(HIT['nothing'], 'E6', .3, .55, .3); n(HIT['nothing'] + bt('REDACT') * 1.2, 'C#6', .6, .45, .3)   # plink … plonk
n(at('REDACT', 17.2), 'E7', .12, .3, .3); n(at('REDACT', 17.3), 'G7', .3, .35, .3)                                    # the sly look

# ---------------- LOOK · silence (projector only) ----------------
key('look', HIT['look'])

# ---------------- TITLE · Maestoso: the Name motif, now in A major ----------------
key('title', at('TITLE'))
TB = bt('TITLE')
MAJ = [(0, 'E4', 1), (1, 'A4', 1), (2, 'C#5', 1.5), (3.5, 'B4', .5), (4, 'A4', 1), (5, 'G#4', 1), (6, 'A4', 1)]
for b, p, l in MAJ: n(at('TITLE', b), p, l * TB * .95, .62, .15); n(at('TITLE', b), m2n(midi(p) + 12), l * TB * .9, .4, .25)
for b, ch, bass in [(0, ['A3', 'C#4', 'E4'], 'A1'), (2, ['A3', 'C#4', 'F#4'], 'F#1'), (4, ['A3', 'D4', 'F#4'], 'D2'), (5, ['G#3', 'B3', 'E4'], 'E2'), (6, ['A3', 'C#4', 'E4'], 'A1')]:
    chord(at('TITLE', b), ch, TB * (2 if b < 4 else 1), .48, -.1, roll=.012); n(at('TITLE', b), bass, TB * 1.5, .6, -.3); n(at('TITLE', b), m2n(midi(bass) + 12), TB * 1.5, .4, -.3)

# ---------------- END · "Descend again." — the motif's first four notes, a held chord, the print burns ----------------
key('end', at('END'))
for b, p, l in NAME[:4]: n(at('END', b * .5), p, l * bt('END') * .5, .5, .15)
chord(at('END', 2.2), ['A1', 'E2', 'A2'], 3.5, .55, -.3); chord(at('END', 2.2), ['C4', 'E4', 'A4', 'C5'], 3.2, .5, .2, roll=.03)
key('burn', HIT['burn']); chord(HIT['burn'], ['C#5', 'D5', 'G#5'], 1.5, .32, .3)      # a sour high cluster as the film melts

mix = S.render(EV, dur=DUR + 1.5)
mix = S.room(mix, size=.28, mix=.14)
mix = mix[:int(round(DUR * SR))]
# section gains: make the two silences real (the halt in the line-up, and LOOK)
tt = np.arange(len(mix)) / SR
h, mv, lk = HIT['halt'], HIT['move'], SEC['LOOK']['t0']
pts = [(0, 0), (h + .35, 0), (h + .9, -40), (mv - .05, -40), (mv, 0), (lk - .1, 0), (lk + .5, -40), (SEC['TITLE']['t0'] - .02, -40), (SEC['TITLE']['t0'], 0), (DUR + 1, 0)]
gdb = np.interp(tt, [p[0] for p in pts], [p[1] for p in pts])
mix = (mix * (10 ** (gdb / 20))[:, None]).astype(np.float32)
sf.write(os.path.join(HERE, 'score.wav'), mix, SR)
json.dump({'keys': KEYS}, open(os.path.join(HERE, 'score.json'), 'w'), indent=1)
open(os.path.join(HERE, 'CREDITS_music.txt'), 'w').write('\n'.join(S.credits([P])) + '\n')
print('score.wav', round(len(mix) / SR, 2), 's, events', len(EV), 'peak', round(float(np.abs(mix).max()), 3))
