// ヒーローの骨組み。ポーズの数字(関節の角度と位置)から1コマを描く。
// 角度は度。0 = 真下、90 = 前(右)、180 = 真上、-90 = 後ろ(左)。
// 腕と脚は、骨に沿って前と後ろの太さを別々に決めた形(肩、ひじ、もも、ふくらはぎ、足首)で描く。
// マントとポニーテールは、しなる中心線に沿って布や髪の束を並べて描く。
// 体の外側のふちは1ドットの黒っぽい色、体の中の線(部品の重なり)はその部品のいちばん暗い色。
// 光は左上から、色は3段(髪は4段)、はぐれた1ドットを残さない。頭は手で打った絵(heads.ts)を首の点に合わせて置く。
import { PixelGrid } from '../lib';
import { BLUE, HAIR4, HERO_KEYS, OUT, RED, SKIN, WHITE } from './palette';
import { HEADS, HEAD_NECK, HEAD_TAIL, tiltShift, type FaceId } from './heads';
import { stamp } from './sprite';

type Hand = 'fist' | 'open' | 'flat' | 'point' | 'thumb';

/** 腕: a = 肩の角度、e = ひじの曲げ(前腕の角度 = a + e)、hand = 手の形、ha = 手の向き(省略時は前腕の向き)、fs = こぶしの大きさ(1が基本) */
export interface Arm { a: number; e: number; hand?: Hand; ha?: number; fs?: number }
/** 脚: a = 股の角度(前に上げると+)、k = ひざの曲げ(すねの角度 = a - k)、f = 足先の向き(省略時はすねに直角。地面に立つ足は前向き) */
export interface Leg { a: number; k: number; f?: number }
/** マント: a = なびく向き、len = 長さ、ph = 揺れの位相、w = すその幅の半分、bend = しなり(すその向きを何度変えるか)、amp = すその波の大きさ */
export interface Cape { a: number; len: number; ph: number; w?: number; bend?: number; amp?: number }
/** ポニーテール: a = 向き、ph = 揺れ、len = 長さ(1.5ドット単位) */
interface Tail { a: number; ph?: number; len?: number }

export interface Pose {
  /** 腰の位置。ground のときは y を足から自動で決める */
  x?: number;
  y?: number;
  /** 地面に立っているか(既定 true)。false のときは y をそのまま使う(空中) */
  ground?: boolean;
  /** 胴の傾き(+で前のめり) */
  lean: number;
  face: FaceId;
  /** 頭のずらし */
  hx?: number;
  hy?: number;
  /** 頭のかしげ(+でうつむく、-で上を向く。省略時は胴の傾きから決める) */
  tilt?: number;
  af: Arm;
  ab: Arm;
  lf: Leg;
  lb: Leg;
  cape: Cape;
  tail?: Tail;
  /** 手前の腕を頭より奥に描く */
  afBehindHead?: boolean;
  /** 奥の腕を頭より手前に描く */
  abFront?: boolean;
  /** 腕組み(af と ab は使わない) */
  folded?: boolean;
  /** 胴の高さを縮める(しゃがみのつぶれ。マイナスで伸び) */
  squash?: number;
}

export type V = { x: number; y: number };
const rad = (d: number): number => (d * Math.PI) / 180;
const dir = (a: number): V => ({ x: Math.sin(rad(a)), y: Math.cos(rad(a)) });
const add = (p: V, q: V, s = 1): V => ({ x: p.x + q.x * s, y: p.y + q.y * s });
const sub = (p: V, q: V): V => ({ x: p.x - q.x, y: p.y - q.y });
const dot = (p: V, q: V): number => p.x * q.x + p.y * q.y;
const clamp = (t: number, lo: number, hi: number): number => (t < lo ? lo : t > hi ? hi : t);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const smooth = (t: number): number => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };

/** 光の来る方(左上) */
const LIGHT: V = { x: -0.6, y: -0.8 };

/** 明るさの段。0 = 明るい、1 = ふつう、2 = 影 */
type Tone = 0 | 1 | 2;
const down = (t: Tone, by = 1): Tone => Math.min(2, t + by) as Tone;

const BODY = {
  upper: 7.8,
  fore: 6.4,
  thigh: 13,
  shin: 12,
  ground: 59 // 足の裏の一番下のすぐ下の行(ここがふち)
};

// ---------- 形を塗る道具 ----------

/** 骨に沿った太さの表。[骨の上の位置 0〜1、後ろ側の太さ、前側の太さ] */
export type Prof = readonly (readonly [number, number, number])[];

function profAt(prof: Prof, t: number): [number, number] | null {
  if (t < prof[0][0] || t > prof[prof.length - 1][0]) return null;
  for (let i = 0; i < prof.length - 1; i++) {
    const [t0, b0, f0] = prof[i], [t1, b1, f1] = prof[i + 1];
    if (t <= t1) {
      const k = (t - t0) / (t1 - t0 || 1);
      return [mix(b0, b1, k), mix(f0, f1, k)];
    }
  }
  return null;
}

