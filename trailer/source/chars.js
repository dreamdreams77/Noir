// Cast of "The Unwritten Name". Values are print densities (0 = black, 1 = white).
import { form, stroke, catmull, grey, pathOf } from './engine/ink.js';
import { torsoPoint, P0, mixPose } from './engine/figure.js';
import { PROFILE_ADULT } from './engine/heads.js';

const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function headShape(H, frontPts, profPts, backPts) {
  const w = ss(.35, .95, H.p);
  const base = H.front >= 0 ? frontPts : (backPts || frontPts);
  const fm = H.front >= 0 ? H.f : -H.f;
  return base.map((q, i) => { const r = profPts[i]; return [lerp(q[0] * fm, r[0] * H.f, w) * H.sc, lerp(q[1], r[1], w) * H.sc]; });
}
const loop = (pts, n = 5) => catmull(pts, true, n);

// ---------------- THE INSPECTOR: fedora, belted trench coat, a blank tag inside the lapel ----------------
const crownF = [[-.36, -.3], [-.39, -.52], [-.3, -.7], [-.12, -.76], [0, -.7], [.12, -.76], [.3, -.7], [.39, -.52], [.36, -.3], [0, -.33]];
const crownP = [[-.4, -.24], [-.43, -.5], [-.34, -.68], [-.1, -.76], [.04, -.71], [.2, -.75], [.36, -.64], [.42, -.46], [.4, -.27], [0, -.31]];
const brimF = [[-.68, -.27], [-.3, -.33], [0, -.34], [.3, -.33], [.68, -.27], [.62, -.21], [.3, -.26], [0, -.27], [-.3, -.26], [-.62, -.21]];
const brimP = [[-.62, -.14], [-.3, -.26], [0, -.31], [.4, -.31], [.84, -.24], [.8, -.18], [.4, -.24], [0, -.24], [-.3, -.2], [-.6, -.08]];
const bandF = [[-.37, -.32], [0, -.35], [.37, -.32], [.38, -.4], [0, -.43], [-.38, -.4]];
const bandP = [[-.41, -.26], [0, -.33], [.41, -.29], [.42, -.37], [0, -.41], [-.42, -.34]];
export const INSPECTOR = {
  name: 'Inspector', body: 'adult', line: .03,
  skin: { v: .82 }, handW: .34, neckW: .4,
  leg: { v: .2, w: [.58, .46, .4], folds: true, gap: 5 },
  shoe: { v: .08 },
  arm: { v: .55, w: [.5, .44, .38], sleeve: 1 },
  torso: { v: .55, grad: .22 },
  torsoW: 1.12, torsoD: 1.2,
  skirt: { front: false, v: .52, top: 1.25, len: 3.5, wz: .82, fx: -.25, hemW: 1.32 },
  torsoDetail(g, J, pr, s, lw) {
    if (s < 16) return;
    const T = (xf, y, xs) => torsoPoint(J, pr, xf, y, xs);
    if (pr.cy > -.3) {
      // the coat's lapels and double row of buttons, a belt with a buckle
      stroke(g, [T(-.32, 2.3, .2), T(-.06, 1.5, .4), T(.02, .55, .42)], lw * .9, { seed: 801 });
      stroke(g, [T(.32, 2.3, .3), T(.1, 1.55, .42)], lw * .9, { seed: 802 });
      for (let i = 0; i < 3; i++) for (const xf of [-.16, .2]) { const q = T(xf, 1.4 - i * .32, .43); g.fillStyle = grey(.15); g.beginPath(); g.arc(q[0], q[1], s * .028, 0, 7); g.fill(); }
      stroke(g, [T(-.56, .55, -.2), T(.56, .55, .5)], s * .09, { color: grey(.3), seed: 803 });
      const bk = T(0, .55, .44); form(g, [[bk[0] - s * .07, bk[1] - s * .06], [bk[0] + s * .07, bk[1] - s * .06], [bk[0] + s * .07, bk[1] + s * .06], [bk[0] - s * .07, bk[1] + s * .06]], { v: .82, line: lw * .7, seed: 804 });
    } else {
      stroke(g, [T(-.5, .55, 0), T(.5, .55, 0)], s * .08, { color: grey(.3), seed: 805 });
      stroke(g, [T(0, 2.2, 0), T(0, .7, 0)], lw * .6, { seed: 806, alpha: .6 });
    }
  },
  collar(g, J, pr, s, lw) {
    const T = (xf, y, xs) => torsoPoint(J, pr, xf, y, xs);
    // turned-up trench collar with a white shirt and dark tie in the V
    if (pr.cy > -.3) {
      form(g, loop([T(-.14, 2.4, .3), T(.14, 2.4, .36), T(.05, 1.75, .42), T(-.05, 1.75, .4)], 3), { v: .92, line: lw * .7, seed: 811 });
      form(g, loop([T(-.04, 2.32, .38), T(.04, 2.32, .4), T(.03, 1.8, .43), T(0, 1.7, .43), T(-.03, 1.8, .42)], 3), { v: .1, line: lw * .6, seed: 812 });
    }
    const c = loop([T(-.4, 2.25, -.3), T(-.2, 2.6, .1), T(.2, 2.6, .3), T(.4, 2.25, .35), T(.3, 2.45, .2), T(-.3, 2.45, -.2)], 4);
    form(g, c, { v: .5, line: lw * .85, grad: .2, hatch: .2, seed: 813 });
  },
  head: {
    skin: .82, jaw: 1.08, chinW: .5, brow: 2.1, lip: .38, profile: PROFILE_ADULT, makeup: .8,
    hat(g, H) {
      const crown = loop(headShape(H, crownF, crownP), 5), brim = loop(headShape(H, brimF, brimP), 4), band = loop(headShape(H, bandF, bandP), 3);
      form(g, crown, { v: .18, line: H.lw, grad: .25, hatch: .35, seed: 821 });
      form(g, band, { v: .06, line: H.lw * .8, seed: 822 });
      form(g, brim, { v: .14, line: H.lw, grad: .2, hatch: .3, seed: 823 });
      // the brim's shadow over the eyes
      const sh = headShape(H, [[-.38, -.22], [0, -.25], [.38, -.22], [.36, -.12], [0, -.15], [-.36, -.12]], [[-.3, -.14], [0, -.24], [.5, -.2], [.48, -.1], [0, -.14], [-.3, -.04]]);
      g.fillStyle = 'rgba(20,16,12,.3)'; pathOf(g, loop(sh, 3)); g.fill();
    },
  },
};

