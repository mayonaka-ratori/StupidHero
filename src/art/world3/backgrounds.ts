// 閉店まぎわの夜のショッピングモールの背景3枚。どれも左右の端がつながる(x は幅で折り返して描く)。3枚合わせて45色まで。
// 光は店の明かり(あたたかい黄色)。建物は赤みのある灰色で、上は天窓の夜空。
// 店は6軒(パン、くつ、服、閉まった宝石店、テレビ、花)。何の店かは、看板の絵と店の中で見せる(文字は描かない)。
import { md, OUTLINE, PixelGrid } from '../lib';
import { type Swap, Wrap, hash } from '../world/wrap';

// ---------- 色(3枚で共通) ----------
const NIGHT = [md(0, 0, 1), md(1, 0, 2), md(1, 1, 3), md(2, 2, 4)];
const WHITE = md(7, 7, 7), STAR_D = md(4, 4, 6), MOON = [md(7, 7, 5), md(6, 6, 4)];
/** 建物の石(赤みのある灰色):明るい → 暗い */
const C = [md(6, 6, 6), md(5, 5, 5), md(5, 4, 5), md(4, 3, 4), md(3, 2, 3), md(2, 1, 2), OUTLINE];
/** 店の明かり */
const LIT = [md(7, 7, 6), md(7, 6, 4), md(6, 5, 3), md(5, 3, 2), md(3, 2, 2)];
const PINK = md(7, 3, 5), CYAN = md(3, 6, 7), ORANGE = md(7, 4, 1), PURPLE = md(4, 2, 5), RED = md(6, 1, 2), BLUE = md(2, 3, 6);
/** ガラスの手すり */
const GLASS = [md(4, 6, 7), md(3, 4, 5), md(2, 3, 4)];
const LEAF = [md(3, 5, 2), md(2, 4, 2), md(1, 2, 2)];
/** 床の石。青みの灰色にして、オレンジや黄土色の服、桃色の着ぐるみとまぎれないようにする */
const FLOOR = [md(5, 5, 6), md(4, 4, 5), md(3, 3, 4), md(2, 2, 3)];
/** 床に映る店の明かり */
const GLEAM = [md(6, 5, 4), md(5, 4, 4)];

const SHADE: Swap = {
  [C[0]]: C[1], [C[1]]: C[2], [C[2]]: C[3], [C[3]]: C[4], [C[4]]: C[5], [C[5]]: C[6],
  [LIT[0]]: LIT[1], [LIT[1]]: LIT[2], [LIT[2]]: LIT[3], [LIT[3]]: LIT[4]
};
const LAMP: Swap = { [C[2]]: C[1], [C[3]]: C[2], [C[4]]: C[3], [C[1]]: C[0] };

/** 0〜9 と . の並びで小さな絵を置く(pal の番号の色。. は何も描かない) */
function stamp(G: Wrap, x: number, y: number, rows: readonly string[], pal: readonly string[]): void {
  rows.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') G.px(x + i, y + j, pal[Number(c)]); }));
}

/** 植木ばちの葉:まん中から弓なりにのびる葉を何枚か */
function palm(G: Wrap, x: number, y: number, r: number): void {
  for (const [dx, dy, c] of [[-1, -0.35, 2], [1, -0.35, 2], [-0.85, -0.8, 1], [0.85, -0.8, 1], [-0.45, -1.15, 1], [0.45, -1.15, 0], [0, -1.3, 0]] as const) {
    for (let i = 0; i <= r; i++) {
      const t = i / r, px = x + dx * i, py = y + dy * i + t * t * r * 0.75;
      G.rect(px, py, t > 0.2 && t < 0.8 ? 2 : 1, t < 0.85 ? 2 : 1, LEAF[c]);
      if (c < 2 && t > 0.25 && t < 0.7) G.px(px, py, LEAF[0]);
    }
  }
}

