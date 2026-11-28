// "The Unwritten Name" — shots. Each shot paints a TONAL 4:3 frame (1440×1080, grey values = print density);
// film.js runs it through Redraw (ink + hatch) and FilmPost (print + ageing). lt = seconds since the section started.
import { contactShadow, rnd } from './sets.js';
import { drawFigure, P0, walkPose, mixPose, solve, projector, BODY } from './engine/figure.js';
import { form, stroke, grey, rectPts, ellipsePts, mottle, catmull } from './engine/ink.js';
import { INSPECTOR, EXPR, pose } from './chars.js';
import { SEC } from './timeline.js';

const W = 1440, H = 1080;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lin = x => clamp(x);
const clonePose = p => mixPose(p, p, 0);

export function poseAt(b, keys, ease = ss) {
  const val = v => typeof v === 'function' ? v(b) : v;
  if (b <= keys[0][0]) return clonePose(val(keys[0][1]));
  for (let i = 1; i < keys.length; i++) if (b < keys[i][0]) {
    const [b0, A] = keys[i - 1], [b1, Bv] = keys[i];
    return mixPose(val(A), val(Bv), ease((b - b0) / (b1 - b0)));
  }
  return clonePose(val(keys[keys.length - 1][1]));
}
export function numAt(b, keys, ease = ss) {
  if (b <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (b < keys[i][0]) { const [b0, a] = keys[i - 1], [b1, c] = keys[i]; return lerp(a, c, ease((b - b0) / (b1 - b0))); }
  return keys[keys.length - 1][1];
}
// screen points of a figure: [palm mid x, y, L hand, R hand, head]
export function jointsOf(ch, opt) {
  const B = BODY[ch.body || 'adult'], J = solve(opt.pose, B), s = opt.scale;
  const low = Math.min(J.legs.L.sole[1], J.legs.R.sole[1], J.legs.L.toe[1], J.legs.R.toe[1], J.legs.L.heel[1], J.legs.R.heel[1]);
  const pr = projector(opt.x, opt.ground + low * s, s, opt.yaw);
  return { L: pr.P(J.arms.L.hand), R: pr.P(J.arms.R.hand), head: pr.P(J.head), Lw: pr.P(J.arms.L.wr), Rw: pr.P(J.arms.R.wr) };
}

// ---------- shared set: the ink cathedral nave ----------
function nave(g, o = {}) {
  const floorY = o.floorY ?? 860;
  // back wall: pale stone, coursed
  form(g, rectPts(-20, -20, W + 40, floorY + 20), { v: .74, line: 0, grad: .16, seed: 1 });
  mottle(g, 0, 0, W, floorY, .12, 2);
  g.strokeStyle = grey(.6, .55); g.lineWidth = 1.2;
  for (let y = 40, r = 0; y < floorY; y += 54, r++) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); for (let x = (r % 2) * 60; x < W; x += 120) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 54); g.stroke(); } }
  // pointed arches: dark openings with a lit sill
  for (const [cx, w, top] of o.arches || [[260, 220, 210], [720, 300, 120], [1180, 220, 210]]) {
    const pts = [[cx - w / 2, floorY - 10], [cx - w / 2, top + w * .55], ...catmull([[cx - w / 2, top + w * .55], [cx - w * .3, top + w * .12], [cx, top], [cx + w * .3, top + w * .12], [cx + w / 2, top + w * .55]], false, 6), [cx + w / 2, floorY - 10]];
    form(g, pts.map(([x, y]) => [x - 18, y - 18]).concat(), { v: .6, line: 2.4, seed: cx });
    form(g, pts, { v: .14, line: 2.2, grad: .25, seed: cx + 1, shade: 8 });
  }
  // floor: flagstones in perspective
  form(g, [[0, floorY], [W, floorY], [W, H], [0, H]], { v: .5, line: 2.4, grad: .2, seed: 3 });
  g.strokeStyle = grey(.34, .7); g.lineWidth = 1.4;
  for (let k = 1; k < 6; k++) { const y = floorY + (H - floorY) * (k / 6) ** 1.6; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  for (let k = -8; k <= 8; k++) { g.beginPath(); g.moveTo(W / 2 + k * 90, floorY); g.lineTo(W / 2 + k * 260, H); g.stroke(); }
  // a shaft of light from a high window
  if (o.shaft !== false) {
    const gr = g.createLinearGradient(300, 0, 620, floorY); gr.addColorStop(0, 'rgba(255,255,255,.32)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(330, 0); g.lineTo(470, 0); g.lineTo(820, floorY + 60); g.lineTo(560, floorY + 60); g.fill();
  }
}

// ============ WAKE · locked full shot: he comes to in a pool of ink; the tag in his coat is blank ============
export function wake(g, lt) {
  const B = SEC.WAKE.beat, b = lt / B, s = 104, gy = 958;
  nave(g);
  // the ink pool he woke up in
  form(g, ellipsePts(700, gy + 6, 250, 34, 0, 40), { v: .07, line: 2, seed: 41 });
  for (let i = 0; i < 9; i++) { const a = rnd(i, 4) * Math.PI * 2, d = 250 + rnd(i, 5) * 90; form(g, ellipsePts(700 + Math.cos(a) * d, gy + 6 + Math.sin(a) * 22, 10 + rnd(i, 6) * 14, 5, 0, 12), { v: .07, line: 1, seed: 50 + i }); }
  const down = pose('down'), stand = P0(), lapel = pose('lapel'), alarm = pose('alarm');
  const breathe = bb => { const p = clonePose(down); p.lean = .45 + Math.sin(bb * Math.PI) * .04; return p; };
  const halfUp = clonePose(down); Object.assign(halfUp, { lean: .25, nod: .2 }); halfUp.L = { hip: .7, abd: .1, knee: .9, ankle: .2 }; halfUp.R = { hip: .3, abd: .06, knee: .7, ankle: .1 };
  const dust = bb => { const p = clonePose(stand); const k = Math.sin((bb - 3.6) * Math.PI * 4); p.aR = { fl: .55 + .15 * k, abd: .2, el: .9, wr: .3, hand: 'open' }; p.nod = .25; return p; };
  const read = bb => { const p = clonePose(lapel); p.nod = .4 + Math.sin((bb - 6) * Math.PI * 1.5) * .03; return p; };
  const frozen = clonePose(alarm);
  const P = poseAt(b, [[0, breathe], [1, breathe], [1.8, halfUp], [2.8, stand], [3.4, dust], [4.6, dust], [5.2, stand], [6, read], [8.75, read], [8.85, stand], [8.95, alarm], [11, frozen], [12.5, frozen]]);
  // the double take: a two-frame snap of the head, then the startle
  if (b >= 8.75 && b < 8.95) { P.headTurn = -.5; P.nod = -.1; }
  P.expr = b < 2.8 ? EXPR.down : b < 8.85 ? (b < 5.6 ? EXPR.deadpan : EXPR.down) : EXPR.alarm;
  const hop = b >= 8.95 && b < 9.6 ? Math.sin(seg(b, 8.95, 9.6) * Math.PI) * 30 : 0;
  const fig = { x: 700, ground: gy - hop, scale: s, yaw: numAt(b, [[0, 25], [5.5, 25], [6, 10], [8.9, 10], [9, 0]]), pose: P, t: lt };
  contactShadow(g, 700, gy, 95, 12, .32);
  // the tag: a white label in the turned-back lapel, its name line empty
  const props = b >= 5.6 && b < 8.95 ? { holdL: (gg, wr, hd, sc) => {
    const x = hd[0] + sc * .08, y = hd[1] - sc * .02;
    form(gg, rectPts(x, y - sc * .18, sc * .42, sc * .3), { v: .96, line: 2, seed: 61 });
    stroke(gg, [[x + sc * .06, y + sc * .02], [x + sc * .36, y + sc * .02]], 1.4, { seed: 62, alpha: .7 });
    gg.font = `italic ${Math.round(sc * .09)}px "Old Standard TT"`; gg.fillStyle = grey(.25); gg.fillText('Name:', x + sc * .05, y - sc * .06);
  } } : null;
  drawFigure(g, INSPECTOR, { ...fig, props });
}
const seg = (x, a, b) => clamp((x - a) / (b - a));

// ============ LINEUP · locked extreme wide: five suspects against the height chart; an iris searches them ============
export const SUSPECT_X = [200, 460, 720, 980, 1240];
export function lineup(g, lt) {
  const gy = 900;
  // police line-up wall: pale with height rules
  form(g, rectPts(-20, -20, W + 40, gy + 20), { v: .86, line: 0, grad: .1, seed: 71 });
  mottle(g, 0, 0, W, gy, .08, 72);
  g.font = 'italic 30px "Old Standard TT"'; g.fillStyle = grey(.35);
  for (let k = 0; k < 8; k++) {
    const y = gy - 60 - k * 70; stroke(g, [[0, y], [W, y]], k % 2 ? 1.2 : 2.6, { color: grey(.4), seed: 73 + k, alpha: .8 });
    if (k % 2 === 0) { g.fillText(`${4 + k / 2} ft`, 14, y - 8); g.fillText(`${4 + k / 2} ft`, W - 80, y - 8); }
  }
  form(g, [[0, gy], [W, gy], [W, H], [0, H]], { v: .42, line: 2.4, grad: .18, seed: 79 });
  const B = SEC.LINEUP.beat, b = lt / B;
  SUSPECT_X.forEach((x, i) => {
    const sway = Math.sin(b * Math.PI * .5 + i * 1.7) * 3;
    contactShadow(g, x, gy, 90, 12, .35);
    g.save(); g.translate(x + sway * .3, 0); SUSPECTS[i](g, gy, b); g.restore();
    // placard
    const py = 600;
    form(g, rectPts(x - 62, py, 124, 76), { v: .95, line: 2.6, seed: 90 + i });
    g.font = '900 58px "Playfair Display SC"'; g.fillStyle = grey(.08); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), x, py + 40); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  });
}
const robe = (g, gy, top, wTop, wBot, v, seed) => form(g, [[-wTop / 2, top], [wTop / 2, top], [wBot / 2, gy], [-wBot / 2, gy]], { v, line: 2.6, grad: .22, hatch: .3, seed });
const headO = (g, y, r, v, seed) => form(g, ellipsePts(0, y, r, r * 1.15, 0, 28), { v, line: 2.4, grad: .2, seed });
const SUSPECTS = [
  // 1 · The Archivist of Ash: hooded, a stack of files under the arm
  (g, gy) => {
    robe(g, gy, 430, 120, 230, .2, 101);
    form(g, catmull([[-70, 470], [-74, 380], [-40, 330], [0, 318], [40, 330], [74, 380], [70, 470], [0, 440]], true, 5), { v: .16, line: 2.6, hatch: .4, seed: 102 });
    form(g, ellipsePts(0, 400, 34, 42, 0, 24), { v: .06, line: 1.6, seed: 103 });
    for (let k = 0; k < 6; k++) form(g, rectPts(46 + (k % 2) * 4, 520 + k * 12, 84, 12), { v: .9, line: 1.6, seed: 104 + k });
  },
  // 2 · The Hollow Seraph: wings of quills
  (g, gy, b) => {
    const fl = Math.sin(b * Math.PI * .7) * .06;
    for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) {
      const a = -1.15 + k * .25 + fl * sd, L = 260 - k * 22;
      const bx = sd * 40, by = 470, tx = bx + sd * Math.cos(a) * L, ty = by + Math.sin(a) * L;
      form(g, [[bx, by], [lerp(bx, tx, .5) + sd * 6, lerp(by, ty, .5) - 16], [tx, ty], [lerp(bx, tx, .55) - sd * 4, lerp(by, ty, .55) + 14]], { v: .3 + k * .04, line: 2, seed: 120 + k + (sd > 0 ? 10 : 0) });
    }
    robe(g, gy, 450, 100, 190, .82, 111);
    headO(g, 410, 38, .8, 112);
    form(g, ellipsePts(0, 356, 52, 12, 0, 24), { v: .95, line: 2, seed: 113 });   // a halo, bent
  },
  // 3 · The Pale Sovereign: a crown, a ribcage on the robe
  (g, gy) => {
    robe(g, gy, 440, 140, 250, .12, 131);
    for (let k = 0; k < 5; k++) { stroke(g, catmull([[-6, 490 + k * 30], [-50, 500 + k * 30], [-56, 520 + k * 30]], false, 5), 5, { color: grey(.88), seed: 132 + k }); stroke(g, catmull([[6, 490 + k * 30], [50, 500 + k * 30], [56, 520 + k * 30]], false, 5), 5, { color: grey(.88), seed: 140 + k }); }
    stroke(g, [[0, 470], [0, 640]], 7, { color: grey(.88), seed: 148 });
    headO(g, 400, 40, .86, 133);
    form(g, ellipsePts(-14, 396, 9, 11, 0, 14), { v: .06, line: 1, seed: 134 }); form(g, ellipsePts(14, 396, 9, 11, 0, 14), { v: .06, line: 1, seed: 135 });
    form(g, [[-44, 365], [-44, 320], [-24, 345], [-8, 312], [8, 345], [24, 312], [44, 345], [44, 365]], { v: .9, line: 2.2, seed: 136 });
  },
  // 4 · Warden of the Black Bell: a bell for a body, a rope from the flies
  (g, gy, b) => {
    const sw = Math.sin(b * Math.PI * .9) * 4;
    stroke(g, [[30 + sw, -10], [30 + sw * .6, 360]], 7, { color: grey(.55), seed: 151 });
    const bell = catmull([[-40, 380], [-48, 450], [-62, 560], [-110, 700], [-130, 760], [130, 760], [110, 700], [62, 560], [48, 450], [40, 380]], false, 6);
    form(g, [...bell, [0, 372]], { v: .1, line: 2.8, grad: .3, hatch: .35, seed: 152 });
    form(g, rectPts(-138, 756, 276, 24), { v: .18, line: 2.4, seed: 153 });
    form(g, ellipsePts(0, 790, 18, 18, 0, 16), { v: .2, line: 2, seed: 154 });                                  // the clapper
    stroke(g, [[0, 760], [0, 776]], 4, { seed: 155 });
    headO(g, 345, 30, .8, 156);
    robe(g, gy, 790, 60, 70, .1, 157);
  },
  // 5 · The Eternal Scribe: robed, a great quill raised like a sceptre
  (g, gy) => {
    robe(g, gy, 430, 130, 260, .34, 161);
    headO(g, 390, 36, .8, 162);
    form(g, catmull([[-50, 360], [-46, 330], [0, 318], [46, 330], [50, 360], [0, 352]], true, 4), { v: .3, line: 2.2, seed: 163 });     // skullcap
    stroke(g, [[70, 640], [130, 170]], 6, { seed: 164 });
    form(g, catmull([[130, 170], [190, 230], [210, 330], [176, 420], [120, 470], [120, 330]], true, 6), { v: .93, line: 2.4, hatch: 0, seed: 165 });
    for (let k = 0; k < 7; k++) stroke(g, [[124, 200 + k * 36], [176 + Math.sin(k) * 10, 220 + k * 34]], 1.4, { seed: 166 + k, alpha: .6 });
    form(g, ellipsePts(66, 640, 16, 14, 0, 14), { v: .8, line: 2, seed: 175 });
  },
];