// ---------------- poses & expressions ----------------
export const EXPR = {
  deadpan: { open: .78, brow: 0, look: [0, 0] },
  down: { open: .6, brow: .2, look: [0, .7] },
  alarm: { open: 1.35, brow: 1.3, browA: .5, mouthOpen: .5, mouthW: .7 },
  sly: { open: .7, brow: .35, browA: -.5, smile: .45, look: [.3, 0] },
  wink: { open: .9, brow: .3, smile: .55, wink: 1, winkAmt: 1 },
};
export function pose(name) {
  const p = P0();
  switch (name) {
    case 'down': {     // on one knee, hand on the floor, head hanging: he has just come to
      Object.assign(p, { lean: .45, nod: .45 });
      p.L = { hip: 1.45, abd: .1, knee: 1.55, ankle: .15 }; p.R = { hip: -.1, abd: .06, knee: 1.95, ankle: -.9 };
      p.aL = { fl: .9, abd: .2, el: .2, wr: .4, hand: 'open' }; p.aR = { fl: .35, abd: .15, el: .9, wr: 0, hand: 'relax' };
      p.expr = EXPR.down; break;
    }
    case 'lapel': {    // turning back his lapel to read the tag inside
      Object.assign(p, { lean: .04, nod: .4, headTurn: .25 });
      p.aL = { fl: 1.05, abd: .25, el: 1.75, wr: .2, hand: 'grip' }; p.aR = { fl: .25, abd: .1, el: .5, wr: 0, hand: 'relax' };
      p.expr = EXPR.down; break;
    }
    case 'alarm': {
      Object.assign(p, { lean: -.12, nod: -.15 });
      p.aL = { fl: 1.25, abd: .5, el: 1.35, wr: -.3, hand: 'open' }; p.aR = { fl: 1.15, abd: .5, el: 1.45, wr: -.3, hand: 'open' };
      p.L = { hip: .15, abd: .1, knee: .15, ankle: 0 }; p.R = { hip: -.1, abd: .08, knee: .05, ankle: 0 };
      p.expr = EXPR.alarm; break;
    }
    case 'paint': {    // brush raised to the board, reaching
      Object.assign(p, { lean: .02, nod: .05, headTurn: 0 });
      p.aR = { fl: 1.2, abd: .05, el: .15, wr: .1, hand: 'grip' }; p.aL = { fl: .2, abd: .2, el: .6, wr: 0, hand: 'relax' };
      p.expr = EXPR.deadpan; break;
    }
    case 'hands': {    // hands in coat pockets, satisfied
      Object.assign(p, { lean: -.03, nod: -.04 });
      p.aL = { fl: .15, abd: .18, el: .9, wr: 0, hand: 'grip' }; p.aR = { fl: .15, abd: .18, el: .9, wr: 0, hand: 'grip' };
      p.expr = EXPR.sly; break;
    }
    default: break;
  }
  return p;
}
export { mixPose };