// =====================================================================
// 奥 216×214(透明なし)。天窓の夜空と、3階の店。見えるのは上から44ドットまで
// =====================================================================
export function drawFar(): PixelGrid {
  const W = 216, H = 214;
  const G = new Wrap(W, H);
  // 夜空(下ほど明るい)と、星、月、雲
  G.rect(0, 0, W, 26, NIGHT[0]).streak(5, 5, NIGHT[1], 11, 26).rect(0, 10, W, 16, NIGHT[1]).streak(14, 5, NIGHT[2], 13, 26).rect(0, 19, W, 7, NIGHT[2]);
  for (let i = 0; i < 26; i++) G.px(Math.floor(hash(i, 1, 2) * W), Math.floor(hash(i, 2, 2) * 15), i % 4 === 0 ? WHITE : STAR_D);
  G.disc(150, 9, 6, 6, (x, y) => ((x - 148) ** 2 + (y - 7) ** 2 > 26 ? MOON[1] : MOON[0])).rect(147, 7, 2, 2, MOON[1]).rect(151, 11, 2, 1, MOON[1]);
  // 天窓の骨:54ドットおきの太い弓と、あいだの細い骨。弓は柱の上から左右へひろがる
  for (let x = 0; x < W; x += 54) {
    const bow = (i: number) => 22 - Math.round(21 * Math.sin((i / 27) * Math.PI * 0.5));
    for (const [d, c] of [[3, C[5]], [2, C[4]], [1, C[4]], [0, C[3]]] as const) for (let i = 0; i < 27; i++) for (const s of [-1, 1]) {
      G.line(x + s * i, bow(i) + d, x + s * (i + 1), bow(i + 1) + d, c);
    }
    G.rect(x + 27, 0, 1, 22, C[4]).rect(x + 13, 5, 1, 17, C[4]).rect(x + 41, 5, 1, 17, C[4]);
  }
  G.rect(0, 12, W, 1, C[4]);
  // 天窓の下の太い梁と、ならんだ小さな電球
  G.rect(0, 21, W, 5, C[3]).rect(0, 21, W, 1, C[2]).rect(0, 25, W, 1, C[5]);
  for (let x = 4; x < W; x += 9) G.px(x, 23, LIT[1]);
  // 3階の店:奥まった壁、あかりの残る店と、閉まった店
  G.rect(0, 26, W, 18, C[4]).rect(0, 26, W, 2, C[5]);
  const signs = [PINK, CYAN, ORANGE, PURPLE];
  for (let k = 0; k < 4; k++) {
    const x = k * 54 + 7, open = k !== 3;
    G.rect(x, 31, 40, 13, open ? LIT[3] : C[5]).rect(x, 31, 40, 1, open ? LIT[1] : C[5]).rect(x, 32, 40, 1, open ? LIT[2] : C[5]);
    if (open) {
      // 店の中の棚と、人の高さの陳列
      for (let i = 2; i < 38; i += 6) G.rect(x + i, 35 + ((i + k) % 3), 4, 9, LIT[4]).rect(x + i, 35 + ((i + k) % 3), 4, 1, LIT[2]);
    } else for (let y = 32; y < 44; y += 3) G.rect(x, y, 40, 1, C[4]);
    G.rect(x + 10, 27, 20, 3, signs[k]).rect(x + 10, 27, 20, 1, k === 3 ? PURPLE : WHITE).rect(x + 9, 30, 22, 1, C[5]);
    G.outlineRect(x, 31, 40, 13, C[5]);
    // 柱(左に光)
    G.rect(k * 54 - 2, 26, 5, 18, C[3]).rect(k * 54 - 2, 26, 1, 18, C[2]).rect(k * 54 + 3, 26, 1, 18, C[5]);
  }
  // 3階の手すり
  G.rect(0, 39, W, 1, C[1]);
  for (let x = 6; x < W; x += 12) G.rect(x, 40, 1, 4, C[3]);
  // ここから下は手前の壁と床に隠れる
  G.rect(0, 44, W, 80, C[4]).rect(0, 124, W, H - 124, FLOOR[2]);
  return G.g;
}

