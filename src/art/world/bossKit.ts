// ステージ1〜4のボスの絵で共通に使う道具(96×96のコマ)。
// ボスの正体は、人の仕組み(figure.ts)を使わず、ここの道具で太い体を組み立てる。
//
// 組み立て方:
// 1. 骨の長さ(Bones)と、関節の角度や足の置き場所(Act)から、関節の位置(BPose)を決める。手足の長さはコマの間で変わらない
// 2. 体の部品を、玉と棒と板を重ねた立体(Solid)で作る。光は左上から。面の向きで「明るい、ふつう、影、いちばん暗い」に塗り分ける
// 3. 頭は文字の表(HeadMap)で1ドットずつ描く。倒れたコマでも光が左上から当たるように、向きに合わせて塗り直す

import { OUTLINE, PixelGrid } from '../lib';
import { type Look, type Pose, drawPerson, stretchPose } from './figure';
import { idleFrames, walkFrames } from './poses';
import { Mask, Painter, type Pt, bbox, rotateGrid, sepEdge, sepLine, shifted } from './pix';

/** 足の裏(y=91)にそろえる。centerX で体の真ん中(x=48)にもそろえる */
export function alignFeet(g: PixelGrid, centerX = false): PixelGrid {
  const b = bbox(g);
  if (!b) return g;
  return shifted(g, centerX ? 48 - Math.round((b.x0 + b.x1) / 2) : 0, 91 - b.y1);
}

/** 空中のコマ:体の真ん中を (48, 46) にそろえる */
export function alignCenter(g: PixelGrid): PixelGrid {
  const b = bbox(g);
  if (!b) return g;
  return shifted(g, 48 - Math.round((b.x0 + b.x1) / 2), 46 - Math.round((b.y0 + b.y1) / 2));
}

// ---------- 骨とポーズ ----------

type Hand = 'fist' | 'open' | 'point' | 'palm';

/** 体の骨の長さと、肩と股の位置(胴の座標。x は体の右へ、y は首のつけ根から腰へ) */
export interface Bones {
  spine: number;
  up: number;
  fore: number;
  thigh: number;
  shin: number;
  /** 手前(左)と奥(右)の肩 */
  shF: Pt;
  shB: Pt;
  /** 腰の真ん中から股関節までの横の幅 */
  hipW: number;
  /** 首のつけ根から、あごの下までの長さ */
  neck: number;
}

/** 腕の角度(度)。0で真下、90で前(右)、180で真上、-90で後ろ(左)。[二の腕, 前腕, 手の形, 前腕の長さの倍率] */
type ArmAct = readonly [number, number, Hand?, number?];
/** 足首の位置と、つま先の向き(度。正で下へ)、ひざの曲がる向き(1で前、-1で後ろ) */
type LegAct = readonly [number, number, number?, number?];

export interface Act {
  hip: Pt;
  /** 胴の傾き(度)。0でまっすぐ、正で前(右)へ、負で後ろへ倒れる */
  lean: number;
  /** 胴の縮み(1でそのまま。しゃがむときは小さく、伸び上がるときは大きく) */
  sq?: number;
  /** あごの位置を、首の先から動かす量 */
  head?: Pt;
  /** 頭のかしげ(負で後ろへのけぞる)。頭の上の端が横に動くドット数 */
  tilt?: number;
  /** true で、頭を上向きに寝かせる(倒れたコマ) */
  up?: boolean;
  aF: ArmAct;
  aB: ArmAct;
  lF: LegAct;
  lB: LegAct;
}

export interface BArm { s: Pt; e: Pt; h: Pt; hand: Hand }
export interface BLeg { j: Pt; k: Pt; a: Pt; toe: number }
export interface BPose {
  neck: Pt;
  hip: Pt;
  /** あごの下の、首がつながる点 */
  head: Pt;
  tilt: number;
  up: boolean;
  aF: BArm;
  aB: BArm;
  lF: BLeg;
  lB: BLeg;
  /** 胴の座標(x は体の右へ、y は首のつけ根から腰へ)を、コマの中の点にする */
  T: (x: number, y: number) => Pt;
}

const RAD = Math.PI / 180;

