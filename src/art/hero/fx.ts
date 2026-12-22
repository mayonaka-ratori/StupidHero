// エフェクト(fx_*)。光は白、薄い黄色、金の3段。半透明は使わない(ゲームで点滅させる)。
// どれも左右反転しても変に見えない形にする。置くときの基準はコマの真ん中。
import { gridFrames, md, OUTLINE, PixelGrid } from '../lib';
import { ellipse, fillWhere, line1, poly, rng, type Pt } from './shapes';
import { stamp } from './sprite';

type FxMaker = (w: number, h: number, frames: number) => PixelGrid[];

// 光の3段
const W = md(7, 7, 7);
const Y = md(7, 7, 4);
const G = md(7, 5, 1);
// 火
const O = md(7, 3, 0);
const R = md(6, 1, 0);
const DR = md(3, 0, 0);
// 煙、ほこり
const SM1 = md(5, 4, 4);
const SM2 = md(3, 2, 3);
const SM3 = md(2, 1, 2);
const DU1 = md(7, 6, 5);
const DU2 = md(6, 5, 4);
const DU3 = md(5, 4, 3);

const rad = (d: number): number => (d * Math.PI) / 180;
const polar = (cx: number, cy: number, r: number, a: number): Pt => [cx + Math.cos(rad(a)) * r, cy + Math.sin(rad(a)) * r];


/**
 * 1ドットの先へ細くなる、4本の光の針(キラッ)。(cx, cy) は真ん中のドット。
 * len は長さ、diag は斜めの短い針の長さ
 */
