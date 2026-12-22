// 物を描くときの共通の道具(ステージ1〜4の物で使う)。形の決め方と、材質ごとの光の置き方をここにまとめる。
import { OUTLINE, PixelGrid } from '../lib';
import { type Mask, Painter, type Pt, type Ramp } from './pix';

/** 明るい、ふつう、暗い、いちばん暗い の4段 */
export type Ramp4 = [string, string, string, string];

/** 場所ごとに色を決めて塗る。sep を付けると、前に塗った物との境目にふちの線を入れる */
export function paint(P: Painter, m: Mask, f: string | ((x: number, y: number) => string | null), sep: 'outline' | 'none' = 'none'): void {
  if (sep === 'outline') P.fill(m, OUTLINE, { sep: 'outline', flat: true });
  m.each((x, y) => { const c = typeof f === 'string' ? f : f(x, y); if (c) P.px(x, y, c); });
}

/** 四角 */
export const box = (P: Painter, x: number, y: number, w: number, h: number): Mask => P.mask().rect(x, y, w, h);

/** 形のふちのうち、上と左に面したドットに光の色、右と下に面したドットに影の色を置く */
export function edgeLight(P: Painter, m: Mask, hi: string | null, lo: string | null, onlyTop = false): void {
  const put: [number, number, string][] = [];
  m.each((x, y) => {
    const top = !m.has(x, y - 1), left = !m.has(x - 1, y);
    const bot = !m.has(x, y + 1), right = !m.has(x + 1, y);
    if (hi && (top || (!onlyTop && left)) && !(right && !top)) put.push([x, y, hi]);
    else if (lo && (bot || right)) put.push([x, y, lo]);
  });
  for (const [x, y, c] of put) P.px(x, y, c);
}

/** 点をなめらかにつないだ高さの線。x を入れると y が出る(点は x の小さい順) */
export function curveY(pts: readonly Pt[]): (x: number) => number {
  return (x) => {
    const n = pts.length;
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0;
    while (i < n - 2 && x >= pts[i + 1][0]) i++;
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
    const w = x2 - x1, t = (x - x1) / w;
    // 点ごとの傾き。山と谷で行きすぎないように、向きが変わる所では平らにする
    const rise = (k: number): number => (pts[k + 1][1] - pts[k][1]) / (pts[k + 1][0] - pts[k][0]);
    const slope = (k: number): number => {
      if (k <= 0) return rise(0);
      if (k >= n - 1) return rise(n - 2);
      const a = rise(k - 1), b = rise(k);
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    };
    const m1 = slope(i) * w, m2 = slope(i + 1) * w;
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * y2 + (t3 - t2) * m2;
  };
}

/** 上の線と下の線のあいだを、縦の列ごとに塗った形 */
export function between(P: Painter, x0: number, x1: number, top: (x: number) => number, bot: (x: number) => number): Mask {
  const m = P.mask();
  for (let x = x0; x <= x1; x++) for (let y = Math.round(top(x)); y <= Math.round(bot(x)); y++) m.set(x, y);
  return m;
}

/** 絵をゆがめる。inv は、出来上がりのドットが元の絵のどこから来るか */
export function warp(g: PixelGrid, inv: (x: number, y: number) => Pt): PixelGrid {
  const o = new PixelGrid(g.w, g.h);
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const [sx, sy] = inv(x, y);
    o.cells[y][x] = g.get(Math.round(sx), Math.round(sy));
  }
  return o;
}

/** 0〜1 の山(c で1、c から w 離れると0) */
export const tent = (x: number, c: number, w: number): number => Math.max(0, 1 - Math.abs(x - c) / w);

/**
 * なぐられてへこんだ所(まるいくぼみ)。左上のふちは影、右下のふちは光。真ん中から折れじわが走る。
 * r は いちばん暗い、暗い、ふつう、光 の順
 */