/** 骨の長さと動きから、関節の位置を決める */
export function makePose(b: Bones, a: Act): BPose {
  const sq = a.sq ?? 1, th = a.lean * RAD;
  // 胴の下向き(首から腰へ)と右向き。縮めたら少し太く、伸ばしたら少し細くする
  const down: Pt = [-Math.sin(th), Math.cos(th)], right: Pt = [Math.cos(th), Math.sin(th)];
  const wide = 1 + (1 - sq) * 0.5;
  const neck: Pt = [a.hip[0] - down[0] * b.spine * sq, a.hip[1] - down[1] * b.spine * sq];
  const T = (x: number, y: number): Pt => [
    neck[0] + right[0] * x * wide + down[0] * y * sq, neck[1] + right[1] * x * wide + down[1] * y * sq
  ];
  const head: Pt = [neck[0] - down[0] * b.neck + (a.head?.[0] ?? 0), neck[1] - down[1] * b.neck + (a.head?.[1] ?? 0)];
  const arm = (s: Pt, [u, f, hand = 'fist', k = 1]: ArmAct): BArm => {
    const e: Pt = [s[0] + Math.sin(u * RAD) * b.up, s[1] + Math.cos(u * RAD) * b.up];
    return { s, e, h: [e[0] + Math.sin(f * RAD) * b.fore * k, e[1] + Math.cos(f * RAD) * b.fore * k], hand };
  };
  const leg = (j: Pt, [x, y, toe = 0, bend = 1]: LegAct): BLeg => {
    // 股から足首までの2本の骨の、ひざの位置。届かないときは足首を手前に寄せる
    const L1 = b.thigh, L2 = b.shin;
    let dx = x - j[0], dy = y - j[1], d = Math.hypot(dx, dy) || 1;
    const max = L1 + L2 - 0.2;
    if (d > max) { dx *= max / d; dy *= max / d; d = max; }
    const c = (L1 * L1 + d * d - L2 * L2) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - c * c)) * bend;
    const ux = dx / d, uy = dy / d;
    return { j, k: [j[0] + ux * c + uy * h, j[1] + uy * c - ux * h], a: [j[0] + dx, j[1] + dy], toe: toe * RAD };
  };
  return {
    neck, hip: a.hip, head, tilt: a.tilt ?? 0, up: a.up ?? false, T,
    aF: arm(T(...b.shF), a.aF), aB: arm(T(...b.shB), a.aB),
    lF: leg([a.hip[0] - right[0] * b.hipW, a.hip[1] - right[1] * b.hipW], a.lF),
    lB: leg([a.hip[0] + right[0] * b.hipW, a.hip[1] + right[1] * b.hipW], a.lB)
  };
}

/** a から b への線にそった座標。t は 0〜1 の進み、s は横へのずれ(進む向きの左が正) */
export const alongLine = (a: Pt, b: Pt) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
  return (t: number, s = 0): Pt => [a[0] + (b[0] - a[0]) * t + uy * s, a[1] + (b[1] - a[1]) * t - ux * s];
};

// ---------- 色 ----------

/** 明るい、ふつう、影、いちばん暗い(省くと影で止める) */
export type Ramp4 = readonly [string, string, string, string?];

/** 奥の手足の色(1段暗くする)。いちばん暗い色がない色は、影で止める */
export const farRamp = (r: Ramp4): Ramp4 => [r[1], r[2], r[3] ?? r[2], r[3] ?? r[2]];

/** 落ち影:m の中のドットの色を、ramps の中で1段暗くする(ramps にない色はそのまま) */
export function dropShadow(P: Painter, m: Mask, ramps: readonly Ramp4[]): void {
  m.each((x, y) => {
    const c = P.g.get(x, y);
    if (!c) return;
    for (const r of ramps) {
      const i = r.indexOf(c);
      if (i < 0) continue;
      const d = r[Math.min(i + 1, 3)] ?? r[2];
      P.g.px(x, y, d);
      return;
    }
  });
}

// ---------- 立体 ----------

/** 光の来る向き(左右、上下、手前)。左と上が負 */
type Light = readonly [number, number, number];
const LIGHT: Light = [-0.5, -0.62, 0.6];
/** 面の向き (nx, ny) の明るさ。nx, ny は右と下が正 */
const lit = (nx: number, ny: number, light = LIGHT): number =>
  light[0] * nx + light[1] * ny + light[2] * Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));

/**
 * 玉、棒、板を重ねた立体。重なった所は手前(z が大きい方)が見える。
 * z をずらすと、重なりの前後を変えられる
 */