/** t = 骨の上の位置、v = 横の位置(-1 = 後ろのふち、1 = 前のふち)、s = 光の当たり方(-1〜1) */
type LimbPaint = (t: number, v: number, s: number, x: number, y: number) => string | null;

/** 骨 a→b のまわりに、太さの表 prof の形を塗る。下向きの骨では右が「前」、前に上げた骨では上が「前」 */
export function limb(g: PixelGrid, a: V, b: V, prof: Prof, paint: LimbPaint): void {
  const d = sub(b, a);
  const len2 = dot(d, d) || 1e-6, l = Math.sqrt(len2);
  const n: V = { x: d.y / l, y: -d.x / l };
  // 骨が光と平行なときも、上か左になる側を明るくする
  const nl = dot(n, LIGHT);
  const side = Math.abs(nl) > 0.12 ? Math.sign(nl) : n.y < 0 ? 1 : -1;
  const k = side * Math.max(0.75, Math.abs(nl));
  const R = Math.max(...prof.map((p) => Math.max(p[1], p[2]))) + 2 + l * 0.3;
  for (let y = Math.floor(Math.min(a.y, b.y) - R); y <= Math.max(a.y, b.y) + R; y++) for (let x = Math.floor(Math.min(a.x, b.x) - R); x <= Math.max(a.x, b.x) + R; x++) {
    const p = { x: x + 0.5 - a.x, y: y + 0.5 - a.y };
    const t = dot(p, d) / len2;
    const ext = profAt(prof, t);
    if (!ext) continue;
    const o = dot(p, n);
    if (o < -ext[0] || o > ext[1]) continue;
    const v = o < 0 ? o / ext[0] : o / ext[1];
    const c = paint(t, v, v * k, x, y);
    if (c) g.px(x, y, c);
  }
}

/** 丸い棒(指などの小さい部品) */
function rod(g: PixelGrid, a: V, b: V, r: number, color: (s: number) => string): void {
  const d = sub(b, a), len2 = dot(d, d) || 1e-6;
  for (let y = Math.floor(Math.min(a.y, b.y) - r - 1); y <= Math.max(a.y, b.y) + r + 1; y++) for (let x = Math.floor(Math.min(a.x, b.x) - r - 1); x <= Math.max(a.x, b.x) + r + 1; x++) {
    const p = { x: x + 0.5, y: y + 0.5 };
    const o = sub(p, add(a, d, clamp(dot(sub(p, a), d) / len2, 0, 1)));
    if (Math.hypot(o.x, o.y) <= r) g.px(x, y, color(dot(o, LIGHT) / r));
  }
}

/** 向き d の、角の丸い四角(こぶし)。u = 向きの位置、v = 横の位置(前が+)、どちらも -1〜1 */
function knob(g: PixelGrid, c: V, d: V, hu: number, hv: number, paint: (u: number, v: number, s: number) => string): void {
  const n: V = { x: d.y, y: -d.x };
  const R = Math.max(hu, hv) + 1;
  for (let y = Math.floor(c.y - R); y <= c.y + R; y++) for (let x = Math.floor(c.x - R); x <= c.x + R; x++) {
    const p = { x: x + 0.5 - c.x, y: y + 0.5 - c.y };
    const u = dot(p, d) / hu, v = dot(p, n) / hv;
    if (Math.abs(u) ** 3 + Math.abs(v) ** 3 > 1) continue;
    g.px(x, y, paint(u, v, dot(p, LIGHT) / Math.max(hu, hv)));
  }
}

/**
 * 中心線に沿って帯(マント、髪の束)を描く。at(t) が中心の位置、half(t) が幅の半分。
 * 細かく点を打ち、ドットの真ん中にいちばん近い点の色を使う(paint が null の所は塗らない)
 */
export function ribbon(
  g: PixelGrid, n: number, center: (i: number) => { p: V; a: number }, half: (t: number) => number,
  paint: (t: number, u: number) => string | null
): void {
  const near = new Map<number, number>();
  for (let i = 0; i <= n; i++) {
    const t = i / n, h = half(t);
    const { p, a } = center(i);
    const s = dir(a + 90);
    const m = Math.max(2, Math.ceil(h * 8));
    for (let j = -m; j <= m; j++) {
      const u = j / m;
      const q = add(p, s, u * h);
      const x = Math.floor(q.x), y = Math.floor(q.y);
      if (x < 0 || y < 0 || x >= g.w || y >= g.h) continue;
      const dist = Math.hypot(q.x - x - 0.5, q.y - y - 0.5);
      const key = y * g.w + x;
      if (dist > 0.6 || (near.get(key) ?? 9) <= dist) continue;
      const c = paint(t, u);
      if (!c) continue;
      near.set(key, dist);
      g.cells[y][x] = c;
    }
  }
}