function twinkle(g: PixelGrid, cx: number, cy: number, len: number, diag = 0): void {
  for (let d = 1; d <= diag; d++) for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.px(cx + sx * d, cy + sy * d, d < diag * 0.6 ? Y : G);
  for (let d = 0; d <= len; d++) {
    const t = d / len;
    const c = t < 0.6 ? W : t < 0.85 ? Y : G;
    for (const [sx, sy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      g.px(cx + sx * d, cy + sy * d, c);
      // 根元は太く(3ドット)
      if (t < 0.36) for (const k of [-1, 1]) g.px(cx + sx * d + sy * k, cy + sy * d + sx * k, t < 0.2 ? W : Y);
    }
  }
}

/** とげの長さがふぞろいな星の頂点。spikes は [角度, 長さ(1が最大)] を角度の順に、valley は谷の深さ */
function burst(cx: number, cy: number, r: number, valley: number, spikes: readonly (readonly [number, number])[], rot = 0): Pt[] {
  const pts: Pt[] = [];
  spikes.forEach(([a, l], k) => {
    const next = spikes[(k + 1) % spikes.length][0] + (k === spikes.length - 1 ? 360 : 0);
    pts.push(polar(cx, cy, r * l, a + rot), polar(cx, cy, r * valley, (a + next) / 2 + rot));
  });
  return pts;
}

/** 中心から離れた所に浮く、先のとがったかけら。r0 が内側の先、r1 が外側の先 */
function sliver(g: PixelGrid, cx: number, cy: number, a: number, r0: number, r1: number, halfW: number, cols: readonly string[]): void {
  const m = r0 + (r1 - r0) * 0.38;
  cols.forEach((c, i) => {
    const k = 1 - i * 0.42;
    const b = polar(cx, cy, m, a), n = rad(a + 90);
    const p = (q: number): Pt => polar(cx, cy, m + (q - m) * k, a);
    poly(g, [p(r0), [b[0] + Math.cos(n) * halfW * k, b[1] + Math.sin(n) * halfW * k], p(r1), [b[0] - Math.cos(n) * halfW * k, b[1] - Math.sin(n) * halfW * k]], c);
    // 細い所が消えないように、芯に1ドットの線を通す
    if (i === 0) line1(g, ...p(r0 + 0.5), ...p(r1 - 0.5), c);
  });
}

// ---------- 殴ったときの火花 ----------
/** 火花のとげ。長い4本と短い5本をふぞろいに置く */
const SPIKES: readonly (readonly [number, number])[] = [
  [-82, 1], [-44, 0.62], [-8, 0.94], [28, 0.66], [66, 0.84], [104, 0.6], [142, 0.8], [184, 1], [228, 0.68]
];
function hitSpark(size: number, n: number): PixelGrid[] {
  const c = size / 2, R = size / 2 - 0.5, s = size / 32;
  return gridFrames(size, size, n, (g, i) => {
    if (i === 0) {
      // 当たった瞬間:いちばん大きく、ほとんど白
      poly(g, burst(c, c, R, 0.5, SPIKES), G);
      poly(g, burst(c, c, R * 0.9, 0.5, SPIKES), Y);
      poly(g, burst(c, c, R * 0.78, 0.54, SPIKES), W);
    } else if (i === 1) {
      // とげが細く鋭くなり、ふちから冷めて色が付く
      poly(g, burst(c, c, R, 0.36, SPIKES, 9), O);
      poly(g, burst(c, c, R * 0.9, 0.36, SPIKES, 9), G);
      poly(g, burst(c, c, R * 0.72, 0.36, SPIKES, 9), Y);
      poly(g, burst(c, c, R * 0.5, 0.42, SPIKES, 9), W);
    } else if (i === 2) {
      // 真ん中が抜け、とげが外へちぎれる
      SPIKES.forEach(([a, l]) => sliver(g, c, c, a + 13, R * l * 0.42, R * l, (l > 0.8 ? 1.9 : 1.3) * s, [l > 0.8 ? G : O, l > 0.8 ? Y : G]));
    } else {
      // 小さな火の粉だけが残る
      SPIKES.forEach(([a, l], k) => { if (k % 2 === 0) sliver(g, c, c, a + 16, R * l * 0.74, R * l * 0.96, 0.8 * s, [k % 4 ? O : G]); });
    }
  });
}

// ---------- 砂ぼこり ----------
/** コマごとの雲 [もくもくの丸(x, y, 半径), 穴(x, y, 半径)]。下は DUST_FLOOR の行で平らに切る */
const DUST_FLOOR = 25;
type Blob = readonly [number, number, number];
const DUST: readonly (readonly [readonly Blob[], readonly Blob[]])[] = [
  [[[11, 22, 4], [21.5, 22.5, 3.8], [16, 19, 5]], []],
  [[[16, 18, 6], [22.5, 13.5, 4.6], [9.5, 14, 4.4], [16, 11, 5], [4.5, 21, 3.8], [27.5, 21, 3.8], [21.5, 20, 5], [10.5, 20.5, 5]], []],
  [[[16, 16, 5], [23, 11, 4.8], [9, 11.5, 4.8], [16, 8.5, 4.6], [4.4, 18.5, 4.2], [27.8, 18, 4], [22, 18, 4.6], [10, 19, 4.6], [6.5, 23, 3], [25.5, 23, 3]],
    [[15.5, 21.5, 4.2], [19.6, 14.4, 2.1], [12.6, 14, 1.5], [24.6, 20.4, 1.5], [7.4, 16.4, 1.6]]],
  [[[9, 7.5, 2.4], [12, 6.6, 1.7], [23.5, 7.6, 2.2], [20.8, 6.8, 1.4], [3.5, 15.5, 2.2], [28.5, 15, 2.1], [17, 11.5, 1.5], [5.5, 23.5, 1.8], [8, 24.2, 1.3], [26, 23.6, 1.8]], []]
];
const dust: FxMaker = (w, h, n) => gridFrames(w, h, n, (g, i) => {
  const [blobs, holes] = DUST[i];
  const within = (list: readonly Blob[], x: number, y: number): boolean => list.some(([bx, by, r]) => Math.hypot(x - bx, y - by) < r);
  const solid = (x: number, y: number): boolean => y < DUST_FLOOR && within(blobs, x, y) && !within(holes, x, y);
  // 全体を1つの雲として塗る。右下のふちと床のきわだけ影にし、丸の重なりは少しだけ影で見せる
  fillWhere(g, solid, (px, py) => {
    const x = px + 0.5, y = py + 0.5;
    if (i < 3 && !solid(x + 0.6, y + 1.2)) return DU3;
    const top = blobs.filter(([bx, by, r]) => Math.hypot(x - bx, y - by) < r).pop()!;
    const lit = Math.hypot(x - top[0] + top[2] * 0.3, y - top[1] + top[2] * 0.4) / top[2];
    return lit < 0.92 ? DU1 : DU2;
  });
});

// ---------- 目を回した星 ----------
const STAR5 = ['..y..', '.yyy.', 'yywyy', '.yyy.', '.y.y.'];
function dizzy(w: number, h: number, n: number): PixelGrid[] {
  return gridFrames(w, h, n, (g, i) => {
    for (let k = 0; k < 3; k++) {
      const a = rad(i * 30 + k * 120);
      const x = w / 2 + Math.cos(a) * 4 - 2.5, y = h / 2 + Math.sin(a) * 2 - 2.5;
      const front = Math.sin(a) > -0.2;
      stamp(g, front ? STAR5 : ['.y.', 'yyy', '.y.'], { y: front ? Y : G, w: W }, Math.round(x + (front ? 0 : 1)), Math.round(y + (front ? 0 : 1)));
    }
    g.outline(OUTLINE);
  });
}

// ---------- 破片 ----------
function debris(w: number, h: number, n: number): PixelGrid[] {
  const B1 = md(6, 3, 2), B2 = md(4, 2, 1), B3 = md(2, 1, 1), GR = md(5, 5, 5), GD = md(3, 3, 4);
  return gridFrames(w, h, n, (g, i) => {
    const a = i * 90 + 15;
    const cx = 7, cy = 8;
    const pts: Pt[] = [polar(cx, cy, 4.5, a), polar(cx, cy, 3.5, a + 100), polar(cx, cy, 4.8, a + 190), polar(cx, cy, 3, a + 270)];
    poly(g, pts, (x, y) => {
      const k = (x + 0.5 - cx) * 0.6 + (y + 0.5 - cy) * 0.6;
      return k < -1 ? B1 : k > 1.2 ? B3 : B2;
    });
    const [sx, sy] = polar(12, 4, 1.2, a * 2);
    g.px(Math.round(sx), Math.round(sy), GR).px(Math.round(sx) + 1, Math.round(sy), GD);
    const [tx, ty] = polar(12, 12, 1.5, -a);
    g.px(Math.round(tx), Math.round(ty), B1).px(Math.round(tx), Math.round(ty) + 1, B2);
    g.outline(OUTLINE);
  });
}

// ---------- 「!」の合図 ----------
function mark(col: [string, string, string]): FxMaker {
  return (w, h, n) => gridFrames(w, h, n, (g, i) => {
    const up = i === 1 ? 0 : 1;
    const x = 6;
    // 縦棒(上が太く下が細い)
    poly(g, [[x - 0.5, 2 + up], [x + 4.5, 2 + up], [x + 3.3, 10 + up], [x + 0.7, 10 + up]], (px) => (px <= x ? col[0] : px >= x + 3 ? col[2] : col[1]));
    ellipse(g, x + 2, 13 + up, 1.6, 1.4, (px) => (px <= x + 1 ? col[0] : col[1]));
    g.outline(OUTLINE);
  });
}

// ---------- 足元の影 ----------
const shadow: FxMaker = (w, h, n) => gridFrames(w, h, n, (g) => {
  ellipse(g, w / 2, h / 2, w / 2 - 1, h / 2 - 1, md(1, 1, 2));
});

// ---------- 勝利ポーズのがれき ----------
// くずれた床と壁のかたまりでできた、1つの低い山。ヒーローの足の裏が上から8行目に来るように置くので、
// 6〜9行目は、開いた両足の外側まで平らな面にし、足の間も埋める。画面の下で切れても山に見えるように、下へ広げる
const rubble: FxMaker = (w, h, n) => gridFrames(w, h, n, (g) => {
  const TOP = md(6, 6, 6), C1 = md(5, 5, 5), C2 = md(4, 4, 4), C3 = md(2, 2, 3), DK = md(1, 1, 2);
  const BRICK = [md(6, 3, 2), md(4, 1, 1), md(2, 1, 1)] as const;
  /** 角ばったかたまり。左上を向いたふちに光、右下を向いたふちに影。まわりに暗いすき間を残す */
  const chunk = (pts: readonly Pt[], [hi, mid, lo]: readonly [string, string, string] = [C1, C2, C3]): void => {
    const m = new PixelGrid(w, h);
    poly(m, pts, mid);
    const on = (x: number, y: number): boolean => !!m.get(x, y);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (on(x, y)) g.px(x, y, !on(x, y - 1) ? hi : !on(x + 1, y) || !on(x, y + 1) ? lo : !on(x - 1, y) ? hi : mid);
      else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) g.px(x, y, OUTLINE);
    }
  };
  // 山の中の暗がり
  poly(g, [[4, 9], [43, 9], [47, 14], [48, 23], [0, 23], [0, 14]], DK);
  // 下の段から上へ積む。大きさと向きをばらばらにする
  chunk([[8, 14], [17, 13], [21, 23], [6, 23]]);
  chunk([[33, 13], [41, 15], [44, 23], [30, 23]]);
  chunk([[21, 12], [30, 11], [34, 18], [27, 23], [19, 23]]);
  chunk([[0, 17], [7, 16], [9, 20], [8, 23], [0, 23]]);
  chunk([[40, 17], [48, 17], [48, 23], [39, 23]]);
  chunk([[13, 18], [19, 16], [21, 19], [15, 21.5]], BRICK);
  chunk([[33, 19], [38, 20.5], [36.5, 23], [31.5, 22]], BRICK);
  // 天面:左の足の板、右の足の板と、間をうめるかたまり
  const slab = (top: readonly Pt[], under: readonly Pt[]): void => { chunk(under); poly(g, top, TOP); };
  slab([[17, 7], [31, 7], [32, 9], [16, 9]], [[16, 8], [32, 8], [29, 14], [24, 15], [19, 13]]);
  slab([[4, 6], [19, 6], [21, 9], [3, 9]], [[3, 8], [21, 8], [19, 12], [13, 14], [9, 13], [2, 12]]);
  slab([[29, 6], [43, 6], [45, 9], [27, 9]], [[27, 8], [45, 8], [46, 12], [39, 13], [34, 14], [30, 12]]);
  // すその石:天面より外へはみ出して、下へ広がる形にする
  chunk([[0, 13], [3, 11], [9, 12], [11, 16], [6, 18], [0, 18]]);
  chunk([[38, 13], [44, 11], [48, 13], [48, 18], [41, 18], [36, 16]]);
  // 板の欠け
  g.rect(9, 7, 4, 1, C1).rect(36, 7, 5, 1, C1).px(20, 6, null).px(4, 6, null);
  g.outline(OUTLINE);
  // 下のふちを平らに(地面と同じ高さ)
  for (let x = 0; x < w; x++) g.px(x, h - 1, null);
});