export class Solid {
  readonly m: Mask;
  private readonly z: Float32Array;
  readonly b: Float32Array;
  /** light は光の向き。寝かせる頭を描くときだけ headLight を渡す */
  constructor(P: Painter, private readonly light: Light = LIGHT) {
    this.m = P.mask();
    this.z = new Float32Array(P.w * P.h);
    this.b = new Float32Array(P.w * P.h);
  }
  private put(x: number, y: number, z: number, b: number): void {
    if (x < 0 || y < 0 || x >= this.m.w || y >= this.m.h) return;
    const i = y * this.m.w + x;
    if (this.m.d[i] && z <= this.z[i]) return;
    this.z[i] = z; this.b[i] = b;
    this.m.set(x, y);
  }
  /** 玉(だ円)。a は傾き(ラジアン) */
  ball(c: Pt, rx: number, ry: number, z = 0, a = 0): this {
    const co = Math.cos(a), si = Math.sin(a), R = Math.ceil(Math.max(rx, ry)) + 1;
    for (let y = Math.floor(c[1] - R); y <= c[1] + R; y++) for (let x = Math.floor(c[0] - R); x <= c[0] + R; x++) {
      const dx = x - c[0], dy = y - c[1];
      const u = (dx * co + dy * si) / rx, v = (-dx * si + dy * co) / ry;
      const q = u * u + v * v;
      if (q > 1.04) continue;
      const k = q > 1 ? 1 / Math.sqrt(q) : 1;
      const nu = u * k, nv = v * k;
      this.put(x, y, z + Math.sqrt(Math.max(0, 1 - q)) * Math.min(rx, ry), lit(nu * co - nv * si, nu * si + nv * co, this.light));
    }
    return this;
  }
  /** 棒(太さが r1 から r2 へ変わる) */
  rod(a: Pt, b: Pt, r1: number, r2 = r1, z = 0): this {
    const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-6;
    const R = Math.max(r1, r2) + 1;
    for (let y = Math.floor(Math.min(a[1], b[1]) - R); y <= Math.max(a[1], b[1]) + R; y++)
      for (let x = Math.floor(Math.min(a[0], b[0]) - R); x <= Math.max(a[0], b[0]) + R; x++) {
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2));
        const r = r1 + (r2 - r1) * t;
        const ex = x - (a[0] + dx * t), ey = y - (a[1] + dy * t);
        const q = (ex * ex + ey * ey) / (r * r);
        if (q > 1.03) continue;
        const k = q > 1 ? 1 / Math.sqrt(q) : 1;
        this.put(x, y, z + Math.sqrt(Math.max(0, 1 - q)) * r, lit((ex / r) * k, (ey / r) * k, this.light));
      }
    return this;
  }
  /** 何点かを通る棒。点ごとに太さを決める */
  tube(pts: readonly (readonly [number, number, number])[], z = 0): this {
    for (let i = 0; i + 1 < pts.length; i++) this.rod([pts[i][0], pts[i][1]], [pts[i + 1][0], pts[i + 1][1]], pts[i][2], pts[i + 1][2], z);
    return this;
  }
  /** ふちを丸めた板。bevel は丸める幅、z は厚み */
  slab(m: Mask, bevel: number, z = 0): this {
    const W = m.w, H = m.h, h = new Float32Array(W * H), near = nearCells();
    m.each((x, y) => {
      // いちばん近い外側までの距離(近い順に見て、外に出たら終わり)
      let d = bevel + 1;
      for (const [i, j, L] of near) {
        if (L - 0.5 >= bevel) break;
        if (!m.has(x + i, y + j)) { d = L - 0.5; break; }
      }
      const t = Math.min(1, d / bevel);
      h[y * W + x] = bevel * Math.sqrt(1 - (1 - t) * (1 - t));
    });
    m.each((x, y) => {
      // まわりの高さの差から面の向きを出す
      let gx = 0, gy = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const v = x + i >= 0 && y + j >= 0 && x + i < W && y + j < H ? h[(y + j) * W + x + i] : 0;
        gx += v * i * (j ? 1 : 2); gy += v * j * (i ? 1 : 2);
      }
      gx /= 8; gy /= 8;
      const n = Math.sqrt(gx * gx + gy * gy + 1);
      this.put(x, y, z + h[y * W + x], lit(-gx / n, -gy / n, this.light));
    });
    return this;
  }
  /** m の中の明るさを足し引きする(しわ、くぼみ) */
  bump(m: Mask, d: number): this {
    m.each((x, y) => { this.b[y * this.m.w + x] += d; });
    return this;
  }
  /** 形を m の中だけに切る */
  clip(m: Mask): this { this.m.intersect(m); return this; }
}