/** 向き a から始めて、進むごとに turn(t) の向きへ曲がる中心線。1点の間は step ドット */
export function path(from: V, n: number, step: number, angle: (t: number) => number): (i: number) => { p: V; a: number } {
  const pts: { p: V; a: number }[] = [];
  let p = from;
  for (let i = 0; i <= n; i++) {
    const a = angle(i / n);
    pts.push({ p, a });
    p = add(p, dir(a), step);
  }
  return (i) => pts[i];
}

// ---------- 仕上げ(はぐれたドットとトゲを消して、ふちを付ける) ----------

const N4: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const N8: [number, number][] = [...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** まわり8ドットに同じ色がない1ドットを、まわりでいちばん多い色にする(白は残す) */
function despeckle(g: PixelGrid): void {
  const next = g.cells.map((r) => r.slice());
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const c = g.cells[y][x];
    if (!c || c === WHITE) continue;
    if (N8.some(([dx, dy]) => g.get(x + dx, y + dy) === c)) continue;
    const count = new Map<string, number>();
    for (const [dx, dy] of N4) {
      const n = g.get(x + dx, y + dy);
      if (n && n !== WHITE) count.set(n, (count.get(n) ?? 0) + 1);
    }
    let best: string | null = null, bn = 1;
    for (const [k, v] of count) if (v > bn) { best = k; bn = v; }
    if (best) next[y][x] = best;
  }
  for (let y = 0; y < g.h; y++) g.cells[y] = next[y];
}

/** 上下左右に1つしか仲間がいないドット(ふちにトゲができる)を消す */
function despike(g: PixelGrid): void {
  const del: [number, number][] = [];
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    if (!g.cells[y][x]) continue;
    let n = 0;
    for (const [dx, dy] of N4) if (g.get(x + dx, y + dy)) n++;
    if (n <= 1) del.push([x, y]);
  }
  for (const [x, y] of del) g.cells[y][x] = null;
}

export function clean(g: PixelGrid): void {
  despike(g);
  despeckle(g);
}

/** ふちを付けたときにコマの端にかかるか(ふちも端から1ドット離す) */
function touchesEdge(g: PixelGrid): boolean {
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    if (g.cells[y][x] && (x < 2 || y < 2 || x > g.w - 3 || y > g.h - 3)) return true;
  }
  return false;
}

/** 体の中の線に使う色:その部品の色のいちばん暗い色(白は濃いふちのまま) */
const LINE_OF = new Map<string, string>([
  ...SKIN.map((c) => [c, SKIN[2]] as const),
  ...HAIR4.map((c) => [c, HAIR4[3]] as const),
  ...BLUE.map((c) => [c, BLUE[2]] as const),
  ...RED.map((c) => [c, RED[2]] as const)
]);

/**
 * 部品を重ねる。部品のまわりのふちは、下に何もない所(体の外側)は濃いふち、
 * 下に先に描いた部品がある所(体の中の線)は、その部品のいちばん暗い色にする。
 * 下の色が線の色と同じで見えなくなるときは、濃いふちにする
 */
export function composite(dst: PixelGrid, layer: PixelGrid): void {
  const lines: [number, number, string][] = [];
  for (let y = 0; y < layer.h; y++) for (let x = 0; x < layer.w; x++) {
    if (layer.cells[y][x]) continue;
    let inner: string | null = null;
    for (const [dx, dy] of N4) {
      const n = layer.get(x + dx, y + dy);
      if (!n) continue;
      const l = LINE_OF.get(n) ?? OUT;
      // いちばん暗い線を選ぶ(濃いふちがいちばん強い)
      if (inner === null || l === OUT || (inner !== OUT && n === l)) inner = l;
    }
    if (inner === null) continue;
    const under = dst.cells[y][x];
    lines.push([x, y, !under || under === OUT || under === inner ? OUT : inner]);
  }
  for (let y = 0; y < dst.h; y++) for (let x = 0; x < dst.w; x++) {
    const c = layer.cells[y][x];
    if (c) dst.cells[y][x] = c;
  }
  for (const [x, y, c] of lines) dst.cells[y][x] = c;
}

/** 重ねた部品のすきまにのぞく1ドット(3方をふちに囲まれたもの)は、ふちにする。keep の範囲(顔)は除く */
export function seal(g: PixelGrid, keep: (x: number, y: number) => boolean): void {
  const hit: [number, number][] = [];
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const c = g.cells[y][x];
    if (!c || c === OUT || c === WHITE || keep(x, y)) continue;
    let n = 0;
    for (const [dx, dy] of N4) if (g.get(x + dx, y + dy) === OUT) n++;
    if (n >= 3) hit.push([x, y]);
  }
  for (const [x, y] of hit) g.cells[y][x] = OUT;
}

// ---------- 部品 ----------