export function dentAt(P: Painter, cx: number, cy: number, rx: number, ry: number, r: Ramp4): void {
  const m = P.mask().ellipse(cx, cy, rx, ry);
  paint(P, m, (x, y) => {
    const u = (x - cx) / rx, v = (y - cy) / ry, d = Math.hypot(u, v), k = u * 0.6 + v * 0.8;
    if (d > 0.72) return k < -0.25 ? r[0] : k > 0.35 ? r[3] : r[1];
    return k < -0.1 ? r[1] : r[2];
  });
  P.line([cx, cy], [cx - rx * 0.6, cy + ry * 0.3], r[0]).line([cx, cy], [cx + rx * 0.35, cy - ry * 0.6], r[0]).line([cx, cy], [cx + rx * 0.3, cy + ry * 0.5], r[0]);
}

/** 小さなかけらを散らす */
export function chips(P: Painter, pts: readonly Pt[], hi: string, lo: string): void {
  pts.forEach(([x, y], i) => {
    P.px(x, y, hi).px(x + 1, y, lo);
    if (i % 2 === 0) P.px(x + (i % 4 ? 0 : 1), y - 1, hi);
  });
}

/** 煙の丸をいくつか重ねる(左上が明るく、右下が暗い)。奥から順に並べる */
export function smoke(P: Painter, puffs: readonly (readonly [number, number, number])[], r: Ramp): void {
  for (const [x, y, s] of puffs) {
    paint(P, P.mask().ellipse(x, y, s, s * 0.9), (px, py) => {
      const k = ((px - x) * 0.6 + (py - y) * 0.8) / s;
      return k < -0.35 ? r[0] : k > 0.4 ? r[2] : r[1];
    });
  }
}

/** 車輪の見た目。wall はタイヤの白い輪(高級車だけ) */
export interface WheelLook { tire: string; tireHi: string; rim: Ramp; hole: string; wall?: string; spokes: number }

/** 車輪。spin でスポークを回す。flat ならパンクして下がつぶれる(地面に着く高さは同じ) */
export function wheel(P: Painter, cx: number, cy: number, r: number, k: WheelLook, spin = 0, flat = false): void {
  const ry = flat ? r * 0.78 : r;
  const y0 = flat ? cy + (r - ry) : cy;
  const tire = P.mask().ellipse(cx, y0, r, ry);
  if (flat) tire.union(P.mask().ellipse(cx, y0 + ry - 1.6, r * 1.16, 2));
  paint(P, tire, (x, y) => {
    const dx = x - cx, dy = (y - y0) * (r / ry);
    const d = Math.hypot(dx, dy) / r;
    if (d > 0.62) {
      if (k.wall && d < 0.8) return k.wall;
      // ゴムの横の面。左上だけに鈍い光
      return d > 0.74 && d < 0.92 && dx + dy < -r * 0.55 ? k.tireHi : k.tire;
    }
    if (d > 0.45) return dx + dy < -1 ? k.rim[0] : dx + dy > r * 0.4 ? k.rim[2] : k.rim[1];
    if (d < 0.15) return k.rim[0];
    const a = (((Math.atan2(dy, dx) - spin) / (Math.PI * 2)) * k.spokes + 10) % 1;
    return a < 0.5 ? (dx + dy < 0 ? k.rim[0] : k.rim[1]) : k.hole;
  }, 'outline');
  P.px(cx, Math.round(y0), k.hole);
}

/** 車体から車輪のまわりを切り欠く。中は暗く、ふちの上に細い光(右側は影) */
export function wheelArch(P: Painter, body: Mask, cx: number, cy: number, r: number, hi: string, lo: string, dark: string): void {
  body.each((x, y) => {
    const d = Math.hypot(x - cx, y - cy);
    if (d <= r) P.px(x, y, dark);
    else if (d <= r + 1.25) P.px(x, y, x - cx > r * 0.55 ? lo : hi);
  });
}