/** まわりのドットのずれと距離 [横, 縦, 距離] を、近い順に並べた表(1回だけ作る) */
let nearList: [number, number, number][] | null = null;
function nearCells(): [number, number, number][] {
  if (nearList) return nearList;
  nearList = [];
  for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) if (i || j) nearList.push([i, j, Math.hypot(i, j)]);
  return nearList.sort((a, b) => a[2] - b[2]);
}

/** 段の境目の明るさ(明るい、ふつう、影)。これより明るいとその段 */
export type Cuts = readonly [number, number, number];
/** 肌と布 */
const SOFT: Cuts = [0.78, 0.34, -0.22];

interface PaintOpts {
  cut?: Cuts;
  /**
   * 前に塗った物との境目: ふち色の線、ramp の暗い色の線、線なし、
   * line = 体の中の線(ramp のいちばん暗い色。下の色が同じで見えなくなる所だけふち色)
   */
  sep?: 'outline' | 'dark' | 'none' | 'line';
  /** 影の側のふちに、照り返し(ふつうの色)を入れる明るさ。これより暗い所(金属、革) */
  rim?: number;
  /** 毛なみ:段の境目をぎざぎざにする。[毛の太さ, 強さ, 毛の向き(度)] */
  fur?: readonly [number, number, number];
}

/** 境目の線を引く */
function edgeLine(P: Painter, m: Mask, ramp: Ramp4, sep: PaintOpts['sep']): void {
  if (sep === 'line') sepLine(P.g, m, ramp[3] ?? ramp[2]);
  else if (sep !== 'none') sepEdge(P.g, m, sep === 'dark' ? (ramp[3] ?? ramp[2]) : OUTLINE);
}

/** 立体を、4段(または3段)の色で塗る */
export function paint(P: Painter, s: Solid, ramp: Ramp4, o: PaintOpts = {}): void {
  edgeLine(P, s.m, ramp, o.sep ?? 'line');
  const [c0, c1, c2] = o.cut ?? SOFT, W = P.w;
  const tone = new Uint8Array(W * P.h);
  s.m.each((x, y) => {
    let b = s.b[y * W + x];
    if (o.fur) {
      // 毛の流れにそった、のこぎりの歯の形を足す
      const [w, k, deg] = o.fur, co = Math.cos(deg * RAD), si = Math.sin(deg * RAD);
      const across = x * co - y * si, along = x * si + y * co;
      const f = (((across / w) % 1) + 1) % 1, cell = Math.floor(across / w);
      const g = ((((along + Math.abs(f - 0.5) * 6 + (cell % 2 ? 4 : 0)) / 8) % 1) + 1) % 1;
      b += (0.5 - g) * k;
    }
    const t = o.rim !== undefined && b < o.rim ? 1 : b > c0 ? 0 : b > c1 ? 1 : b > c2 || !ramp[3] ? 2 : 3;
    tone[y * W + x] = t;
  });
  cleanTones(s.m, tone, W);
  s.m.each((x, y) => { P.g.px(x, y, ramp[tone[y * W + x]] ?? ramp[2]); });
}

/** 同じ段のかたまりが3ドットより小さいとき、まわりでいちばん多い段にそろえる */
function cleanTones(m: Mask, tone: Uint8Array, W: number): void {
  for (let pass = 0; pass < 2; pass++) {
    const seen = new Uint8Array(tone.length);
    m.each((x0, y0) => {
      const i0 = y0 * W + x0;
      if (seen[i0]) return;
      const t = tone[i0], group = [i0], cnt = [0, 0, 0, 0];
      seen[i0] = 1;
      for (let q = 0; q < group.length; q++) {
        const x = group[q] % W, y = (group[q] - x) / W;
        for (const [dx, dy] of NB4) {
          if (!m.has(x + dx, y + dy)) continue;
          const j = (y + dy) * W + x + dx, u = tone[j];
          if (u !== t) cnt[u]++;
          else if (!seen[j]) { seen[j] = 1; group.push(j); }
        }
      }
      const best = cnt.indexOf(Math.max(...cnt));
      if (group.length < 4 && cnt[best] > 0) for (const j of group) tone[j] = best;
    });
  }
}