/** 奥の手足は明るい段を使わず、影を広くする */
const tone = (s: number, back: boolean, hi = 0.3, lo = -0.4): Tone => (back ? (s > -0.05 ? 1 : 2) : s > hi ? 0 : s < lo ? 2 : 1);
const gold = (s: number, back: boolean): string => {
  const i = s > 0.5 ? 0 : s > -0.15 ? 1 : s > -0.65 ? 2 : 3;
  return HAIR4[back ? Math.min(3, i + 1) : i];
};

function drawHand(g: PixelGrid, wrist: V, arm: Arm, fa: number, back: boolean): void {
  const ha = arm.ha ?? fa;
  const hd = dir(ha);
  const fs = arm.fs ?? 1;
  const red = (s: number): string => RED[tone(s, back, 0.1, -0.5)];
  /** 握った手。指の列の先を影にして、親指を1本の線で分ける */
  const fist = (r: number): void => knob(g, add(wrist, hd, r - 0.3), hd, r * 1.05, r * 0.95, (u, v, s) => {
    if (!back && r > 2.6 && Math.abs(v + 0.12) < 0.2 && u > 0.05 && u < 0.8) return RED[2];
    return red(s);
  });
  switch (arm.hand ?? 'fist') {
    case 'fist':
      fist(3.1 * fs);
      break;
    case 'open': {
      // 指を開いた手。手のひらから指3本、親指は手首の近くから
      const palm = add(wrist, hd, 1.7);
      rod(g, wrist, palm, 2.0, red);
      for (const k of [-32, 0, 32]) rod(g, add(palm, dir(ha + k), 1.2), add(palm, dir(ha + k), k ? 3.6 : 4.2), 0.85, red);
      // 親指は上になる側。手を真上に上げたときは頭の側
      const side = Math.abs(Math.sin(rad(ha))) < 0.25 ? (back ? 1 : -1) : Math.sin(rad(ha)) > 0 ? 1 : -1;
      rod(g, add(wrist, hd, 0.8), add(add(wrist, hd, 1.4), dir(ha + side * 80), 3.0), 0.9, red);
      break;
    }
    case 'flat':
      rod(g, add(wrist, hd, 0.6), add(wrist, hd, 4.8), 1.6, red);
      break;
    case 'point':
      fist(2.7);
      rod(g, add(add(wrist, hd, 3.4), { x: hd.y, y: -hd.x }, 0.8), add(add(wrist, hd, 7.4), { x: hd.y, y: -hd.x }, 0.8), 1.05, red);
      break;
    case 'thumb':
      fist(2.7);
      rod(g, add(wrist, hd, 2.0), add(add(wrist, hd, 2.4), dir(ha + 90), 5.4), 1.1, red);
      break;
  }
}

// 肩が丸くふくらみ、ひじで細くなる
const UPPER: Prof = [[-0.33, 0.8, 0.8], [-0.24, 1.7, 1.7], [-0.1, 2.4, 2.4], [0.1, 2.6, 2.6], [0.35, 2.3, 2.5], [0.7, 1.8, 2.2], [1, 1.7, 1.7], [1.14, 1.3, 1.2]];
// ひじの先がふくらみ、手首で細くなる
const FORE: Prof = [[-0.12, 1.3, 1.2], [0, 1.7, 1.7], [0.3, 2.2, 2.0], [0.7, 1.8, 1.7], [1, 1.6, 1.6]];
// 手袋の口。手首に向かって細くなる
const CUFF: Prof = [[0.56, 2.6, 2.6], [0.95, 2.1, 2.1]];

const sleeve = (belly: number, back: boolean): LimbPaint => (t, _v, s) => BLUE[tone(s + 0.25 * (0.4 - Math.abs(t - belly)), back)];

function drawArm(g: PixelGrid, sh: V, arm: Arm, back: boolean): void {
  const el = add(sh, dir(arm.a), BODY.upper);
  const fa = arm.a + arm.e;
  const wrist = add(el, dir(fa), BODY.fore);
  limb(g, sh, el, UPPER, sleeve(0.15, back));
  limb(g, el, wrist, FORE, sleeve(0.3, back));
  drawHand(g, wrist, arm, fa, back);
  limb(g, el, wrist, CUFF, (_t, _v, s) => gold(s, back));
}

/** 腕組み。ひじを左右に張り、奥の前腕の上に手前の前腕を重ねる。手は反対の腕の上に出す。put は1部品ずつ重ねる関数 */
function drawFolded(put: (draw: (g: PixelGrid) => void) => void, shF: V, shB: V): void {
  const elF = add(shF, { x: -1.8, y: 6.6 }), elB = add(shB, { x: 1.8, y: 6.4 });
  const wF = add(shB, { x: 0.2, y: 4.4 }), wB = add(shF, { x: 1.4, y: 3.4 });
  put((g) => limb(g, shB, elB, UPPER, sleeve(0.15, true)));
  put((g) => limb(g, shF, elF, UPPER, sleeve(0.15, false)));
  put((g) => limb(g, elB, wB, FORE, sleeve(0.3, true)));
  put((g) => {
    limb(g, elF, wF, FORE, sleeve(0.3, false));
    drawHand(g, add(wF, { x: -0.6, y: 0 }), { a: 0, e: 0, fs: 0.75 }, 100, false);
    limb(g, elF, wF, [[0.7, 2.3, 2.3], [0.95, 2.1, 2.1]], (_t, _v, s) => gold(s, false));
  });
  // 手前の腕にかけた奥の手の指
  put((g) => rod(g, add(wB, { x: -2.2, y: 0 }), add(wB, { x: -0.6, y: -0.6 }), 1.5, (s) => RED[tone(s, false, 0.2)]));
}