// =====================================================================
// 手前の壁 648×130。上は吹き抜け(透明)、2階の床のへり、1階の店の並び
// =====================================================================
type ShopKind = 'bread' | 'shoes' | 'clothes' | 'jewel' | 'tv' | 'flower';
const SHOPS: readonly ShopKind[] = ['bread', 'shoes', 'clothes', 'jewel', 'tv', 'flower'];
const SHOP_W = 108;
/** 店の口の上と下 */
const SHOP_TOP = 82, SHOP_BOTTOM = 124;
/** 半分閉まったシャッターの長さ(閉まった店は全部) */
const SHUTTER_H: Partial<Record<ShopKind, number>> = { shoes: 15, flower: 12, jewel: SHOP_BOTTOM - SHOP_TOP };

/** 看板:店の色の板と、まん中の絵。閉まった店は灯りが消えている */
function signBoard(G: Wrap, x: number, w: number, kind: ShopKind): void {
  const on = kind !== 'jewel';
  const base = { bread: ORANGE, shoes: BLUE, clothes: PINK, jewel: C[4], tv: CYAN, flower: LEAF[1] }[kind];
  const y = 67, h = 12;
  G.outlineRect(x, y, w, h).rect(x, y, w, h, base).rect(x, y, w, 1, on ? LIT[0] : C[3]).rect(x, y + h - 1, w, 1, C[5]);
  // 左右の飾り:明かりの線
  for (const [a, b] of [[4, w / 2 - 14], [w / 2 + 14, w - 4]]) G.rect(x + a, y + 5, b - a, 1, on ? LIT[1] : C[5]);
  const cx = x + Math.round(w / 2);
  G.disc(cx, y + 5.5, 8, 7, OUTLINE).disc(cx, y + 5.5, 7, 6, on ? LIT[0] : C[5]);
  const art: Record<ShopKind, [string[], string[]]> = {
    bread: [['...00000..', '.00100100.', '0110110111', '1111111111', '.11111111.', '..222222..'], [LIT[2], LIT[3], LIT[4]]],
    shoes: [['.00.......', '.000......', '.0000.....', '.000000...', '.00000000.', '1111111111', '11......11'], [RED, C[5]]],
    clothes: [['.00..00.', '.000000.', '..0000..', '...11...', '..0000..', '.000000.', '00000000', '00000000'], [PINK, PURPLE]],
    jewel: [['..0000..', '.011110.', '00111100', '.001100.', '..0000..', '...00...'], [C[3], C[4]]],
    tv: [['0000000000', '0111111110', '0112211110', '0122211110', '0111111110', '0000000000', '...0000...'], [C[5], BLUE, CYAN]],
    flower: [['..00.00..', '.0002000.', '..02220..', '.0002000.', '..00100..', '....1....', '..1.1.1..', '...111...'], [PINK, LEAF[1], ORANGE]]
  };
  const [rows, pal] = art[kind];
  stamp(G, cx - Math.floor(rows[0].length / 2), y + 6 - Math.ceil(rows.length / 2), rows, pal);
}

/** 店の中の箱:奥の壁、天井の明かり、奥へせばまる床と横の壁 */
function room(G: Wrap, x: number, w: number): void {
  const y = SHOP_TOP, h = SHOP_BOTTOM - y;
  G.rect(x, y, w, h, LIT[2]).rect(x, y, w, 2, LIT[0]).rect(x, y + 2, w, 2, LIT[1]);
  G.rect(x, y + h - 7, w, 7, LIT[3]).rect(x, y + h - 7, w, 1, LIT[4]);
  for (let j = 0; j < h; j++) {
    const s = Math.max(0, 5 - Math.max(0, j - (h - 8)));
    G.rect(x, y + j, s, 1, LIT[3]).rect(x + w - s, y + j, s, 1, LIT[3]);
  }
  for (let i = 12; i < w - 8; i += 21) G.rect(x + i, y + 1, 6, 2, WHITE).poly([[x + i, y + 4], [x + i + 6, y + 4], [x + i + 10, y + 14], [x + i - 4, y + 14]], (px, py) => (G.get(px, py) === LIT[2] ? LIT[1] : null));
}

/** 棚板(上に光、下に影) */
const shelf = (G: Wrap, x: number, y: number, w: number): Wrap => G.rect(x, y, w, 1, LIT[0]).rect(x, y + 1, w, 1, LIT[4]);