const NB4: Pt[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/**
 * ひだのある布(マント)。left と right は布の左右のふちの点(上から下へ、同じ数)。
 * folds はひだの数、wave はすその波の深さ(0〜1)、shade はひだの段の境目(明るい、ふつう)
 */
export function drawCloth(
  P: Painter, left: readonly Pt[], right: readonly Pt[], ramp: Ramp4,
  o: { folds: number; wave?: number; cut?: readonly [number, number]; sep?: PaintOpts['sep']; dark?: number }
): Mask {
  const m = P.mask(), W = P.w, tone = new Uint8Array(W * P.h);
  const at = (ps: readonly Pt[], v: number): Pt => {
    // 点をなめらかにつなぐ
    const n = ps.length - 1, i = Math.min(n - 1, Math.floor(v * n)), t = v * n - i;
    const p0 = ps[Math.max(0, i - 1)], p1 = ps[i], p2 = ps[i + 1], p3 = ps[Math.min(n, i + 2)];
    const f = (k: 0 | 1): number => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t);
    return [f(0), f(1)];
  };
  const [c0, c1] = o.cut ?? [0.34, 0.68], NV = 160, N = 120;
  for (let iv = 0; iv <= NV; iv++) {
    const v = iv / NV, a = at(left, v), b = at(right, v);
    for (let iu = 0; iu <= N; iu++) {
      const u = iu / N, f = (u * o.folds) % 1;
      // すそは、ひだの山で長く、谷で短い
      if (v > 1 - (o.wave ?? 0) * Math.abs(f - 0.4) * 1.6) continue;
      const x = Math.round(a[0] + (b[0] - a[0]) * u), y = Math.round(a[1] + (b[1] - a[1]) * u);
      if (x < 0 || y < 0 || x >= W || y >= P.h) continue;
      m.set(x, y);
      // ひだの左が明るく、右の谷が暗い。上のほうほどひだは浅い
      const g = f + (v < 0.12 ? 0.25 : 0) + (o.dark ?? 0) * u;
      tone[y * W + x] = g < c0 ? 0 : g < c1 ? 1 : f > 0.93 && ramp[3] && u < 0.98 ? 3 : 2;
    }
  }
  edgeLine(P, m, ramp, o.sep ?? 'line');
  cleanTones(m, tone, W);
  m.each((x, y) => { P.g.px(x, y, ramp[tone[y * W + x]] ?? ramp[2]); });
  return m;
}

/** 点をつないだ線。only を渡すと、その形の中だけに描く */
export function stroke(P: Painter, pts: readonly Pt[], c: string, only?: Mask): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
    for (let k = 0; k <= n; k++) {
      const x = Math.round(a[0] + ((b[0] - a[0]) * k) / n), y = Math.round(a[1] + ((b[1] - a[1]) * k) / n);
      if (!only || only.has(x, y)) P.px(x, y, c);
    }
  }
}

// ---------- 手と足 ----------

/** 手。r は手の大きさ(こぶしの半径)。向きは、ひじから手への向き */
export function drawHand(P: Painter, arm: BArm, r: number, ramp: Ramp4, cut?: Cuts): void {
  const { e, h } = arm, L = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1;
  const ux = (h[0] - e[0]) / L, uy = (h[1] - e[1]) / L;
  // 手の座標:f は指先の向き、s は横(上か前の側が正)
  const side = ux >= 0 ? 1 : -1;
  const at = (f: number, s: number): Pt => [h[0] + ux * f * r + uy * s * r * side, h[1] + uy * f * r - ux * s * r * side];
  const S = new Solid(P);
  if (arm.hand === 'fist') {
    S.ball(h, r, r * 0.94).ball(at(0.3, -0.1), r * 0.85, r * 0.9);
    paint(P, S, ramp, { sep: 'line', cut });
    // 指の間の線と、たたんだ親指
    const dk = ramp[2];
    if (r >= 4) for (const s of [-0.45, 0.02, 0.48]) stroke(P, [at(0.3, s), at(1.05, s)], dk, S.m);
    stroke(P, [at(0.1, 0.9), at(0.05, 0.1), at(0.15, -0.7)], dk, S.m);
    return;
  }
  const fr = Math.max(0.75, r * 0.24);
  S.ball(at(-0.1, 0), r * 0.78, r * 0.78, 1);
  if (arm.hand === 'point') {
    S.rod(at(0.4, 0.35), at(2, 0.35), fr, fr * 0.9).ball(at(0.45, -0.3), r * 0.55, r * 0.55, 1.5);
  } else {
    // 開いた手:4本の指を広げる。palm は指をそろえた手
    const spread = arm.hand === 'palm' ? 0.55 : 1;
    for (const [s, len] of [[-0.62, 1.35], [-0.2, 1.75], [0.24, 1.8], [0.66, 1.5]] as const) S.rod(at(0.2, s * 0.75), at(len, s * (1 + spread * 0.5)), fr, fr * 0.8);
    S.rod(at(-0.2, 0.5), at(0.5, 1.3), fr, fr * 0.8);
  }
  paint(P, S, ramp, { sep: 'line', cut });
}