interface LegJ { hip: V; knee: V; ankle: V; sd: V; fd: V }
function legJoints(hip: V, leg: Leg, f?: number): LegJ {
  const knee = add(hip, dir(leg.a), BODY.thigh);
  const sa = leg.a - leg.k;
  const ankle = add(knee, dir(sa), BODY.shin);
  return { hip, knee, ankle, sd: dir(sa), fd: dir(leg.f ?? f ?? sa + 90) };
}

/** 足首から足の裏までの深さ */
const SOLE = 2.4;
/** 足先の形(足首が原点、x = つま先の向き、y = 足の裏の向き)。かかとは丸く、甲はなだらかに下がる */
const FOOT: readonly (readonly [number, number])[] = [
  [-2.3, -2.4], [-2.9, -0.4], [-2.9, 1.6], [-2.3, SOLE], [5.4, SOLE], [6.5, 1.7], [6.4, 0.6], [5.2, -0.5], [3.4, -1.0], [2.3, -2.4]
];
function inFoot(f: number, d: number): boolean {
  let inside = false;
  for (let i = 0, j = FOOT.length - 1; i < FOOT.length; j = i++) {
    const [xi, yi] = FOOT[i], [xj, yj] = FOOT[j];
    if ((yi > d) !== (yj > d) && f < ((xj - xi) * (d - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// ももは前がふくらみ、ひざで細くなる
const THIGH: Prof = [[-0.16, 1.6, 1.6], [-0.05, 2.9, 2.9], [0.15, 3.3, 3.5], [0.45, 2.9, 3.3], [0.8, 2.2, 2.6], [1, 2.1, 2.5], [1.08, 1.6, 2.0]];
// ブーツの筒。ふくらはぎが後ろへふくらみ、足首で細くなる
const BOOT: Prof = [[-0.02, 2.6, 2.7], [0.15, 2.9, 2.6], [0.35, 3.3, 2.5], [0.55, 3.0, 2.3], [0.8, 2.2, 2.1], [1, 2.2, 2.3], [1.08, 2.3, 2.3]];
const BOOT_TOP: Prof = [[-0.16, 3.1, 3.1], [0.13, 3.1, 3.1]];

/** shade は、スカートの落ち影がかかる所かどうか */
function drawLeg(g: PixelGrid, j: LegJ, back: boolean, shade: (x: number, y: number) => boolean): void {
  // もも
  limb(g, j.hip, j.knee, THIGH, (t, _v, s, x, y) => {
    let k = tone(s + 0.3 * (0.5 - Math.abs(t - 0.45)), back);
    if (shade(x, y)) k = down(k);
    return BLUE[k];
  });
  // 足の裏の向き:足先の向きに直角で、ひざと反対の側
  let nrm: V = { x: -j.fd.y, y: j.fd.x };
  if (dot(nrm, j.sd) < 0) nrm = { x: -nrm.x, y: -nrm.y };
  const foot = (x: number, y: number): { f: number; d: number } => {
    const p = sub({ x: x + 0.5, y: y + 0.5 }, j.ankle);
    return { f: dot(p, j.fd), d: dot(p, nrm) };
  };
  // 筒
  limb(g, j.knee, j.ankle, BOOT, (t, _v, s, x, y) => {
    if (foot(x, y).d > SOLE) return null;
    let k = tone(s + 0.35 * (0.45 - Math.abs(t - 0.35)), back, 0.28);
    if (t < 0.22 && t > 0.1 && s < 0.35) k = down(k); // 折り返しの落ち影
    return RED[k];
  });
  // 足先。甲は光、横は中間、靴底は影
  const up = dot(nrm, LIGHT) < 0;
  for (let y = Math.floor(j.ankle.y - 8); y <= j.ankle.y + 8; y++) for (let x = Math.floor(j.ankle.x - 8); x <= j.ankle.x + 8; x++) {
    const { f, d } = foot(x, y);
    if (!inFoot(f, d)) continue;
    let k: Tone;
    if (d > SOLE - 1) k = 2;
    else if (f > 2.2) k = up ? (d < 0.7 ? 0 : 1) : d < 0.2 ? 2 : 1;
    else if (d < -0.8) continue;
    else k = f < -1.6 && dot(j.fd, LIGHT) < 0 ? 0 : 1;
    g.px(x, y, RED[back ? down(k, k === 0 ? 1 : 0) : k]);
  }
  // つやの筋(白)。ふくらはぎの明るい側に縦2ドット
  if (!back) {
    const n: V = { x: j.sd.y, y: -j.sd.x };
    const side = dot(n, LIGHT) > 0 ? 1 : -1;
    for (const t of [0.34, 0.42]) {
      const p = add(add(j.knee, j.sd, BODY.shin * t), n, side * (side > 0 ? 1.2 : 1.7));
      g.px(Math.floor(p.x), Math.floor(p.y), WHITE);
    }
  }
  // 金の折り返し。前がひざへとがる
  limb(g, j.knee, j.ankle, BOOT_TOP, (t, v, s) => {
    const q = t + 0.07 * v;
    return q < -0.09 || q > 0.09 ? null : gold(s, back);
  });
}

/** マント。首から扇に広がり、風の向きへしなる。ひだは幅をばらばらにし、すそへ行くほど深くする */
function drawCape(g: PixelGrid, from: V, c: Cape, floor: number): void {
  const n = Math.ceil(c.len / 0.35);
  const w1 = c.w ?? 8, bend = c.bend ?? 0, amp = c.amp ?? 1.4;
  // 風になびくほど、長さの方向にも波打つ
  const fly = Math.abs(Math.sin(rad(c.a)));
  const angle = (t: number): number => c.a + bend * smooth(t) + (6 + 12 * fly) * t * Math.sin(t * 4.2 - c.ph);
  const wave = (u: number): number => u * 4.6 + c.ph * 0.5 + 0.9 * Math.sin(u * 2.3 + 1.1);
  ribbon(g, n, path(from, n, c.len / n, angle), (t) => mix(2.4, w1, t ** 0.6), (t, u) => {
    const h = wave(u);
    // すその波。山が長く、谷が短い
    if (t * c.len > c.len - amp + amp * Math.cos(h)) return null;
    const slope = Math.sin(h) * smooth(t * 3.2);
    let k: Tone = slope > 0.6 ? 0 : slope < -0.45 ? 2 : 1;
    // 下になる側のふちは裏へ回りこんで暗い
    if (u > 0.86) k = 2;
    return RED[k];
  });
  for (let y = Math.max(0, floor); y < g.h; y++) g.cells[y].fill(null);
}

/** ポニーテール。髪ゴムで細く、まん中がふくらみ、先がとがる束を2つ重ねる */
function drawTail(g: PixelGrid, base: V, tl: Tail): void {
  const L = (tl.len ?? 9) * 1.55;
  const ph = tl.ph ?? 0;
  // 後ろ下へ垂れる向きのときは、付け根で後ろへはね、先で下へ垂れる
  const droop = tl.a < 0 ? 80 * Math.max(0, Math.cos(rad(tl.a))) : 0;
  const wob = 7 + 10 * (1 - droop / 80);
  const angle = (off: number) => (t: number): number =>
    tl.a - droop + 2 * droop * t + off * smooth(t * 2) + Math.sin(t * 5.6 + ph) * wob * (0.3 + t);
  const width = (max: number) => (t: number): number => max * (t < 0.35 ? mix(0.6, 1, smooth(t / 0.35)) : mix(1, 0.12, ((t - 0.35) / 0.65) ** 1.5));
  const lock = (len: number, w: number, off: number, under: boolean): void => {
    const n = Math.ceil(len / 0.35);
    const c = path(base, n, len / n, angle(off));
    // 光の側を決める(束の横の向きと光の向きから)
    const lit = dot(dir(c(Math.floor(n * 0.4)).a + 90), LIGHT) >= 0 ? 1 : -1;
    ribbon(g, n, c, width(w), (t, u) => {
      const s = u * lit;
      if (under) return s < -0.1 || t > 0.8 ? HAIR4[3] : HAIR4[2];
      if (s > 0.1 && s < 0.75 && t > 0.14 && t < 0.62) return HAIR4[0];
      if (s < -0.5 || (t > 0.45 && Math.abs(s + 0.12) < 0.16)) return HAIR4[2];
      return HAIR4[1];
    });
  };
  lock(L * 0.8, 2.5, tl.a < -80 ? 16 : 20, true);
  lock(L, 2.7, 0, false);
}

// 胴の形: 腰からの高さ w ごとの左右の幅 [後ろ, 前]。w < 4.3 がスカート、4.3〜5.5 がベルト、胸は前へふくらみ、腰でくびれる
const TORSO: Prof = [
  [-0.7, 8.5, 8.3], [1.2, 7.8, 7.7], [3.0, 5.9, 5.9], [4.2, 4.8, 5.0],
  [4.3, 4.3, 4.6], [5.5, 4.1, 4.5], [6.4, 3.6, 4.1], [7.6, 3.8, 4.5], [9.0, 4.4, 5.7], [10.4, 4.9, 5.9],
  [11.6, 5.7, 5.9], [13.0, 6.2, 6.2], [13.8, 5.6, 5.8], [14.6, 3.8, 4.6], [15.2, 2.0, 3.4]
];

/** 胴の座標。u = 横(前が+)、w = 腰からの高さ。傾きが小さいときは横の行を水平のまま保つ(ずらすだけ) */
interface BodyFrame { L: (u: number, w: number) => V; inv: (px: number, py: number) => { u: number; w: number } }
function bodyFrame(H: V, lean: number, k: number): BodyFrame {
  if (Math.abs(lean) <= 20) {
    const t = Math.tan(rad(lean));
    return {
      L: (u, w) => ({ x: H.x + u + w * k * t, y: H.y - w * k }),
      inv: (px, py) => { const w = (H.y - py) / k; return { u: px - H.x - w * k * t, w }; }
    };
  }
  const up = { x: Math.sin(rad(lean)), y: -Math.cos(rad(lean)) };
  const right = { x: Math.cos(rad(lean)), y: Math.sin(rad(lean)) };
  return {
    L: (u, w) => ({ x: H.x + right.x * u + up.x * w * k, y: H.y + right.y * u + up.y * w * k }),
    inv: (px, py) => { const rx = px - H.x, ry = py - H.y; return { u: rx * right.x + ry * right.y, w: (rx * up.x + ry * up.y) / k }; }
  };
}

/** 胸の星 */
const STAR = [
  '..1..',
  '.1H1.',
  '11H11',
  '.121.',
  '.2.2.'
];

/** スカートのひだの境目(後ろのふち0〜前のふち1)。幅をそろえない */
const PLEATS = [0, 0.26, 0.5, 0.78, 1.01];

function drawTorso(g: PixelGrid, F: BodyFrame): void {
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const { u, w } = F.inv(x + 0.5, y + 0.5);
    const ext = profAt(TORSO, w);
    if (!ext || u < -ext[0] || u > ext[1]) continue;
    const n = u < 0 ? u / ext[0] : u / ext[1]; // -1(後ろ、光の側)〜1(前、影の側)
    let col: string;
    if (w < 4.3) {
      // スカート:ひだの左の面が明るく、右の折れ目が暗い。ひだごとにすその高さを変える
      const p = (u + ext[0]) / (ext[0] + ext[1]);
      const i = PLEATS.findIndex((q) => p < q) - 1;
      const fr = (p - PLEATS[i]) / (PLEATS[i + 1] - PLEATS[i]);
      const wide = clamp((3.8 - w) / 3, 0, 1);
      let k: Tone = fr > 1 - 0.27 * wide ? 2 : fr < 0.36 && i < 3 && w > 0.4 ? 0 : 1;
      if (i >= 3 && fr > 0.35) k = 2;
      col = RED[k];
    } else if (w < 5.5) {
      // 金のベルト。まん中にバックル
      col = Math.abs(u - 0.8) < 1.1 ? HAIR4[0] : n > 0.6 ? HAIR4[2] : n < -0.7 ? HAIR4[0] : HAIR4[1];
    } else {
      let k: Tone = n > 0.68 ? 2 : n < -0.7 ? 0 : 1;
      if (w > 9.4 && n < -0.3) k = 0; // 胸の左上に光
      if (w > 7 && w < 8.1 && u > 0.8) k = 2; // 胸の下の影
      if (w > 14 && n > 0) k = 2; // あごの落ち影
      col = BLUE[k];
    }
    g.px(x, y, col);
  }
}

function drawTorsoMarks(g: PixelGrid, F: BodyFrame): void {
  // 胸の星(傾けず、胸の位置に置く)
  const c = F.L(1.1, 10.2);
  stamp(g, STAR, HERO_KEYS, Math.round(c.x - 2.5), Math.round(c.y - 2), false);
}

// ---------- 組み立て ----------

export function renderPose(p: Pose, size = 64): PixelGrid {
  const lean = p.lean;
  const k = 1 - (p.squash ?? 0);
  let H: V = { x: p.x ?? 31.5, y: p.y ?? 30 };
  const L = (u: number, w: number): V => bodyFrame(H, lean, k).L(u, w);
  const grounded = p.ground !== false;

  // 地面に立つときは、低い方の足を平らに置く
  let fF: number | undefined, fB: number | undefined;
  if (grounded) {
    const aF = legJoints(L(-2.8, 1.2), p.lf).ankle.y, aB = legJoints(L(3.2, 1.2), p.lb).ankle.y;
    const lo = Math.max(aF, aB);
    if (aF > lo - 2.5) fF = 90;
    if (aB > lo - 2.5) fB = 90;
  }
  const legs = (): [LegJ, LegJ] => [legJoints(L(-2.8, 1.2), p.lf, fF), legJoints(L(3.2, 1.2), p.lb, fB)];
  const noShade = (): boolean => false;

  const legLow = (j: LegJ): number => {
    const tmp = new PixelGrid(size, size * 2);
    drawLeg(tmp, j, false, noShade);
    clean(tmp);
    let low = -1;
    for (let y = 0; y < tmp.h; y++) if (tmp.cells[y].some((c) => c)) low = y;
    return low;
  };
  let [jF, jB] = legs();
  if (grounded) {
    // 足の一番下の行を地面のすぐ上にそろえる
    const lowF = legLow(jF), lowB = legLow(jB);
    const dy = BODY.ground - 1 - Math.max(lowF, lowB);
    H = { x: H.x, y: H.y + dy };
    [jF, jB] = legs();
    // 立っている足がもう片方より少し浮くときは、すねを伸ばして地面に着ける
    const snap = (j: LegJ, low: number, planted: boolean): LegJ => {
      const gap = BODY.ground - 1 - (low + dy);
      return planted && gap > 0 && gap <= 3 ? { ...j, ankle: { x: j.ankle.x, y: j.ankle.y + gap } } : j;
    };
    jF = snap(jF, lowF, fF !== undefined);
    jB = snap(jB, lowB, fB !== undefined);
  }

  // 横向きに近いほど(前のめりほど)肩を胴のまん中へ寄せ、少し下げる(腕が顔にかぶらないように)
  const side = Math.min(1, Math.abs(lean) / 25);
  const drop = Math.max(0, lean) * 0.09;
  const shF = L(-5.4 * (1 - 0.5 * side), 12.2 - drop), shB = L(5.4 * (1 - 0.5 * side), 12.4 - drop);
  const neckBase = L(1.2, 14.6);
  const neckTop = L(1.2, 15.8);
  const capeN = L(-4.6, 14);

  const { af, ab } = p;
  const out = new PixelGrid(size, size);
  const put = (draw: (g: PixelGrid) => void, after?: (g: PixelGrid) => void, tidy = true): void => {
    const g = new PixelGrid(size, size);
    draw(g);
    if (tidy) clean(g);
    else despike(g);
    after?.(g);
    composite(out, g);
  };

  put((g) => {
    // マントがコマの外にはみ出すときは、収まるまで短く細くする(端で切れた形にしない)
    let c = p.cape;
    for (let n = 0; n < 12; n++) {
      g.cells.forEach((row) => row.fill(null));
      drawCape(g, capeN, c, grounded ? BODY.ground : size);
      if (!touchesEdge(g)) break;
      c = { ...c, len: c.len - 1.2, w: (c.w ?? 8) * 0.96 };
    }
  });
  if (!p.abFront && !p.folded) put((g) => drawArm(g, shB, ab, true));
  // スカートのすそのすぐ下は、ももに影を落とす
  const F = bodyFrame(H, lean, k);
  const hem = (x: number, y: number): boolean => { const { w } = F.inv(x + 0.5, y + 0.5); return w > -2.6 && w < 1; };
  put((g) => drawLeg(g, jB, true, hem));
  put((g) => drawLeg(g, jF, false, hem));

  // 頭の位置:頭の表の首の点を、首の上の点に合わせる
  const headX = Math.round(neckTop.x + (p.hx ?? 0) - HEAD_NECK.x);
  const headY = Math.round(neckTop.y + (p.hy ?? 0) - HEAD_NECK.y);
  const tilt = p.tilt ?? clamp(Math.round(lean / 14), -2, 2);
  const tie = { x: headX + HEAD_TAIL.x + tiltShift(0, tilt), y: headY + HEAD_TAIL.y };
  put((g) => drawTail(g, tie, p.tail ?? { a: -40 }), (g) => {
    // 髪ゴム
    stamp(g, ['Rr', 'rd'], HERO_KEYS, Math.floor(tie.x) - 1, Math.floor(tie.y) - 1);
  });

  // 胴の模様(ベルトのつや、スカートのひだ)は1ドットの細かさで描くので、はぐれたドットの掃除はしない
  put((g) => drawTorso(g, F), (g) => drawTorsoMarks(g, F), false);
  if (p.afBehindHead) put((g) => drawArm(g, shF, af, false));

  // 首と頭。首の芯は頭の首の点まで通す(あごと首がずれないように)。首は頭の影になる
  const neckEnd = { x: headX + HEAD_NECK.x, y: headY + HEAD_NECK.y };
  const head = HEADS[p.face];
  put((g) => rod(g, neckBase, neckEnd, 1.6, (s) => SKIN[s > 0.3 ? 1 : 2]),
    (g) => head.forEach((row, j) => stamp(g, [row], HERO_KEYS, headX + tiltShift(j, tilt), headY + j)));

  if (p.folded) drawFolded(put, shF, shB);
  if (p.abFront) put((g) => drawArm(g, shB, ab, true));
  if (!p.afBehindHead && !p.folded) put((g) => drawArm(g, shF, af, false));

  seal(out, (x, y) => x >= headX - 1 && x <= headX + head[0].length && y >= headY && y < headY + head.length);
  return out;
}