// ---------- オーラ ----------
const aura: FxMaker = (w, h, n) => auraFrames(w, h, n, 1, 0);
/** タイトルの大きな絵(hero_key)の後ろに出すオーラ。fx_aura と同じ形を2倍の細かさで描く */
const auraKey: FxMaker = (w, h, n) => auraFrames(w, h, n, 2, -3);

/** 炎の舌の並び(片側)。[真ん中からの横の距離, 高さ, 太さの半分, 根元の行, 動きのずれ(0から1)] */
const AURA_FLAMES: readonly (readonly [number, number, number, number, number])[] = [
  // 体の横:いちばん高い
  [14, 41, 4.2, 55.5, 0], [18.5, 30, 3.6, 56.5, 0.45],
  // 足の外側:外へ行くほど低い
  [22.5, 17, 2.7, 57, 0.8], [26, 7, 1.6, 57.5, 0.25],
  // 足元:短い炎を少しだけ
  [9, 8, 1.7, 57, 0.6], [3.5, 5, 1.1, 57.5, 0.15]
];

/**
 * オーラのコマ。s は細かさの倍率(大きさも s 倍)。lift は、足の裏の高さに合わせて根元をずらす数(64×64のコマのドット)。
 * 地面から、体の左右と足の外側に、高さのちがう炎の舌が立ちのぼる。ゆれが下から上へ流れ、先がちぎれて飛ぶ。
 * 4コマで元に戻るので、くり返しても途切れない。頭の横より上には伸ばさない
 */