// ============ REDACT · locked full shot: the law on a board; he inks out the words and walks the grates ============
export const BOARD = { x: 400, y: 200, w: 760, h: 400 };
export const GRATES = [920, 1060, 1200];
export function redact(g, lt) {
  const B = SEC.REDACT.beat, b = lt / B, s = 104, gy = 958;
  nave(g, { arches: [[160, 200, 240], [1300, 200, 240]], shaft: true });
  // floor grates: iron bars over a dark pit; the spike tips wait just below
  const rise = 0;     // they never rise: the law has been struck
  for (const gx of GRATES) {
    form(g, ellipsePts(gx, gy + 6, 62, 18, 0, 24), { v: .06, line: 2.2, seed: gx });
    for (let k = -2; k <= 2; k++) stroke(g, [[gx + k * 22 - 6, gy - 8], [gx + k * 22 + 6, gy + 20]], 3.2, { color: grey(.55), seed: gx + k + 3 });
    for (let k = -2; k <= 2; k++) { const tx = gx + k * 22 + 11; form(g, [[tx - 6, gy + 14 - rise], [tx, gy + 2 - rise], [tx + 6, gy + 14 - rise]], { v: .8, line: 1, seed: gx + 20 + k }); }
  }
  // the board on its easel: the law, painted
  const bd = BOARD;
  stroke(g, [[bd.x + 120, bd.y + bd.h], [bd.x + 60, gy]], 10, { seed: 181 }); stroke(g, [[bd.x + bd.w - 120, bd.y + bd.h], [bd.x + bd.w - 60, gy]], 10, { seed: 182 });
  contactShadow(g, bd.x + bd.w / 2, gy, 330, 12, .25);
  form(g, rectPts(bd.x - 16, bd.y - 16, bd.w + 32, bd.h + 32), { v: .3, line: 2.6, seed: 183, shade: 8 });
  form(g, rectPts(bd.x, bd.y, bd.w, bd.h), { v: .94, line: 2, grad: .08, seed: 184 });
  g.save(); g.fillStyle = grey(.1); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'italic 40px "Old Standard TT"'; g.fillText('The Law of the Sanctum', bd.x + bd.w / 2, bd.y + 56);
  g.font = '900 64px "Playfair Display SC"'; g.fillText('IRON GRATES IMPALE', bd.x + bd.w / 2, bd.y + 150);
  const l2 = 'ALL WHO TREAD.', ly = bd.y + 268; g.fillText(l2, bd.x + bd.w / 2, ly);
  const tw = g.measureText('ALL WHO TREAD').width, tx0 = bd.x + bd.w / 2 - g.measureText(l2).width / 2, tx1 = tx0 + tw;
  g.restore();
  // ---- the inspector ----
  const walkIn = bb => { const p = walkPose(bb * .9, .9); p.nod = .02; return p; };
  const stand = P0(), paint = pose('paint'), hands = pose('hands');
  const paintWalk = bb => { const w = walkPose((bb - 7) * .6, .35), p = clonePose(paint); p.L = w.L; p.R = w.R; return p; };
  const walkOn = bb => { const p = walkPose((bb - 10.5) * .9, .9); p.nod = .12; return p; };
  const lookDown = clonePose(stand); lookDown.nod = .45;
  const P = poseAt(b, [[0, walkIn], [4.6, walkIn], [5.2, stand], [6, paint], [7, paint], [7.05, paintWalk], [8.95, paintWalk], [9.1, paint], [9.8, paint], [10.4, stand], [10.6, walkOn], [14.6, walkOn], [15, stand], [15.4, lookDown], [16.6, lookDown], [17.4, hands]]);
  P.expr = b < 15 ? EXPR.deadpan : b < 17 ? EXPR.down : EXPR.sly;
  const px0 = tx0 - 390, px1 = tx1 - 390;
  const x = numAt(b, [[0, -60], [4.7, px0], [7, px0], [9, px1], [10.5, px1], [14.7, 1100]], lin);
  const yaw = numAt(b, [[0, 80], [17.2 > b ? 15 : 15, 80], [17.2, 0]]);
  const fig = { x, ground: gy, scale: s, yaw, pose: P, t: lt };
  // the bar follows the brush: from the first letter to wherever his hand is
  const J = jointsOf(INSPECTOR, fig);
  const hand = J.R;
  let barX = tx0 - 8;
  if (b >= 7) barX = Math.min(tx1 + 10, Math.max(tx0, hand[0] + 85));
  if (b >= 9) barX = tx1 + 10;
  if (barX > tx0) {
    const pts = [[tx0 - 10, ly - 36]]; for (let xx = tx0; xx < barX; xx += 24) pts.push([xx, ly - 38 + Math.sin(xx * .7) * 3]);
    pts.push([barX, ly - 32], [barX + 6, ly], [barX, ly + 34]); for (let xx = barX; xx > tx0; xx -= 24) pts.push([xx, ly + 36 + Math.sin(xx * .9) * 3]);
    pts.push([tx0 - 10, ly + 34]);
    form(g, pts, { v: .04, line: 1.6, seed: 191 });
  }
  if (b >= 9.4) {           // the new words, hand-lettered above the bar
    g.save(); g.globalAlpha = clamp((b - 9.4) / .8); g.font = 'italic 46px "Old Standard TT"'; g.fillStyle = grey(.08); g.textAlign = 'center';
    g.fillText('only the guilty', (tx0 + tx1) / 2, ly - 52); g.restore();
  }
  contactShadow(g, x, gy, 92, 12, .32);
  const brushOn = b >= 5.6 && b < 10.2;
  drawFigure(g, INSPECTOR, { ...fig, props: brushOn ? { holdR: (gg, wr, hd, sc) => {
    const a = Math.atan2(hd[1] - wr[1], hd[0] - wr[0]), L = sc * .9;
    const tip = [hd[0] + Math.cos(a) * L, hd[1] + Math.sin(a) * L];
    stroke(gg, [[hd[0] - Math.cos(a) * sc * .15, hd[1] - Math.sin(a) * sc * .15], tip], sc * .06, { color: grey(.55), seed: 195 });
    form(gg, [[tip[0] - Math.sin(a) * 7, tip[1] + Math.cos(a) * 7], [tip[0] + Math.cos(a) * 30, tip[1] + Math.sin(a) * 30], [tip[0] + Math.sin(a) * 7, tip[1] - Math.cos(a) * 7]], { v: .05, line: 1.4, seed: 196 });
  } } : null });
}
// where the inspector's head is at the end of REDACT (LOOK holds that frame and irises on it)
export function inspectorHeadAtEnd() {
  const b = SEC.REDACT.beats, P = pose('hands');
  return jointsOf(INSPECTOR, { x: 1100, ground: 958, scale: 104, yaw: 0, pose: P }).head;
}