/** 靴の形。a は足首。len はつま先まで、heel はかかとまで、h は足首から底まで */
export function shoeMask(P: Painter, a: Pt, toe: number, len: number, heel: number, h: number, top = 3): Mask {
  const c = Math.cos(toe), s = Math.sin(toe);
  const pts: Pt[] = [
    [-heel + 0.6, -top], [top * 0.8, -top], [len * 0.45, -top * 0.1], [len * 0.82, h * 0.18], [len, h * 0.6], [len, h], [-heel, h], [-heel, h * 0.2]
  ];
  return P.mask().poly(pts.map(([x, y]) => [a[0] + x * c - y * s, a[1] + x * s + y * c] as Pt));
}

// ---------- 頭 ----------

export interface HeadArt {
  g: PixelGrid;
  /** 首がつながる点(格子の中)。あごの下の線 */
  nx: number;
  ny: number;
}

/** 文字の表で描く頭。auto の文字は玉の光で塗り、fixed の文字は決まった色で塗る */
export interface HeadMap {
  rows: readonly string[];
  nx: number;
  ny: number;
  /** 文字 → 色の段と、塗り分けに使う玉 [真ん中x, 真ん中y, 半径x, 半径y] */
  auto: Record<string, { ramp: Ramp4; ball: readonly [number, number, number, number]; cut?: Cuts }>;
  fixed: Record<string, string>;
}
/** 表情:表の (x, y) に重ねる文字。空白は元のまま */
export type FacePatch = readonly [number, number, readonly string[]];

/** 頭の表を塗る。up なら、上向きに寝かせる(左へ90度回す)。光は寝かせたあとに左上から当たる */
export function paintHead(map: HeadMap, face: readonly FacePatch[], up: boolean): HeadArt {
  const w = Math.max(...map.rows.map((r) => r.length)), h = map.rows.length;
  const cs = map.rows.map((r) => [...r.padEnd(w, '.')]);
  for (const [px, py, rows] of face) rows.forEach((r, j) => [...r].forEach((c, i) => { if (c !== ' ') cs[py + j][px + i] = c; }));
  const P = new Painter(w, h);
  const light = headLight(up);
  for (const [ch, { ramp, ball: [cx, cy, rx, ry], cut }] of Object.entries(map.auto)) {
    const m = P.mask(), tone = new Uint8Array(w * h), [c0, c1, c2] = cut ?? SOFT;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (cs[y][x] !== ch) continue;
      m.set(x, y);
      let nx = (x - cx) / rx, ny = (y - cy) / ry;
      const r = Math.hypot(nx, ny);
      if (r > 1) { nx /= r; ny /= r; }
      const b = lit(nx, ny, light);
      tone[y * w + x] = b > c0 ? 0 : b > c1 ? 1 : b > c2 || !ramp[3] ? 2 : 3;
    }
    cleanTones(m, tone, w);
    m.each((x, y) => { P.px(x, y, ramp[tone[y * w + x]] ?? ramp[2]); });
  }
  cs.forEach((row, y) => row.forEach((c, x) => { if (map.fixed[c]) P.px(x, y, map.fixed[c]); }));
  return turnHead({ g: P.g, nx: map.nx, ny: map.ny }, up);
}

/** 頭を塗る光の向き。寝かせる頭(左へ90度回す)は、回したあとに左上から当たる向き */
export const headLight = (up: boolean): Light => (up ? [0.62, -0.5, 0.6] : LIGHT);

/** up なら、頭を左へ90度回す(顔が上を向く) */
export function turnHead(a: HeadArt, up: boolean): HeadArt {
  if (!up) return a;
  const g = rotateGrid(a.g, -Math.PI / 2, 0, 0, 0, a.g.w - 1, a.g.h, a.g.w);
  return { g, nx: a.ny, ny: a.g.w - 1 - a.nx };
}