const auraFrames = (w: number, h: number, n: number, s: number, lift: number): PixelGrid[] => gridFrames(w, h, n, (g, i) => {
  const TAU = Math.PI * 2, cx = w / 2;
  const flames = [-1, 1].flatMap((side) => AURA_FLAMES.map(([dx, len, wd, y, ph0]) => {
    // 左右で動きと高さをずらす
    const ph = ph0 + (side > 0 ? 0.35 : 0) + i / n;
    return { side, x: cx + side * dx * s, y: (y + lift) * s, len: len * s * (side > 0 ? 1 : 0.92) * (0.93 + 0.09 * Math.sin(ph * TAU)), wd: wd * s, ph };
  }));
  /** 根元から t(0が根元、1が先)の所の、炎の真ん中の横の位置。先ほど大きくゆれ、少し外へ流れる */
  const mid = (f: (typeof flames)[number], t: number): number =>
    f.x + f.wd * (0.9 * t * Math.sin((t * 1.1 - f.ph) * TAU) + f.side * 0.7 * t * t);
  // 色ごとに、外の炎から芯へ重ねる。[色, 高さの割合, 太さの割合]
  for (const [c, kh, kw] of [[O, 1, 1], [G, 0.88, 0.82], [Y, 0.68, 0.58], [W, 0.42, 0.3]] as const) {
    for (const f of flames) {
      const len = f.len * kh;
      for (let d = 0; d < len; d++) {
        const t = d / len, all = d / f.len;
        // 根元は丸く、ふくらみが上へ動き、先は針のように細い
        const r = f.wd * kw * Math.pow(1 - t, 0.75) * Math.min(1, 0.4 + d / (3.5 * s)) * (1 + 0.2 * Math.sin((all * 1.4 - f.ph) * TAU));
        const x = mid(f, all), y = Math.round(f.y - d);
        const x0 = Math.round(x - r), x1 = Math.max(x0 + 1, Math.round(x + r));
        g.rect(x0, y, x1 - x0, 1, c);
      }
    }
  }
  // ちぎれた先。上へ離れながら小さくなる
  for (const f of flames) {
    if (f.len < 14 * s) continue;
    const q = f.ph % 1, r = (1.5 - q) * s * (f.len > 24 * s ? 1 : 0.7);
    if (r < 0.7) continue;
    const x = mid(f, 1), y = f.y - f.len - (2 + q * 6) * s;
    poly(g, [[x - r * 0.8, y], [x + f.side * r * 0.4, y - r * 2.4], [x + r * 0.8, y], [x, y + r * 1.3]], q < 0.5 ? G : O);
  }
});