function goods(G: Wrap, x: number, w: number, kind: ShopKind): void {
  const y = SHOP_TOP, b = SHOP_BOTTOM;
  if (kind === 'bread') {
    // 左:パンの棚(丸パン、長いパン、角食)。右:ガラスのケースにケーキ
    for (const [k, sy] of [[0, y + 15], [1, y + 25]] as const) {
      shelf(G, x + 6, sy, w - 12);
      for (let i = 0; i < 9; i++) {
        const lx = x + 8 + i * 8, t = (Math.floor(i / 3) + k) % 3;
        if (t === 0) stamp(G, lx, sy - 4, ['.000..', '011110', '111112', '122222'], [LIT[1], ORANGE, LIT[3]]);
        else if (t === 1) stamp(G, lx, sy - 3, ['.000001', '0101011', '1111122'], [LIT[2], LIT[3], LIT[4]]);
        else stamp(G, lx, sy - 5, ['.0000.', '111112', '000012', '000012', '000012'], [LIT[1], LIT[3], LIT[4]]);
      }
    }
    G.rect(x + 6, b - 15, w - 12, 13, LIT[3]).rect(x + 6, b - 15, w - 12, 1, WHITE).rect(x + 7, b - 14, w - 14, 7, LIT[4]).rect(x + 6, b - 7, w - 12, 1, LIT[1]).rect(x + 6, b - 2, w - 12, 2, LIT[4]);
    for (let i = 0; i < 9; i++) stamp(G, x + 10 + i * 8, b - 12, i % 3 === 1 ? ['.1.', '000', '222', '000', '222'] : i % 3 === 2 ? ['...', '.2.', '111', '111', '000'] : ['.2.', '000', '000', '111', '000'], [LIT[0], PINK, RED]);
  } else if (kind === 'shoes') {
    // くつの棚(3段)と、試着の長いす
    for (const [k, sy] of [[0, y + 22], [1, y + 30]] as const) {
      shelf(G, x + 6, sy, w - 12);
      for (let i = 0; i < 7; i++) {
        const c = [RED, BLUE, C[0], LIT[4], PINK, CYAN, C[5]][(i * 2 + k * 3) % 7];
        stamp(G, x + 9 + i * 11, sy - 4, ['00.....', '000....', '000000.', '1111111'], [c, C[6]]);
      }
    }
    G.rect(x + 24, b - 6, 40, 3, RED).rect(x + 24, b - 6, 40, 1, PINK).rect(x + 27, b - 3, 2, 3, C[5]).rect(x + 59, b - 3, 2, 3, C[5]);
    for (const i of [10, 70]) G.rect(x + i, b - 6, 9, 5, WHITE).rect(x + i, b - 6, 9, 2, BLUE).rect(x + i + 8, b - 6, 1, 5, C[2]);
  } else if (kind === 'clothes') {
    // 2本の竿にかかった服。形は上着とワンピースをまぜる
    for (const [rx, rw, k] of [[x + 6, 36, 0], [x + 47, 36, 1]] as const) {
      G.rect(rx, y + 11, rw, 1, C[4]).rect(rx, y + 11, 1, b - y - 13, C[4]).rect(rx + rw - 1, y + 11, 1, b - y - 13, C[4]);
      for (let i = 0; i < 4; i++) {
        const c = [[PINK, RED], [CYAN, BLUE], [LIT[0], C[2]], [PURPLE, NIGHT[2]]][(i + k * 2) % 4], dx = rx + 2 + i * 8, dress = (i + k) % 2 === 0, len = dress ? 21 : 14;
        G.px(dx + 3, y + 12, C[4]).rect(dx + 1, y + 13, 5, 1, c[0]);
        for (let j = 1; j < len; j++) {
          const s = dress ? (j < 8 ? 0 : Math.min(1, (j - 7) >> 2)) : 0;
          G.rect(dx + 1 - s, y + 13 + j, 5 + s * 2, 1, c[0]).rect(dx + 4, y + 13 + j, 2 + s, 1, c[1]);
        }
        if (!dress) G.rect(dx - 1, y + 14, 2, 9, c[0]).rect(dx + 6, y + 14, 1, 9, c[1]);
        else G.rect(dx + 1, y + 20, 5, 1, c[1]);
      }
    }
    // まん中の台とかばん
    G.rect(x + 34, b - 8, 20, 6, C[0]).rect(x + 34, b - 8, 20, 1, WHITE).rect(x + 34, b - 4, 20, 2, C[2]).rect(x + 38, b - 13, 6, 5, RED).rect(x + 39, b - 15, 4, 1, RED).rect(x + 38, b - 9, 6, 1, C[5]).rect(x + 47, b - 12, 5, 4, BLUE).rect(x + 48, b - 14, 3, 1, BLUE);
  } else if (kind === 'tv') {
    // 壁いっぱいのテレビ。同じ番組(夕焼けの海)と、青い画面、色の帯の画面
    const tv = (tx: number, ty: number, tw: number, th: number, show: number) => {
      G.rect(tx, ty, tw, th, C[6]).rect(tx, ty, tw, 1, C[4]);
      const sx = tx + 1, sy = ty + 1, sw = tw - 2, sh = th - 2;
      if (show === 0) G.rect(sx, sy, sw, sh, ORANGE).rect(sx, sy, sw, Math.floor(sh / 3), PINK).rect(sx, sy + Math.ceil(sh * 0.6), sw, Math.floor(sh * 0.4), BLUE).rect(sx + (sw >> 1) - 1, sy + Math.ceil(sh * 0.35), 3, 2, LIT[0]);
      else if (show === 1) G.rect(sx, sy, sw, sh, CYAN).rect(sx, sy + sh - 3, sw, 3, LEAF[1]).rect(sx + 2, sy + 1, 4, 1, WHITE).rect(sx + sw - 6, sy + 2, 4, 1, WHITE);
      else G.rect(sx, sy, sw, sh, BLUE).poly([[sx + sw / 2 - 2, sy + 1], [sx + sw / 2 + 3, sy + sh / 2], [sx + sw / 2 - 2, sy + sh - 1]], CYAN);
    };
    for (let i = 0; i < 4; i++) tv(x + 7 + i * 19, y + 6, 17, 11, [0, 1, 0, 2][i]);
    tv(x + 7, y + 19, 26, 16, 2); tv(x + 36, y + 19, 26, 16, 0); tv(x + 65, y + 19, 17, 11, 1);
    G.rect(x + 5, b - 7, w - 10, 5, C[4]).rect(x + 5, b - 7, w - 10, 1, C[1]).rect(x + 5, b - 2, w - 10, 2, C[6]);
    G.rect(x + 68, b - 12, 10, 5, C[1]).rect(x + 70, b - 11, 3, 3, C[5]).rect(x + 75, b - 11, 2, 2, RED);
  } else if (kind === 'flower') {
    // 段の台に、色ごとにまとめた花のおけ
    for (const [k, sy, n] of [[0, b - 18, 6], [1, b - 6, 7]] as const) {
      shelf(G, x + 5, sy, w - 10);
      for (let i = 0; i < n; i++) {
        const fx = x + 8 + i * (n === 6 ? 13 : 11), c = [PINK, ORANGE, RED, WHITE, PURPLE, LIT[1], CYAN][(i + k * 3) % 7];
        G.rect(fx + 1, sy - 5, 6, 5, k ? GLASS[1] : C[2]).rect(fx + 1, sy - 5, 1, 5, k ? GLASS[0] : C[0]).rect(fx + 6, sy - 5, 1, 5, k ? GLASS[2] : C[4]);
        G.rect(fx, sy - 8, 8, 3, LEAF[1]).rect(fx + 1, sy - 6, 6, 1, LEAF[2]);
        for (const [dx, dy] of [[0, -10], [3, -11], [6, -10], [2, -8], [5, -8]]) G.rect(fx + dx, sy + dy, 2, 2, c).px(fx + dx + 1, sy + dy + 1, c === WHITE ? C[2] : c === PINK ? RED : LIT[3]);
      }
    }
  }
}

