// INKBOUND — "The Unwritten Name": film assembly.
// Frame pipeline: shot paints a tonal 4:3 frame → Redraw (ink lines, wash steps, boiling hatch) → iris (a mask in the camera)
// → FilmPost (silver print, grain, flicker, weave, scratches, burn) → dust/hair → projected into the 4:3 gate
// between theatre curtains. Motion is sampled at 16 fps ("hand-cranked"); flicker and weave run at 24.
import { Redraw } from './engine/redraw.js';
import { FilmPost, damage } from './engine/film.js';
import { intertitle, iris, theatre } from './engine/cards.js';
import { setFrame, S as IS, form, grey } from './engine/ink.js';
import { SEC, DUR as D, HIT, secAt } from './timeline.js';
import { CARDS } from './cardspecs.js';
import * as SH from './shots.js';

export const DUR = D;
const W = 1920, H = 1080, FW = 1440, FH = 1080, GATE = { x: 240, y: 0, w: FW, h: FH };
const fc = document.createElement('canvas'); fc.width = FW; fc.height = FH; const fg = fc.getContext('2d');
let RD = null, FP = null;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };

// per-section print: damage strength, sepia (warmer = calmer), motion sampling. Colder & harsher as the case turns.
const LOOK = {
  PRE: { str: .7, sepia: .12, fps: 16 }, LEADER: { str: .75, sepia: .1, fps: 24 }, CARD1: { str: .55, sepia: .16, fps: 16 },
  WAKE: { str: .5, sepia: .18, fps: 16 }, CARD2: { str: .6, sepia: .12, fps: 16 }, LINEUP: { str: .7, sepia: .08, fps: 16 },
  CARD3: { str: .85, sepia: .06, fps: 18, crank: 1.3 }, REDACT: { str: .7, sepia: .1, fps: 18, crank: 1.15 },
  LOOK: { str: .35, sepia: .24, fps: 16 }, TITLE: { str: .45, sepia: .26, fps: 16 }, END: { str: .55, sepia: .22, fps: 16 },
};
const SHOTS = { WAKE: SH.wake, LINEUP: SH.lineup, REDACT: SH.redact, LOOK: (g) => SH.redact(g, SEC.REDACT.dur - .001) };

// ---- the countdown leader: 3 · 2 · 1, a sweeping hand, and the 1 struck out by an ink bar ----
function leader(g, lt) {
  const B = SEC.LEADER.beat, b = lt / B;
  const num = b < 2.5 ? 3 : b < 5 ? 2 : 1, b0 = num === 3 ? 0 : num === 2 ? 2.5 : 5, span = num === 1 ? 3 : 2.5;
  const ph = clamp((b - b0) / Math.min(span, 2.5));
  g.fillStyle = grey(.62); g.fillRect(0, 0, FW, FH);
  const cx = FW / 2, cy = FH / 2;
  // the sweep: the passed sector prints darker
  g.fillStyle = grey(.42); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 900, -Math.PI / 2, -Math.PI / 2 + ph * Math.PI * 2); g.closePath(); g.fill();
  g.strokeStyle = grey(.95); g.lineWidth = 7;
  for (const r of [300, 400]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
  g.lineWidth = 4; g.beginPath(); g.moveTo(0, cy); g.lineTo(FW, cy); g.moveTo(cx, 0); g.lineTo(cx, FH); g.stroke();
  g.strokeStyle = grey(.12); g.lineWidth = 5; g.beginPath(); g.moveTo(cx, cy); const a = -Math.PI / 2 + ph * Math.PI * 2; g.lineTo(cx + Math.cos(a) * 900, cy + Math.sin(a) * 900); g.stroke();
  g.font = '700 470px "Old Standard TT"'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = grey(.06); g.fillText(String(num), cx, cy + 20);
  g.fillStyle = grey(.95); g.fillText(String(num), cx - 6, cy + 14);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.font = '700 34px "Old Standard TT"'; g.fillStyle = grey(.95); g.fillText('PICTURE START', 40, 60); g.fillText('INKBOUND · REEL 1', FW - 340, FH - 40);
  // the strike: a ragged ink bar drawn across the 1, left to right
  if (b >= 6.25) {
    const k = ss((b - 6.25) / .55), x0 = cx - 230, x1 = x0 + 460 * k, y = cy + 10;
    const pts = [[x0, y - 70]]; for (let x = x0; x < x1; x += 30) pts.push([x, y - 74 + Math.sin(x * .3) * 6]);
    pts.push([x1, y - 60], [x1 + 14, y], [x1, y + 62]); for (let x = x1; x > x0; x -= 30) pts.push([x, y + 72 + Math.sin(x * .5) * 6]);
    form(g, pts, { v: .03, line: 2, seed: 9 });
  }
}