// ---------- 光の尾 ----------
const trail: FxMaker = (w, h, n) => gridFrames(w, h, n, (g, i) => {
  // [高さ, 長さ, 右端の位置, 太さの半分]。右(ヒーロー側)が太く白く、左へ先細りになって色が冷める
  const lines: [number, number, number, number][] = [[5, 26, 44, 0.9], [10, 36, 47, 1.5], [16, 46, 47, 2.6], [22, 34, 47, 1.5], [27, 24, 43, 0.9]];
  lines.forEach(([y, len, x1, r], k) => {
    // 長さと位置をコマごとに入れかえて、流れて見せる
    const l = len - ((i * 7 + k * 5) % 10);
    const e = x1 - ((i * 2 + k * 3) % 4);
    for (let x = Math.max(0, e - l); x <= e; x++) {
      const t = (x - (e - l)) / l;
      const rr = r * Math.min(1, t * 1.25) * (t > 0.94 ? 0.6 : 1);
      const c = t < 0.22 ? O : t < 0.48 ? G : t < 0.72 ? Y : W;
      const m = Math.floor(rr);
      for (let d = -m; d <= m; d++) g.px(x, y + d, Math.abs(d) === m && m > 0 ? (t < 0.5 ? O : t < 0.8 ? G : Y) : c);
    }
    // 尾の先からちぎれた短い筋
    const q = e - l - 3 - (i % 2);
    if (q > 3) g.rect(q - 3, y, 3, 1, O);
  });
});

// ---------- 飛んでいく光の拳 ----------
// 横から見た握りこぶし(右が指の側。4本の指と、下で押さえる親指)
const FIST = [
  '...GGGGGGGGG...',
  '..GYYYYYYYYYGG.',
  '.GYWWWWWWWWWWYG',
  'GYWWWWWOOOOOOOG',
  'GYWWWWOWWWWWWYG',
  'GYWWWWWOOOOOOOG',
  'GYWWWWOWWWWWWYG',
  'GYWWWWWOOOOOOOG',
  'GYWOOOOOOWWWWYG',
  'GYOWWWWWWOOOOOG',
  '.GOWWWWWWOWWYG.',
  '..GOOOOOOYYGG..',
  '...GGGGGGGG....'
];
const punchFx: FxMaker = (w, h, n) => gridFrames(w, h, n, (g, i) => {
  const fx = w - 16, fy = Math.round(h / 2 - 6.5), cy = fy + 6;
  // 後ろへ流れる炎の尾。3本の舌の長さをコマごとに入れかえる
  const lens = [[14, 9, 12], [10, 14, 8], [13, 11, 14], [9, 15, 10]][i % 4];
  for (const [c, k, r] of [[O, 1, 7], [G, 0.8, 5.6], [Y, 0.55, 4]] as const) {
    const x = fx + 6;
    poly(g, [[x, cy - r], [fx - lens[0] * k, cy - r * 0.72 + (i % 2)], [fx - 1, cy - r * 0.28], [fx - lens[1] * k, cy + 0.5], [fx - 1, cy + r * 0.36], [fx - lens[2] * k, cy + r * 0.8 - (i % 2)], [x, cy + r + 0.5]], c);
  }
  stamp(g, FIST, { W, Y, G, O }, fx, fy);
});

// ---------- 着地の衝撃波 ----------
const shockwave: FxMaker = (w, h, n) => gridFrames(w, h, n, (g, i) => {
  const cx = w / 2, by = h - 3;
  /** 外へ倒れかかる波頭。x は中心からの距離、hh は高さ、ww は幅。s は左右の向き */
  const crest = (s: number, x: number, ww: number, hh: number, c: string): void => {
    const p = (dx: number, dy: number): Pt => [cx + s * (x + dx * ww), by + 1 - dy * hh];
    poly(g, [p(-0.9, 0), p(-0.55, 0.34), p(-0.5, 0.66), p(-0.22, 0.52), p(0.06, 0.8), p(0.42, 1), p(0.3, 0.62), p(0.62, 0.66), p(0.46, 0.3), p(0.72, 0.16), p(0.6, 0)], c);
  };
  if (i === 0) {
    // 着地した所から、とがった光の柱がまわりへふき上がる
    const up: readonly (readonly [number, number])[] = [[-172, 1], [-150, 0.7], [-128, 0.96], [-108, 0.72], [-90, 1], [-72, 0.72], [-52, 0.96], [-30, 0.7], [-8, 1], [90, 0.1]];
    for (const [c, r, v] of [[O, 25, 0.5], [G, 23, 0.5], [Y, 19, 0.52], [W, 14, 0.6]] as const) poly(g, burst(cx, by + 1, r, v, up), c);
    for (let y = by + 2; y < h; y++) for (let x = 0; x < w; x++) g.px(x, y, null);
  } else if (i < 3) {
    const [x, ww, hh] = i === 1 ? [25, 19, 21] : [35, 17, 14];
    for (const s of [-1, 1]) {
      crest(s, x, ww, hh, O);
      crest(s, x - 0.6, ww * 0.86, hh * 0.88, G);
      crest(s, x - 1.2, ww * 0.66, hh * 0.68, Y);
      if (i === 1) crest(s, x - 1.2, ww * 0.42, hh * 0.44, W);
      // 波の後ろに残る低い炎と、前へ飛ぶ小石
      const q = x - ww * 1.05;
      poly(g, [[cx + s * (q - 6), by + 1], [cx + s * (q + 1), by - (i === 1 ? 6 : 3)], [cx + s * (q + 4), by + 1]], i === 1 ? G : O);
      g.rect(Math.round(cx + s * (x + ww * 0.5)), by - Math.round(hh * 1.05), 2, 2, G).px(Math.round(cx + s * (x + ww * 0.75)), by - Math.round(hh * 0.8), O);
    }
  } else {
    // はしまで届いて、低くちぎれて消える
    for (const s of [-1, 1]) {
      crest(s, 42, 7, 7, O);
      crest(s, 41.5, 5, 4.5, G);
      for (const [x, y, l] of [[31, 1, 5], [22, 0, 4], [36, 6, 2], [44, 9, 1]] as const) g.rect(Math.round(cx + s * x - (s < 0 ? l - 1 : 0)), by - y, l, 1, y ? G : O);
    }
  }
  // 地面を走る光(真ん中から消えていく)
  const [a, b] = [[0, 26], [8, 40], [24, 46], [36, 47]][i];
  for (let d = a; d < b; d++) for (const x of [Math.floor(cx + d), Math.ceil(cx - 1 - d)]) {
    const t = (d - a) / (b - a);
    g.px(x, by + 1, i === 3 ? O : t > 0.9 || (i > 0 && t < 0.15) ? O : t > 0.7 || (i > 0 && t < 0.35) ? G : i === 0 ? W : Y);
  }
});