/** シャッター(板1枚ごとに上が光、下が影)。いちばん下に取っ手 */
function shutter(G: Wrap, x: number, w: number, h: number): void {
  const y = SHOP_TOP;
  for (let j = 0; j < h; j++) G.rect(x, y + j, w, 1, j % 4 === 3 ? C[4] : j % 4 === 0 ? C[2] : C[3]);
  G.tone(x, y, w, 3, SHADE).tone(x + w - 6, y, 6, h, SHADE);
  G.rect(x, y + h - 2, w, 1, C[1]).rect(x, y + h - 1, w, 1, C[5]);
  if (h < SHOP_BOTTOM - y) G.rect(x, y + h, w, 1, C[6]).tone(x, y + h + 1, w, 3, SHADE);
  G.rect(x + (w >> 1) - 5, y + h - 5, 10, 2, C[5]).rect(x + (w >> 1) - 5, y + h - 5, 10, 1, C[0]);
}

export function drawWall(): PixelGrid {
  const W = 648, H = 130;
  const G = new Wrap(W, H);
  // 店の上の壁(大きな石の板。目地の右と下に光)
  G.rect(0, 65, W, 59, C[2]);
  for (let x = 27; x < W; x += 54) G.rect(x, 65, 1, 17, C[4]).rect(x + 1, 65, 1, 17, C[1]);
  G.rect(0, 80, W, 1, C[4]);

  SHOPS.forEach((kind, k) => {
    const x0 = k * SHOP_W, x = x0 + 10, w = SHOP_W - 20;
    const sh = SHUTTER_H[kind] ?? 0;
    // 店の口
    if (kind !== 'jewel') { room(G, x, w); goods(G, x, w, kind); }
    if (sh) shutter(G, x, w, sh);
    if (kind === 'jewel') {
      // 閉まった店:はり紙(絵だけ)と、下のすき間
      G.tone(x + 37, 98, 16, 13, SHADE).rect(x + 36, 96, 15, 13, C[0]).rect(x + 36, 96, 15, 1, WHITE).disc(x + 43, 101, 3, 3, PURPLE).disc(x + 44, 100, 2.2, 2.2, C[0]).rect(x + 39, 106, 9, 1, C[3]);
    } else if (!sh) {
      // ガラスに映る光(ななめの帯を1組だけ)と、扉のさかい
      for (const [gx, gw] of [[x + 20, 5], [x + 28, 2]]) for (let j = 0; j < 30; j++) for (let i = 0; i < gw; i++) {
        const px = gx + i + 12 - Math.round(j * 0.5), py = SHOP_TOP + 6 + j, c = G.get(px, py);
        if (c === LIT[2]) G.px(px, py, LIT[1]);
      }
      G.rect(x + 44, SHOP_TOP, 1, 42, C[4]);
    }
    // 口のわく(金属)と、上のまぐさ
    G.outlineRect(x, SHOP_TOP, w, 43, C[5]);
    G.rect(x - 3, SHOP_TOP - 2, w + 6, 2, C[1]).rect(x - 3, SHOP_TOP - 2, w + 6, 1, C[0]).rect(x - 3, SHOP_TOP, w + 6, 1, C[5]);
    G.rect(x - 3, SHOP_TOP, 2, 42, C[3]).rect(x - 3, SHOP_TOP, 1, 42, C[1]).rect(x + w + 1, SHOP_TOP, 2, 42, C[3]);
    signBoard(G, x + 6, w - 12, kind);
  });

  // 店と店のあいだの柱(左の角に光、右に影)と、植えこみ
  for (let k = 0; k < SHOPS.length; k++) {
    const x = k * SHOP_W;
    G.rect(x - 6, 65, 12, 59, C[2]).rect(x - 6, 65, 3, 59, C[1]).rect(x - 6, 65, 1, 59, C[0]).rect(x + 3, 65, 3, 59, C[3]).rect(x - 7, 65, 1, 59, C[5]).rect(x + 6, 65, 1, 59, C[5]);
    for (const y of [84, 104]) G.rect(x - 6, y, 12, 1, C[4]).rect(x - 6, y + 1, 9, 1, C[0]);
    // 柱の小さな灯り
    G.rect(x - 2, 88, 4, 6, LIT[0]).rect(x - 2, 93, 4, 1, LIT[2]).outlineRect(x - 2, 88, 4, 6, C[5]);
    // はち
    palm(G, x, 111, 11);
    G.poly([[x - 6, 112], [x + 7, 112], [x + 5, 124], [x - 4, 124]], LIT[3]).rect(x - 7, 111, 14, 3, LIT[3]).rect(x - 7, 111, 14, 1, LIT[2]).rect(x - 7, 114, 14, 1, LIT[4]).rect(x - 4, 115, 2, 8, LIT[2]).rect(x + 2, 115, 3, 9, LIT[4]);
  }

  // 2階の床のへり。下に影、天井のあかりと、壁へさす光
  G.rect(0, 54, W, 7, C[1]).rect(0, 54, W, 1, C[0]).rect(0, 58, W, 1, LIT[1]).rect(0, 59, W, 2, C[3]);
  G.rect(0, 61, W, 4, C[5]).tone(0, 65, W, 2, SHADE);
  for (let x = 18; x < W; x += 36) {
    G.tone(x - 14, 65, 29, 14, LAMP, (px, py) => Math.abs(px - x) < 5 + (py - 65) * 0.6);
    G.rect(x - 3, 62, 7, 2, LIT[0]).rect(x - 2, 64, 5, 1, LIT[1]);
  }
  // 2階のガラスの手すり。1枚ごとに、左上からななめの映りこみ
  G.rect(0, 45, W, 9, GLASS[2]).rect(0, 52, W, 2, GLASS[1]);
  for (let x = 0; x < W; x += 27) {
    G.poly([[x + 6, 45], [x + 13, 45], [x + 6, 54], [x - 1, 54]], GLASS[1]).line(x + 17, 45, x + 10, 53, GLASS[0]);
    G.rect(x, 45, 2, 9, C[1]).rect(x, 45, 1, 9, C[0]).rect(x + 2, 46, 1, 8, C[5]);
  }
  G.rect(0, 43, W, 2, C[1]).rect(0, 43, W, 1, WHITE).rect(0, 42, W, 1, C[5]).rect(0, 45, W, 1, C[5]);

  // 吹き抜けにつるした物:丸い灯りの房と、季節の飾りの長い布(絵だけ)
  for (const x of [54, 270, 486]) {
    for (const [dx, len, r] of [[-9, 21, 3], [0, 30, 4], [9, 15, 3]]) {
      G.rect(x + dx, 0, 1, len, C[5]);
      G.disc(x + dx, len + r, r + 1, r + 1, C[5]).disc(x + dx, len + r, r, r, LIT[1]).disc(x + dx - 1, len + r - 1, r * 0.5, r * 0.5, WHITE);
      G.rect(x + dx - 1, len + r * 2, 3, 1, LIT[2]);
    }
  }
  [162, 378, 594].forEach((x, k) => {
    const c = [PINK, PURPLE, BLUE][k], d = [RED, NIGHT[2], NIGHT[2]][k];
    G.rect(x - 6, 0, 1, 5, C[5]).rect(x + 5, 0, 1, 5, C[5]).rect(x - 9, 4, 18, 2, C[1]).rect(x - 9, 4, 18, 1, C[0]);
    G.rect(x - 8, 6, 16, 27, c).rect(x + 4, 6, 4, 27, d).rect(x - 8, 6, 16, 1, d);
    for (let i = 0; i < 16; i++) { const y = 33 + Math.min(i, 15 - i) - 4; G.rect(x - 8 + i, 33, 1, Math.max(0, y - 29), i > 11 ? d : c); }
    // 星と月と雪の印
    if (k === 0) stamp(G, x - 5, 13, ['....0....', '...000...', '000000000', '.0000000.', '..00000..', '.000.000.', '.0.....0.'], [LIT[0]]);
    else if (k === 1) G.disc(x - 1, 17, 5, 5, LIT[1]).disc(x + 1, 15, 4, 4, c);
    else stamp(G, x - 5, 13, ['...0.0...', '....0....', '0...0...0', '.0.000.0.', '..00000..', '.0.000.0.', '0...0...0', '....0....', '...0.0...'], [WHITE]);
  });
  // 手すりからたれる緑
  for (const x of [108, 324, 540]) {
    G.rect(x - 14, 53, 28, 4, C[4]).rect(x - 14, 53, 28, 1, C[3]).rect(x - 14, 57, 28, 1, C[6]);
    for (let i = 0; i < 26; i += 2) {
      const len = 3 + Math.floor(hash(i, x, 5) * 8);
      G.rect(x - 13 + i, 50 - Math.floor(hash(i, x, 6) * 3), 3, 4, LEAF[i % 4 === 0 ? 0 : 1]).rect(x - 13 + i, 54, 2, len, LEAF[i % 3 === 0 ? 2 : 1]).px(x - 13 + i, 54 + len, LEAF[0]);
    }
  }
  // 壁のすそ(床に隠れる)
  G.rect(0, SHOP_BOTTOM, W, 6, OUTLINE);
  return G.g;
}