/** 頭をかしげる:行ごとに横へ、次に列ごとに縦へずらす(回すよりドットが荒れず、穴もあかない) */
function tiltHead(a: HeadArt, tilt: number): HeadArt {
  if (!tilt) return a;
  const pad = Math.ceil(Math.abs(tilt)) + 2, w = a.g.w + pad * 2, h = a.g.h + pad * 2;
  const g = new PixelGrid(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    // のけぞると、頭の上が後ろへ、顔の側が上へ動く
    const y0 = y - pad - Math.round(((x - pad - a.nx) / a.g.w) * tilt * 0.75);
    const x0 = x - pad - Math.round(((a.ny - y0) / a.ny) * tilt);
    g.cells[y][x] = a.g.get(x0, y0);
  }
  return { g, nx: a.nx + pad, ny: a.ny + pad };
}

/** 首と頭を描く。首は、あごの下から胴の上(首のつけ根から depth だけ下)まで、太さ w の棒でつなぐ。頭の影に入るので暗く塗る */
export function drawNeckAndHead(P: Painter, pose: BPose, head: HeadArt, w: number, ramp: Ramp4, depth = 2): void {
  const S = new Solid(P).rod(pose.head, pose.T(0, depth), w, w + 0.5);
  paint(P, S, [ramp[1], ramp[2], ramp[3] ?? ramp[2]], { sep: 'line' });
  const a = tiltHead(head, pose.tilt);
  P.blit(a.g, Math.round(pose.head[0] - a.nx), Math.round(pose.head[1] - a.ny), 'outline');
}

// ---------- 服の切れはし ----------

/** 化けていた服の切れはし。step(1〜4)が大きいほど遠くへ飛び、colors の順に色が変わる */
export function drawScraps(P: Painter, c: Pt, step: number, colors: readonly string[]): void {
  const pieces: [number, number, number][] = [
    [-2.4, 26, 0], [-0.5, 30, 1], [0.4, 28, 2], [1.0, 34, 1], [2.3, 27, 0], [3.0, 32, 2], [-1.4, 27, 1], [-2.9, 36, 2], [-0.1, 38, 0]
  ];
  // 大きめのちぎれた布(端がとがる)。step ごとに形が変わって、ひらひらして見える
  const shapes = [
    ['11.....', '11111..', '.111111', '.11111.', '...111.', '....1..'], ['...11.', '.11111', '111111', '1111..', '.11...', '.1....'],
    ['1...11', '111111', '.11111', '.1111.', '..11..'], ['..1111', '.11111', '11111.', '111...', '11....']
  ];
  pieces.forEach(([ang, d, sh], i) => {
    const r = d * (0.62 + step * 0.17) + (i % 3) * 2;
    const x = Math.round(c[0] + Math.cos(ang) * r * 1.1), y = Math.round(c[1] + Math.sin(ang) * r + step * step * 0.8 - 4);
    const rows = shapes[(sh + step + i) % shapes.length];
    if (y > 84 || y < 2 || x < 2 || x + 7 > 94) return;
    const m = P.mask(), low = P.mask();
    rows.forEach((row, j) => { for (let q = 0; q < row.length; q++) if (row[q] === '1') { m.set(x + q, y + j); if (j > rows.length / 2) low.set(x + q, y + j); } });
    P.fill(m, colors[(i * 2) % colors.length], { sep: 'outline', flat: true });
    low.each((qx, qy) => { P.px(qx, qy, colors[(i * 2 + 1) % colors.length]); });
  });
}

/**
 * 化けたボスのシート(待機、歩き、仕分けの3行)。市民の動きを使い、体を少し大きくする(sy は縦、sx は横の倍率)。
 * walk を渡すとその歩き、tweak を渡すと大きくしたあとの動きをさらに変える
 */
export function disguiseRows(
  look: Look, base: Pose, sort: Pose[], opt: { sx: number; sy?: number; walk?: Pose[]; tweak?: (p: Pose) => Pose }
): PixelGrid[][] {
  const st = (p: Pose): Pose => {
    const s = stretchPose(p, opt.sy ?? 1.1, opt.sx);
    return opt.tweak ? opt.tweak(s) : s;
  };
  const draw = (ps: Pose[]): PixelGrid[] => ps.map((p) => drawPerson(look, st(p)));
  return [draw(idleFrames(base)), draw(opt.walk ?? walkFrames(base)), draw(sort)];
}