// ---------- 必殺技の光線(横につなげる) ----------

/** 前(左)が切り立ち、後ろ(右)へなだらかに下がる波。u は1周で1。右へ飛ぶ光線の、後ろへなびく炎のふちになる */
const lick = (u: number): number => { const t = u - Math.floor(u); return t < 0.14 ? t / 0.14 : Math.pow(1 - (t - 0.14) / 0.86, 1.6); };

/**
 * 光線の1列(x)を、真ん中から白、黄、金、橙の順に塗る。波は32ドットでひと回りし、コマごとに8ドットずつ右へ動く。
 * 上と下で波の位置をずらして、同じ形がそろって並ばないようにする
 */
function beamColumn(g: PixelGrid, x: number, i: number): void {
  const cy = g.h / 2, u = (x - i * 8) / 32;
  for (const s of [-1, 1]) {
    const o = s > 0 ? 0.31 : 0;
    const core = 5 + 1.6 * lick(u + o + 0.1);
    const mid = core + 2.6 + 2.6 * lick(u * 2 + o);
    const out = 10.5 + 5.6 * lick(u + o + 0.55) + 3 * lick(u * 2 + o + 0.3);
    for (let d = 0; d < cy; d++) {
      const c = d < core ? W : d < mid ? Y : d < Math.max(mid + 1.5, out) ? G : d < Math.max(mid + 1.5, out) + 1.4 ? O : null;
      if (c) g.px(x, s > 0 ? cy + d : cy - 1 - d, c);
    }
  }
}

/** 光線の中を右へ流れる細い筋 */
function beamStreaks(g: PixelGrid, x1: number, i: number): void {
  for (const [y, x0, l] of [[-3, 4, 11], [2, 20, 9], [0, 13, 5]] as const) for (let d = 0; d < l; d++) {
    for (let x = (x0 + d + i * 8) % 32; x < x1; x += 32) g.px(x, g.h / 2 + y, Y);
  }
}

const beam: FxMaker = (w, h, n) => gridFrames(w, h, n, (g, i) => {
  for (let x = 0; x < w; x++) beamColumn(g, x, i);
  beamStreaks(g, w, i);
});

// ---------- 光線の先 ----------
const beamHead: FxMaker = (w, h, n) => gridFrames(w, h, n, (g, i) => {
  const cy = h / 2, hx = 29, r = 14 + (i % 2);
  // 左端は光線と同じ太さ
  for (let x = 0; x < hx; x++) beamColumn(g, x, i);
  beamStreaks(g, hx - 8, i);
  // 丸い先端と、後ろへ流れるとげ。とげの長さをコマごとに入れかえる
  const len = [[20, 12, 16], [14, 19, 12], [19, 14, 18], [13, 18, 14]][i % 4];
  for (const [c, k] of [[O, 1], [G, 0.9], [Y, 0.74], [W, 0.54]] as const) {
    const q = r * k;
    // 橙と金のふちは前の半分だけ(後ろは光線とつながる)
    fillWhere(g, (px, py) => (c === W || c === Y || px > hx - 2) && Math.hypot((px - hx) / (q * 1.12), (py - cy) / q) <= 1, () => c);
    if (c === W) continue;
    for (const s of [-1, 1]) {
      poly(g, [[hx + 5, cy + s * q * 0.86], [hx - len[0] * k, cy + s * (q * 1.36 + 1)], [hx - 6, cy + s * q * 0.7]], c);
      poly(g, [[hx - 2, cy + s * q * 0.8], [hx - (len[s > 0 ? 1 : 2] + 6) * k, cy + s * q * 0.95], [hx - 8, cy + s * q * 0.4]], c);
    }
  }
  // 前へはじける火の粉
  const f = [[45, -9], [46, 5], [44, -12], [46, 9]][i % 4];
  g.rect(f[0], cy + f[1], 2, 2, Y).px(f[0] - 2, cy + f[1] + (f[1] < 0 ? -3 : 4), G);
});