// =====================================================================
// 床 648×90(y=124〜214に置く)。みがいた大きなタイル、店の明かりの映りこみ
// =====================================================================
export function drawGround(): PixelGrid {
  const W = 648, H = 90;
  const G = new Wrap(W, H);
  G.rect(0, 0, W, 5, OUTLINE);
  // 石の床。奥と手前に濃い石の帯をめぐらせ、あいだは1色の大きなタイル
  G.rect(0, 5, W, H - 5, FLOOR[1]);
  G.rect(0, 5, W, 2, FLOOR[3]).rect(0, 11, W, 5, FLOOR[2]).rect(0, 10, W, 1, FLOOR[0]).rect(0, 16, W, 1, FLOOR[0]);
  // 目地(手前へななめに広がる。右どなりに光)。横の目地は手前ほど間を広く
  const rows = [17, 27, 40, 56, 75];
  const slant = (x: number, y: number) => x - Math.round((y - 5) * 0.28);
  for (let y = 17; y < H; y++) {
    const r = rows.filter((v) => v <= y).length;
    for (let x = (r % 2) * 27; x < W; x += 54) G.px(slant(x, y), y, FLOOR[2]).px(slant(x, y) + 1, y, FLOOR[0]);
  }
  for (const y of rows.slice(1)) G.rect(0, y, W, 1, FLOOR[2]).streak(y + 1, 1, FLOOR[0], y, 40);
  // 店の明かりの映りこみ:横長の筆あとを、奥はつめて、手前へ行くほど短くまばらに
  SHOPS.forEach((kind, k) => {
    if (kind === 'jewel') return;
    const cx = k * SHOP_W + 54;
    for (let y = 6; y < 58; y++) {
      const t = (y - 6) / 52;
      if (t > 0.16 && y % 2 === 1) continue;
      if (t > 0.5 && y % 4 !== 0) continue;
      const half = Math.round((42 - t * 30) * (0.82 + hash(y, k, 27) * 0.3)), c = t < 0.22 ? GLEAM[0] : t < 0.5 ? GLEAM[1] : FLOOR[0];
      const at = slant(cx, y) + Math.round((hash(y, k, 28) - 0.5) * 8);
      for (let i = -half; i <= half; i++) {
        const px = at + i, b = G.get(px, y);
        if (b === FLOOR[2] && y > 16) continue;
        G.px(px, y, b === FLOOR[3] || b === FLOOR[2] ? FLOOR[1] : c);
      }
    }
  });
  // 天井のあかりの点の映りこみ
  for (let x = 18; x < W; x += 36) G.rect(slant(x, 20) - 2, 20, 5, 1, LIT[0]).rect(slant(x, 22) - 1, 22, 3, 1, FLOOR[0]);
  // 手前のふち:人の足もとを引きしめる暗い帯
  G.streak(80, 6, FLOOR[2], 91, 60).rect(0, 86, W, 4, FLOOR[2]);
  return G.g;
}