export function renderFilm(g, t, Q) {
  RD = RD || new Redraw(FW, FH); FP = FP || new FilmPost(FW, FH);
  const sec = secAt(t), look = LOOK[sec.name], frame = Math.floor(t * 24 + 1e-6);
  const ta = Math.floor(t * look.fps + 1e-6) / look.fps;
  const lt = Math.max(0, ta - sec.t0);
  fg.setTransform(1, 0, 0, 1, 0, 0); fg.globalAlpha = 1; fg.globalCompositeOperation = 'source-over'; fg.filter = 'none';
  let src = fc, exposure = 1, burn = 0;
  const card = CARDS[sec.name];
  if (sec.name === 'PRE') {
    fg.fillStyle = '#0e0d0b'; fg.fillRect(0, 0, FW, FH);
    exposure = .25 + .6 * ss((t - HIT.curtain) / .6);
  } else if (sec.name === 'LEADER') {
    leader(fg, t - sec.t0);
    if (t > HIT.strike + 1.1) exposure = 1 + 2.5 * ss((t - HIT.strike - 1.1) / .35);   // flash frame into the picture
  } else if (card) {
    intertitle(fg, FW, FH, card, t - sec.t0);
  } else {
    setFrame(ta, { boil: 1 }); IS.sepLine = .5;
    fg.fillStyle = '#fff'; fg.fillRect(0, 0, FW, FH);
    fg.save(); SHOTS[sec.name](fg, lt, ta); fg.restore();
    src = RD.render(fc, { frame });
  }
  const ir = irisAt(t);
  if (ir) {
    if (src !== fc) { fg.setTransform(1, 0, 0, 1, 0, 0); fg.drawImage(src, 0, 0); src = fc; }
    iris(fg, FW, FH, ir.x, ir.y, ir.r, 4);
  }
  // the ending: the print catches in the gate and burns through to the bare lamp
  if (t >= HIT.burn) {
    if (src !== fc) { fg.setTransform(1, 0, 0, 1, 0, 0); fg.drawImage(src, 0, 0); src = fc; }
    // the film melts from the heat of the lamp: blistering holes that spread and merge, brown-edged
    const k = (t - HIT.burn) / 1.5;
    const BL = [[.62, .38, 0], [.55, .5, .12], [.7, .55, .22], [.45, .3, .35], [.35, .6, .45], [.8, .25, .5]];
    for (const [ux, uy, d] of BL) {
      const kk = clamp((k - d) / (1 - d)); if (kk <= 0) continue;
      const r = 20 + 760 * kk ** 1.6, bx = FW * ux, by = FH * uy;
      const ed = fg.createRadialGradient(bx, by, r * .7, bx, by, r * 1.18);
      ed.addColorStop(0, 'rgba(60,30,12,.95)'); ed.addColorStop(.5, 'rgba(110,60,25,.7)'); ed.addColorStop(1, 'rgba(0,0,0,0)');
      fg.fillStyle = ed; fg.beginPath(); fg.arc(bx, by, r * 1.18, 0, 7); fg.fill();
    }
    for (const [ux, uy, d] of BL) {
      const kk = clamp((k - d) / (1 - d)); if (kk <= 0) continue;
      const r = 20 + 760 * kk ** 1.6, bx = FW * ux, by = FH * uy;
      fg.fillStyle = 'rgb(255,250,236)'; fg.beginPath();
      for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, rr = r * (.82 + .12 * Math.sin(a * 5 + ux * 9) + .06 * Math.sin(a * 11 + uy * 7)); fg.lineTo(bx + Math.cos(a) * rr, by + Math.sin(a) * rr); }
      fg.fill();
    }
    exposure = 1 + .6 * ss(k);
    burn = ss(k);
  }
  const fp = { frame, strength: look.str, sepia: look.sepia, crank: look.crank ?? 1, exposure };
  if (burn) fp.burn = 1 + burn * 3;
  if (card) fp.halation = 1.4;
  const dev = FP.render(src, fp);
  const curtain = t < HIT.three ? ss((t - HIT.curtain) / 1.1) : 1 - ss((t - HIT.curtainOut) / 1.1);
  theatre(g, W, H, GATE, Math.max(.3, FP.mean * (sec.name === 'PRE' ? exposure : 1)), curtain);
  g.save(); g.beginPath(); g.roundRect(GATE.x, GATE.y, GATE.w, GATE.h, 22); g.clip();
  g.drawImage(dev, GATE.x, GATE.y);
  damage(g, GATE.x, GATE.y, FW, FH, frame, look.str);
  g.restore();
  if (curtain < 1) curtainsOver(g, curtain, Math.max(.55, FP.mean));
}