// ---------- キラキラ ----------
const sparkle: FxMaker = (w, h, n) => gridFrames(w, h, n, (g, i) => {
  const c = 7;
  if (i === 0) twinkle(g, c, c, 2);
  else if (i === 1) twinkle(g, c, c, 7, 3);
  else if (i === 2) { twinkle(g, c, c, 5, 2); g.px(2, 12, Y).px(13, 3, G); }
  else g.px(c, c, Y).px(c - 1, c, G).px(c + 1, c, G).px(c, c - 1, G).px(c, c + 1, G).px(3, 13, G).px(13, 2, Y).px(12, 12, G);
});

// ---------- 急ブレーキの火花 ----------
const brake: FxMaker = (w, h, n) => gridFrames(w, h, n, (g, i) => {
  const ox = w / 2, oy = h - 2;
  const rnd = rng(55 + i * 3);
  // 焦げあと
  for (let x = Math.round(ox - 12 - i * 2); x <= ox + 2; x++) g.px(x, h - 1, md(2, 1, 1));
  const cnt = [7, 9, 8, 5][i];
  for (let k = 0; k < cnt; k++) {
    const a = 200 + rnd() * 60; // 後ろ上へ
    const d0 = 1 + rnd() * 3 + i * 2, d1 = d0 + 3 + rnd() * 5 - i;
    if (d1 <= d0) continue;
    const p0 = polar(ox, oy, d0, a), p1 = polar(ox, oy, d1, a);
    line1(g, p0[0], p0[1], p1[0], p1[1], k % 3 === 0 ? W : k % 3 === 1 ? Y : G);
    g.px(Math.round(p1[0]), Math.round(p1[1]), O);
  }
  if (i < 2) ellipse(g, ox, oy, 2.2 - i * 0.6, 1.6, W);
});

// ---------- 「ガーン」の稲妻 ----------
const gaan: FxMaker = (w, h, n) => gridFrames(w, h, n, (g, i) => {
  const B1 = md(5, 6, 7), B2 = md(2, 3, 7), B3 = md(1, 1, 4);
  // 上から下へ走る稲妻。長くななめに下りて、短くするどく折り返す。下へ行くほど細い。[上の端のx, 長さ, 向き]
  const bolts: readonly (readonly [number, number, number])[] = i === 0 ? [[12, 46, -1], [34, 61, 1], [54, 42, -1]] : [[8, 40, 1], [30, 52, -1], [50, 61, -1]];
  for (const [x0, len, dir] of bolts) {
    /** 折れる点:[下がった割合, 横のずれ] */
    const path = [[0, 0], [0.3, 6], [0.27, -1], [0.62, 6], [0.58, 0], [1, 7]] as const;
    const shape = (grow: number): Pt[] => {
      const L: Pt[] = [], Rr: Pt[] = [];
      for (const [t, dx] of path) {
        const wd = 3.4 * (1 - t) + grow;
        const x = x0 + dir * (dx - 3), y = t * len + (t === 1 ? grow * 2 : 0);
        L.push([x - wd, y]); Rr.unshift([x + wd, y]);
      }
      return [...L, ...Rr];
    };
    poly(g, shape(1.2), B3);
    poly(g, shape(0.2), B2);
    poly(g, shape(-1.3), B1);
  }
  // マンガのショック線(上から下りる、先の細い縦線)
  for (let k = 0; k < 6; k++) {
    const x = 2 + ((k * 11 + i * 5) % 60), len = 10 + ((k * 7 + i * 3) % 14);
    for (let y = 0; y < len; y++) if (!g.get(x, y)) g.px(x, y, y < len - 4 ? B2 : B3);
  }
});

// ---------- 「キラーン」の光 ----------
const kiran: FxMaker = (w, h, n) => gridFrames(w, h, n, (g, i) => {
  const c = 15;
  if (i === 2) {
    // 広がって切れた輪
    for (let a = 0; a < 360; a += 3) {
      const k = a % 90 - 21;
      if (k < 0 || k > 48) continue;
      const [x, y] = polar(c + 0.5, c + 0.5, 11, a);
      g.px(Math.floor(x), Math.floor(y), k > 12 && k < 36 ? Y : G);
    }
  }
  twinkle(g, c, c, [8, 15, 12, 4][i], [2, 6, 4, 0][i]);
  if (i === 1) g.rect(c - 2, c - 1, 5, 3, W).rect(c - 1, c - 2, 3, 5, W);
  if (i === 3) g.px(4, 6, Y).px(27, 25, Y).px(26, 5, G).px(5, 24, G);
});

// ---------- 勝利ポーズの爆発 ----------
/** まるく消す(ellipse は null を「塗らない」と読むので、消すのには使えない) */
function erase(g: PixelGrid, cx: number, cy: number, r: number): void {
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < r) g.px(x, y, null);
}

/** 爆発の色。熱い順 */
const FIRE = [W, Y, G, O, R, DR] as const;
const explosion: FxMaker = (w, h, n) => {
  const rnd = rng(2024);
  /** 1周に n 個の玉。重なりが渦に見えないように、1つおきに奥と手前へ分ける */
  const circle = (cnt: number, d: number, dv: number, r: number, turn: number): { a: number; d: number; r: number; up: number }[] =>
    [0, 1].flatMap((odd) => Array.from({ length: cnt }, (_, k) => ({ k, a: turn + (k * 360) / cnt + rnd() * 14, d: d + rnd() * dv, r: r + rnd() * 0.12, up: rnd() }))
      .filter(({ k }) => k % 2 === odd));
  // 外側の玉、内側の玉の順(後のものが手前)
  const puffs = [...circle(14, 0.82, 0.16, 0.28, 0), ...circle(10, 0.54, 0.12, 0.28, 11), ...circle(6, 0.24, 0.1, 0.26, 32)];
  return gridFrames(w, h, n, (g, i) => {
    const cx = w / 2, cy = h / 2 + 5;
    const size = [15, 28, 33, 35, 36, 37][i];
    /** 真ん中の熱さ(色の番号)。大きいほど冷めている */
    const cool = [-1.6, -0.9, 0, 1.2, 2.9, 5.2][i];
    const rise = [0, 1, 2, 3, 4, 6][i];
    const keep = [1, 1, 1, 0.98, 0.95, 0.95][i];
    for (const p of puffs) {
      const [x, y0] = polar(cx, cy - rise * (0.5 + p.up), p.d * size * (i === 5 ? 0.9 : 0.8), p.a);
      const y = y0 - (p.a > 180 ? rise * 0.3 : 0), r = p.r * size * keep;
      // 真ん中から遠い玉ほど冷めている
      const base = cool + p.d * 4.4;
      ellipse(g, x, y, r, r, (px, py) => {
        const dx = (px + 0.5 - x) / r, dy = (py + 0.5 - y) / r;
        // 玉ごとに、光は左上、影は右下のふち
        const lit = Math.hypot(dx + 0.34, dy + 0.38);
        const k = base + (lit < 0.62 ? -1 : lit > 1.06 ? 1 : 0);
        if (k < 5.4) return FIRE[Math.max(0, Math.min(5, Math.round(k)))];
        return lit < 0.62 ? SM1 : lit > 1.06 ? SM3 : SM2;
      });
    }
    // 最後のコマは、煙の真ん中が抜け、外の輪もところどころ切れて、薄いきれはしだけが残る
    if (i === 5) {
      for (const p of puffs) {
        if (p.d > 0.75) continue;
        const [x, y] = polar(cx - 2, cy - rise, p.d * size, p.a);
        erase(g, x, y, size * 0.21);
      }
      for (const [a, d, q] of [[-62, 1.02, 0.24], [18, 0.96, 0.27], [82, 1.05, 0.22], [128, 0.92, 0.2], [196, 1, 0.25], [246, 0.98, 0.14]] as const) {
        const [x, y] = polar(cx, cy - rise, d * size, a);
        erase(g, x, y, q * size * 0.72);
      }
    }
    g.outline(i < 2 ? DR : SM3);
    // 飛び散る火の粉
    if (i >= 1 && i <= 4) {
      const sr = rng(77 + i);
      for (let k = 0; k < 10; k++) {
        const [x, y] = polar(cx, cy - rise, size * (1.02 + sr() * 0.24), sr() * 360);
        if (x < 1 || y < 1 || x > w - 3 || y > h - 3) continue;
        const z = k % 3 ? 1 : 2;
        g.rect(Math.round(x), Math.round(y), z + 1, z, k % 2 ? Y : O);
      }
    }
  });
};

export const FX: Record<string, FxMaker> = {
  fx_hit: (w, _h, n) => hitSpark(w, n),
  fx_hit_big: (w, _h, n) => hitSpark(w, n),
  fx_dust: dust,
  fx_stars: dizzy,
  fx_debris: debris,
  fx_mark_stop: mark([md(7, 7, 4), md(7, 6, 1), md(6, 4, 0)]),
  fx_mark_go: mark([md(7, 3, 2), md(6, 1, 1), md(4, 0, 1)]),
  fx_shadow: shadow,
  fx_rubble: rubble,
  fx_aura: aura,
  fx_aura_key: auraKey,
  fx_trail: trail,
  fx_punch: punchFx,
  fx_shockwave: shockwave,
  fx_beam: beam,
  fx_beam_head: beamHead,
  fx_sparkle: sparkle,
  fx_brake: brake,
  fx_gaan: gaan,
  fx_kiran: kiran,
  fx_explosion: explosion
};