function curtainsOver(g, open, spill) {
  const cover = (1 - open) * (W / 2 + 10);
  if (cover < 1) return;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  theatre(x, W, H, { x: W / 2, y: 0, w: 0, h: H }, spill, 1);
  g.save();
  g.drawImage(c, 0, 0, W / 2, H, cover - W / 2, 0, W / 2, H);
  g.drawImage(c, W / 2, 0, W / 2, H, W - cover, 0, W / 2, H);
  g.save(); g.beginPath(); g.rect(0, 0, cover, H); g.rect(W - cover, 0, cover, H); g.clip();
  g.globalCompositeOperation = 'screen';
  const fl = g.createRadialGradient(W / 2, H + 120, 60, W / 2, H + 120, 1250);
  fl.addColorStop(0, 'rgba(255,170,110,.42)'); fl.addColorStop(.55, 'rgba(170,70,50,.16)'); fl.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fl; g.fillRect(0, 0, W, H); g.restore();
  for (const [x0, dir] of [[cover, -1], [W - cover, 1]]) { const gr = g.createLinearGradient(x0, 0, x0 + dir * 60, 0); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(Math.min(x0, x0 + dir * 60), 0, 60, H); }
  g.restore();
}

// iris in / out (film coordinates)
function irisAt(t) {
  const full = 1900;
  if (t >= SEC.WAKE.t0 && t < SEC.WAKE.t0 + SEC.WAKE.beat * 2.2) {           // opens on the man in the ink pool
    const k = ss((t - SEC.WAKE.t0) / (SEC.WAKE.beat * 2.2));
    return { x: 700, y: 860, r: 8 + k * full };
  }
  if (t >= SEC.LINEUP.t0 && t < SEC.LINEUP.t1) {                             // searches the line-up, halts on No. 4, moves on
    const b = (t - SEC.LINEUP.t0) / SEC.LINEUP.beat, X = SH.SUSPECT_X;
    const xs = [[0, X[0]], [1.2, X[0]], [3, X[1]], [4.6, X[2]], [6.6, X[3]], [10, X[3]], [11.4, X[4]], [14, X[4]]];
    let x = X[0]; for (let i = 1; i < xs.length; i++) if (b < xs[i][0]) { const [b0, a] = xs[i - 1], [b1, c] = xs[i]; x = a + (c - a) * ss((b - b0) / (b1 - b0)); break; } else x = xs[i][1];
    let r = 250;
    if (b < 1.2) r = full - (full - 250) * ss(b / 1.2);
    if (b > 12.2) r = 250 + (full - 250) * ss((b - 12.2) / 1.6);
    if (b >= 7.5 && b < 10) r = 250 - 40 * Math.sin(ss((b - 7.5) / 2.5) * Math.PI);   // a held, tightening look at No. 4
    return { x, y: 520, r };
  }
  if (t >= SEC.LOOK.t0 && t < SEC.LOOK.t1) {                                 // closes on his face, holds half-open: he knows
    const b = (t - SEC.LOOK.t0) / SEC.LOOK.beat, hd = SH.inspectorHeadAtEnd();
    let r;
    if (b < 1.6) r = full - (full - 170) * ss(b / 1.6);
    else if (b < 3.6) r = 170;
    else r = 170 * (1 - ss((b - 3.6) / .8));
    return { x: hd[0], y: hd[1] + 20, r: Math.max(.5, r) };
  }
  return null;
}

export function events() {
  const ev = [];
  for (const k in SEC) ev.push({ t: SEC[k].t0, type: 'section', name: k });
  for (const k in HIT) ev.push({ t: HIT[k], type: 'hit', name: k });
  return ev.sort((a, b) => a.t - b.t);
}
