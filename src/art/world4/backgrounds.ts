// 夜の高層ビルの背景。
//   奥の絵は階ごとに4枚(bg_tower1_far〜bg_tower4_far)。窓の外の街は、上の階ほど小さく遠くなる。
//   壁と床は「ふつうの階」(bg_tower_wall、bg_tower_ground)と「パーティ会場」(bg_party_wall、bg_party_ground)の2組。
//   ふつうの階の壁は天井と柱だけで、柱のあいだは透明(お店やオフィスの中は奥の絵で見せる)。
//   エレベーターの中は bg_lift(後ろのガラスは透明)と、その向こうを縦に流す夜景 bg_lift_view。
// どれも左右の端がつながる(x は幅で折り返して描く)。bg_lift_view は上下もつながる。bg_lift だけは1枚で、つながらない。
// 色は「奥の絵1枚と、それに組む壁と床で45色まで」。文字は描かない。
// 色のまとまり:ふつうの階は青い石と白い明かり、パーティ会場は赤い布と金と濃い木。
import { md, OUTLINE, PixelGrid } from '../lib';
import { type Swap, type TowerInk, Wrap, hash, tower } from '../world/wrap';

// ---------- 色(どの組でも共通) ----------
const NIGHT = [md(0, 0, 1), md(1, 1, 2), md(1, 1, 3), md(2, 2, 4)];
const WHITE = md(7, 7, 7), STAR_D = md(4, 4, 6);
/** 建物(明るい → 暗い)。C[5] は NIGHT[1] と同じ */
const C = [md(6, 6, 6), md(5, 5, 6), md(4, 4, 5), md(3, 3, 4), md(2, 2, 3), md(1, 1, 2)];
/** 明かり */
const LIT = [md(7, 7, 6), md(7, 6, 4), md(6, 5, 3), md(4, 3, 2)];
const WOOD = [md(6, 4, 2), md(5, 3, 1), md(4, 2, 1), md(2, 1, 0)];
/** みがいた石の床(明るい → 暗い)。黒いスーツの人も白い服の人も浮いて見える、中くらいの明るさ */
const SLAB = [md(6, 6, 6), md(5, 5, 5), md(4, 4, 4), md(3, 3, 4)];
/** 青い色ガラス(手すり、案内板、画面) */
const STONE = [md(5, 6, 6), md(4, 5, 6), md(3, 4, 5), md(2, 3, 4)];
const GOLD = [md(7, 7, 3), md(7, 5, 1), md(5, 3, 0)];
const LEAF = [md(3, 5, 2), md(2, 4, 1), md(1, 2, 1)];

/** ガラスに映る光(夜の色を1段明るくする) */
const REFLECT: Swap = { [NIGHT[0]]: NIGHT[1], [NIGHT[1]]: NIGHT[2], [NIGHT[2]]: NIGHT[3], [C[4]]: C[3] };
const SHADE: Swap = { [C[0]]: C[1], [C[1]]: C[2], [C[2]]: C[3], [C[3]]: C[4], [C[4]]: C[5], [WOOD[0]]: WOOD[1], [WOOD[1]]: WOOD[2], [WOOD[2]]: WOOD[3], [LIT[1]]: LIT[2], [LIT[2]]: LIT[3] };

/** 夜空(上から暗い → 少し明るい)と星。境目は横長の筆あと */
function nightSky(G: Wrap, y0: number, y1: number, seed: number, stars: number): void {
  const h = y1 - y0, a = y0 + Math.floor(h * 0.42), b = y0 + Math.floor(h * 0.74);
  G.rect(0, y0, G.w, h, NIGHT[0]).streak(a - 6, 6, NIGHT[1], seed, 34).rect(0, a, G.w, y1 - a, NIGHT[1]).streak(b - 5, 5, NIGHT[2], seed + 3, 34).rect(0, b, G.w, y1 - b, NIGHT[2]);
  for (let i = 0; i < stars; i++) G.px(Math.floor(hash(i, 1, seed) * G.w), y0 + Math.floor(hash(i, 2, seed) ** 1.3 * h * 0.6), i % 5 === 0 ? WHITE : STAR_D);
}

/** ガラスの映りこみ(左下から右上への、太い帯と細い帯) */
function glare(G: Wrap, x: number, y0: number, y1: number): void {
  G.tone(x, y0, 40, y1 - y0, REFLECT, (px, py) => { const d = px - x - Math.round((y1 - py) * 0.45); return (d >= 0 && d < 7) || (d >= 10 && d < 12); });
}

/** 葉のしげみ(上が明るく、下が暗い) */
function bush(G: Wrap, x: number, y: number, w: number, h: number, seed: number): void {
  for (let i = 0; i < w; i += 3) {
    const top = y + Math.round(hash(i, 1, seed) * h * 0.55);
    G.rect(x + i, top + 2, 4, y + h - top - 2, LEAF[2]).rect(x + i, top + 1, 3, 3, LEAF[1]).rect(x + i, top, 2, 2, LEAF[0]);
    if (hash(i, 2, seed) > 0.5) G.rect(x + i + 1, top + 5, 2, 2, LEAF[1]);
  }
}

/** つり下げのあかり(金属のかさ) */
function pendant(G: Wrap, x: number, top: number, len: number): void {
  G.rect(x, top, 1, len, C[4]);
  const y = top + len;
  G.rect(x - 2, y, 5, 1, GOLD[2]).rect(x - 4, y + 1, 9, 2, GOLD[2]).rect(x - 3, y + 1, 3, 1, GOLD[1]).rect(x - 5, y + 3, 11, 1, OUTLINE);
  G.rect(x - 4, y + 4, 9, 1, WHITE).rect(x - 3, y + 5, 7, 1, LIT[1]);
}

/** 奥の絵の下(床に隠れるところ)と天井(壁の天井に隠れるところ)をうめる */
function fillHidden(G: Wrap, floor: string): void {
  G.rect(0, 0, G.w, 10, C[4]).rect(0, 122, G.w, 2, OUTLINE).rect(0, 124, G.w, G.h - 124, floor);
}

// =====================================================================
// 1階 ロビーとお店:左はガラスの壁の向こうのすぐ前の街、右は受付の木の壁とカフェ
// =====================================================================
const AWN_O = md(7, 4, 1);

export function drawTower1Far(): PixelGrid {
  const W = 216, H = 214, R = 118;
  const G = new Wrap(W, H);
  // --- ガラスの外:夜空、ビル、向かいの店、街灯のある歩道 ---
  nightSky(G, 8, 96, 11, 26);
  const farT: TowerInk = { face: NIGHT[2], side: NIGHT[1], edge: NIGHT[3], lit: [LIT[3], LIT[2]] };
  for (const [x, t, w] of [[-4, 44, 18], [26, 30, 15], [54, 40, 20], [92, 26, 16]] as const) tower(G, x, t, w, 100, farT, { seed: x + 9, on: 0.5, win: [1, 1] });
  const nearT: TowerInk = { face: C[4], side: C[5], edge: C[3], off: C[5], lit: [LIT[2], LIT[1]] };
  for (const [x, t, w] of [[4, 56, 28], [40, 18, 24], [72, 60, 26], [98, 46, 26]] as const) tower(G, x, t, w, 104, nearT, { seed: x + 3, on: 0.5, cell: [5, 7], win: [3, 4], side: 5 });
  // 向かいの店の並び(明るい窓と、色のひさし)
  G.rect(0, 92, R, 20, C[5]);
  for (const [x, w, c] of [[2, 24, AWN_O], [30, 30, C[2]], [64, 22, LEAF[1]], [90, 26, AWN_O]] as const) {
    G.rect(x, 97, w, 12, LIT[2]).rect(x, 97, w, 2, LIT[1]).rect(x, 94, w, 3, c).rect(x, 94, w, 1, LIT[0]).rect(x + (w >> 1), 97, 1, 12, C[5]).rect(x + 3, 103, 5, 6, LIT[3]).rect(x + w - 8, 102, 4, 7, LIT[3]);
  }
  // 歩道と車道、車の影、街灯
  G.rect(0, 109, R, 13, C[4]).rect(0, 109, R, 1, C[3]).rect(0, 114, R, 1, C[2]).rect(0, 115, R, 7, C[5]);
  G.rect(8, 107, 26, 6, NIGHT[1]).rect(13, 103, 15, 4, NIGHT[1]).rect(14, 104, 12, 2, C[3]).rect(8, 107, 26, 1, C[2]).rect(33, 109, 2, 2, LIT[0]).rect(8, 109, 1, 2, AWN_O).rect(11, 112, 4, 3, OUTLINE).rect(27, 112, 4, 3, OUTLINE);
  G.rect(88, 72, 2, 42, OUTLINE).rect(88, 72, 1, 42, C[3]).rect(84, 70, 10, 2, OUTLINE).rect(85, 72, 8, 2, LIT[0]);
  // ガラスの映りこみと、わく(太い縦と細い横)
  glare(G, 2, 12, 112); glare(G, 78, 12, 112);
  for (const x of [0, 29, 88]) G.rect(x, 8, 3, 114, C[3]).rect(x, 8, 1, 114, C[1]).rect(x + 2, 8, 1, 114, C[4]);
  G.rect(0, 52, R, 2, C[3]).rect(0, 52, R, 1, C[1]);
  // 回転扉:丸い天板と、まん中の軸、左右の丸いガラス
  G.rect(34, 66, 50, 6, C[2]).rect(34, 66, 50, 1, C[0]).rect(34, 71, 50, 1, C[4]).rect(36, 72, 46, 2, LIT[1]).rect(35, 72, 48, 1, OUTLINE);
  for (const x of [35, 81]) G.rect(x, 72, 2, 50, C[2]).rect(x, 72, 1, 50, C[0]);
  G.rect(58, 73, 2, 49, C[2]).rect(58, 73, 1, 49, C[0]).rect(46, 73, 1, 49, C[3]).rect(70, 73, 1, 49, C[3]);
  G.rect(49, 95, 7, 1, GOLD[1]).rect(62, 95, 6, 1, GOLD[1]);
  bush(G, 4, 111, 24, 11, 44); bush(G, 92, 111, 24, 11, 45);

  // --- 右上:中2階。明るい部屋の並びと、ガラスの手すり ---
  G.rect(R, 8, W - R, 48, C[3]).rect(R, 8, W - R, 3, C[4]);
  for (let x = R + 8; x < W - 8; x += 30) {
    G.rect(x, 15, 24, 26, LIT[2]).rect(x, 15, 24, 3, LIT[1]).rect(x, 32, 24, 9, LIT[3]).outlineRect(x, 15, 24, 26, C[4]).rect(x + 11, 15, 2, 26, C[4]);
    G.rect(x + 3, 22, 6, 5, C[2]).rect(x + 4, 23, 4, 3, STONE[1]).rect(x + 16, 24, 1, 9, C[4]).rect(x + 14, 21, 5, 3, LIT[0]);
  }
  G.rect(R, 38, W - R, 10, STONE[3]);
  for (let x = R + 4; x < W; x += 20) G.poly([[x + 6, 39], [x + 11, 39], [x + 4, 48], [x - 1, 48]], STONE[2]).rect(x + 14, 38, 1, 10, C[1]);
  G.rect(R, 37, W - R, 2, C[1]).rect(R, 37, W - R, 1, WHITE).rect(R, 48, W - R, 5, C[2]).rect(R, 48, W - R, 1, C[0]).rect(R, 52, W - R, 1, C[4]);

  // --- 右下:受付の木の壁。縦の板の列と、下へさす光 ---
  G.rect(R, 53, W - R, 70, WOOD[2]);
  for (let x = R; x < W; x += 7) G.rect(x, 53, 1, 70, WOOD[3]).rect(x + 1, 53, 1, 70, WOOD[1]);
  G.tone(R, 53, W - R, 4, SHADE);
  for (const x of [132, 152]) {
    G.poly([[x - 2, 56], [x + 3, 56], [x + 10, 80], [x - 9, 80]], (px, py) => ({ [WOOD[2]]: WOOD[1], [WOOD[1]]: WOOD[0] })[G.get(px, py) ?? ''] ?? null).rect(x - 2, 53, 5, 2, LIT[0]);
  }
  // 会社の印(金の輪と、ひし形。文字ではない)
  G.disc(142, 72, 9, 9, OUTLINE).disc(142, 72, 8, 8, GOLD[1]).disc(142, 72, 5.5, 5.5, WOOD[3]).poly([[142, 67], [147, 72], [142, 78], [138, 72]], GOLD[0]).rect(136, 66, 3, 1, GOLD[0]);
  // カウンター:石の天板、木の腰板、金の線。上に電灯と画面
  G.rect(124, 96, 44, 4, C[1]).rect(124, 96, 44, 1, WHITE).rect(124, 99, 44, 1, C[3]).outlineRect(124, 96, 44, 27).rect(126, 100, 40, 23, C[2]).rect(126, 100, 40, 2, C[3]).rect(126, 108, 40, 1, GOLD[1]).rect(126, 109, 40, 1, GOLD[2]);
  G.poly([[128, 100], [136, 100], [128, 122]], C[1]);
  G.rect(130, 87, 10, 7, OUTLINE).rect(131, 88, 8, 5, STONE[3]).rect(134, 94, 2, 2, OUTLINE).rect(156, 90, 1, 6, GOLD[2]).rect(153, 86, 7, 4, GOLD[1]).rect(153, 86, 7, 1, GOLD[0]).rect(154, 90, 5, 1, LIT[0]);
  // --- カフェ:しまのひさし、明るい店の中、棚のカップ、機械、ケース ---
  const cx = 174;
  G.rect(cx, 74, W - cx, 48, LIT[2]).rect(cx, 74, W - cx, 8, LIT[1]);
  G.rect(cx + 2, 88, 36, 1, WOOD[2]).rect(cx + 2, 97, 18, 1, WOOD[2]);
  for (let i = 0; i < 6; i++) G.rect(cx + 4 + i * 6, 85, 4, 3, i % 2 ? WHITE : AWN_O).px(cx + 8 + i * 6, 86, C[2]);
  for (let i = 0; i < 3; i++) G.rect(cx + 4 + i * 6, 93, 3, 4, [WOOD[2], LEAF[1], WOOD[3]][i]).rect(cx + 4 + i * 6, 93, 3, 1, LIT[0]);
  G.rect(cx + 22, 94, 15, 12, C[2]).rect(cx + 22, 94, 15, 2, C[0]).rect(cx + 24, 98, 11, 4, OUTLINE).rect(cx + 26, 99, 2, 3, WHITE).rect(cx + 34, 104, 2, 1, AWN_O).outlineRect(cx + 22, 94, 15, 12);
  G.rect(cx, 105, W - cx, 17, WOOD[1]).rect(cx, 105, W - cx, 2, WOOD[0]).rect(cx, 107, W - cx, 1, WOOD[3]);
  for (let x = cx + 8; x < W; x += 11) G.rect(x, 108, 1, 14, WOOD[2]);
  G.rect(cx + 3, 97, 14, 8, C[1]).rect(cx + 4, 98, 12, 6, LIT[1]).rect(cx + 5, 101, 3, 3, WOOD[1]).rect(cx + 10, 100, 4, 4, WOOD[2]).rect(cx + 3, 97, 14, 1, WHITE);
  for (let x = cx - 2; x < W; x++) { const o = Math.floor((x - cx + 2) / 5) % 2 === 0, k = (x - cx + 2) % 5; G.rect(x, 66, 1, 9 + (k > 0 && k < 4 ? 2 : 0), o ? AWN_O : WHITE).rect(x, 72, 1, 3, o ? WOOD[1] : C[1]); }
  G.rect(cx - 2, 65, W - cx + 2, 1, OUTLINE).tone(cx, 77, W - cx, 3, SHADE).rect(cx - 1, 77, 1, 45, OUTLINE);
  // 仕切りの柱(左はしのわくとつながる)
  G.rect(R - 2, 8, 6, 114, C[2]).rect(R - 2, 8, 1, 114, C[0]).rect(R + 2, 8, 2, 114, C[3]).rect(R + 4, 8, 1, 114, OUTLINE);
  pendant(G, 184, 53, 5); pendant(G, 204, 53, 5);
  fillHidden(G, SLAB[2]);
  return G.g;
}

// =====================================================================
// 18階 オフィス:大きな窓のすぐ外に、明かりのついた近くのビル。窓の下に机とパソコンの並び
// =====================================================================
/** 窓のすぐ外の大きなビル。階ごとの横の帯と、ならんだ窓。明かりの色と、ブラインドの下がり方を変える */
function nearFacade(G: Wrap, x0: number, w: number, y0: number, y1: number, seed: number, far: boolean): void {
  const face = far ? C[5] : C[4], rib = far ? C[4] : C[3], side = 8;
  G.rect(x0, y0, w, y1 - y0, face).rect(x0 + w - side, y0, side, y1 - y0, C[5]).rect(x0, y0, w, 2, rib).rect(x0, y0, 1, y1 - y0, rib);
  const n = Math.floor((w - side - 3) / 6);
  for (let f = 0; y0 + 5 + f * 8 + 5 < y1 + 5; f++) {
    const y = y0 + 5 + f * 8, start = Math.floor(hash(f, 1, seed) * n), len = Math.floor(hash(f, 2, seed) * (n + 1));
    G.rect(x0 + 1, y + 6, w - side - 1, 1, rib);
    for (let i = 0; i < n; i++) {
      const x = x0 + 3 + i * 6, on = (i >= start && i < start + len) || hash(i, f, seed + 9) > 0.86;
      G.rect(x, y, 5, 5, on ? (f % 3 === 1 ? LIT[1] : LIT[2]) : NIGHT[1]);
      if (on) { if (hash(i, f, seed + 4) > 0.55) G.rect(x, y, 5, 2, LIT[3]); else G.rect(x, y + 4, 5, 1, LIT[3]); if (hash(i, f, seed + 5) > 0.75) G.rect(x + 2, y + 2, 1, 3, LIT[3]); } else G.px(x, y, NIGHT[2]);
    }
  }
}

export function drawTower2Far(): PixelGrid {
  const W = 216, H = 214, SILL = 86;
  const G = new Wrap(W, H);
  nightSky(G, 8, SILL, 21, 26);
  const farT: TowerInk = { face: NIGHT[2], side: NIGHT[1], edge: NIGHT[3], lit: [LIT[3], LIT[2]] };
  for (const [x, t, w] of [[60, 50, 16], [74, 40, 14], [90, 56, 18], [140, 46, 16], [152, 58, 14], [206, 44, 16]] as const) tower(G, x, t, w, SILL, farT, { seed: x + 9, on: 0.55, win: [1, 1] });
  nearFacade(G, 96, 44, 36, SILL, 5, true);
  nearFacade(G, 8, 60, 22, SILL, 3, false);
  nearFacade(G, 162, 50, 17, SILL, 7, false);
  G.rect(116, 26, 1, 10, C[4]).px(116, 25, AWN_O);
  glare(G, 4, 20, SILL); glare(G, 86, 20, SILL); glare(G, 140, 20, SILL);
  // 窓のわく(54ドットおきに太く、あいだは細く)と、上に巻きあげたブラインド
  for (let x = 0; x < W; x += 54) G.rect(x, 10, 4, SILL - 10, C[2]).rect(x, 10, 1, SILL - 10, C[0]).rect(x + 3, 10, 1, SILL - 10, C[4]).rect(x + 28, 10, 2, SILL - 10, C[3]).rect(x + 28, 10, 1, SILL - 10, C[1]);
  for (let k = 0; k < 4; k++) {
    const h = [5, 13, 5, 8][k];
    for (let j = 0; j < h; j++) G.rect(k * 54 + 4, 10 + j, 50, 1, j % 2 ? C[3] : C[1]);
    G.rect(k * 54 + 4, 10 + h, 50, 1, C[4]).rect(k * 54 + 48, 11 + h, 1, 14, C[2]);
  }
  // 窓台と、下の壁(空調の細い口)
  G.rect(0, SILL, W, 4, C[1]).rect(0, SILL, W, 1, WHITE).rect(0, SILL + 3, W, 1, C[3]).rect(0, SILL + 4, W, 32, C[3]).rect(0, SILL + 4, W, 2, C[4]);
  // 机の島。54ドットごとに、画面の数や置いてある物を変える
  for (let k = 0; k < 4; k++) {
    const x = k * 54 + 6;
    // 机の上の低いついたて(布)と、その影
    G.rect(x - 3, 96, 48, 12, STONE[3]).rect(x - 3, 96, 48, 1, STONE[1]).rect(x - 3, 97, 1, 11, STONE[2]);
    // 画面(青い光が天板に映る)
    const mon = (mx: number, w: number, on: boolean) => {
      G.rect(mx, 95, w, 10, OUTLINE).rect(mx + 1, 96, w - 2, 8, on ? STONE[2] : C[5]);
      if (on) G.rect(mx + 1, 96, w - 2, 2, STONE[0]).rect(mx + 2, 99, w - 6, 1, WHITE).rect(mx + 2, 101, w - 8, 1, STONE[0]); else G.line(mx + 2, 102, mx + 5, 97, C[4]);
      G.rect(mx + (w >> 1) - 1, 105, 3, 3, C[4]).rect(mx + 2, 108, w - 4, 1, on ? STONE[1] : C[2]);
    };
    if (k === 1) { mon(x + 1, 14, true); mon(x + 16, 14, true); } else if (k === 3) mon(x + 4, 15, false); else mon(x + 2, 15, true);
    // 書類の山、電灯、カップ、鉢
    if (k === 0) G.rect(x + 28, 102, 9, 6, WHITE).rect(x + 28, 104, 9, 1, C[2]).rect(x + 29, 100, 8, 2, C[1]).rect(x + 28, 107, 9, 1, C[2]);
    if (k === 1) G.rect(x + 36, 103, 4, 5, AWN_O).px(x + 40, 105, AWN_O).rect(x + 36, 103, 1, 5, LIT[1]);
    if (k === 2) { G.rect(x + 34, 100, 1, 8, C[5]).line(x + 34, 100, x + 29, 97, C[5]).rect(x + 26, 96, 5, 2, LEAF[1]).rect(x + 26, 98, 5, 1, LIT[0]).rect(x + 22, 107, 12, 1, LIT[1]); }
    if (k === 3) { bush(G, x + 27, 94, 9, 10, 8); G.rect(x + 29, 103, 6, 5, WHITE).rect(x + 33, 103, 2, 5, C[2]); }
    // 天板と引き出し、いす
    G.rect(x - 4, 108, 50, 3, C[1]).rect(x - 4, 108, 50, 1, C[0]).rect(x - 4, 111, 50, 1, OUTLINE).rect(x - 3, 112, 12, 10, C[2]).rect(x - 3, 116, 12, 1, C[4]).rect(x + 1, 114, 4, 1, C[0]).rect(x + 43, 112, 2, 10, C[4]);
    G.rect(x + 17, 102, 13, 13, C[5]).rect(x + 17, 102, 13, 1, C[3]).rect(x + 17, 102, 1, 13, C[4]).rect(x + 22, 115, 3, 7, OUTLINE);
  }
  fillHidden(G, SLAB[2]);
  return G.g;
}

// =====================================================================
// 35階 レストラン街:左は大きな窓の向こうの遠い夜景、右はレストランの入り口
// =====================================================================
const AWNING = [md(6, 1, 2), md(4, 0, 1)];

export function drawTower3Far(): PixelGrid {
  const W = 216, H = 214, R = 104;
  const G = new Wrap(W, H);
  // --- 左:遠い夜景。街は窓の下の方に低くならぶ ---
  nightSky(G, 8, 104, 31, 34);
  G.streak(66, 6, NIGHT[3], 77, 20, 0, R).rect(0, 72, R, 32, NIGHT[3]);
  const farT: TowerInk = { face: NIGHT[2], side: NIGHT[1], edge: NIGHT[3], lit: [LIT[3], LIT[2]] };
  for (const [x, t, w] of [[0, 70, 9], [12, 64, 8], [24, 71, 12], [40, 58, 8], [52, 68, 10], [66, 62, 9], [80, 70, 12], [94, 66, 9]] as const) tower(G, x, t, w, 104, farT, { seed: x + 9, on: 0.6, cell: [2, 3], win: [1, 1], side: 2 });
  const nearT: TowerInk = { face: C[5], side: NIGHT[0], edge: C[4], lit: [LIT[2], LIT[1]] };
  for (const [x, t, w] of [[-3, 84, 12], [11, 80, 10], [24, 87, 14], [40, 79, 11], [54, 86, 13], [70, 82, 11], [84, 88, 12], [95, 81, 10]] as const) tower(G, x, t, w, 104, nearT, { seed: x + 5, on: 0.7, cell: [3, 3], win: [1, 1], side: 3 });
  glare(G, 0, 14, 104); glare(G, 54, 14, 104);
  for (const x of [0, 34, 68]) G.rect(x, 10, 3, 94, C[3]).rect(x, 10, 1, 94, C[1]).rect(x + 2, 10, 1, 94, C[4]);
  G.rect(0, 10, R, 2, C[3]).rect(0, 12, R, 1, C[4]);
  // 窓の下の木の台と植えこみ、長いす
  G.rect(0, 104, R, 18, WOOD[2]).rect(0, 104, R, 2, WOOD[0]).rect(0, 106, R, 1, WOOD[3]);
  for (let x = 10; x < R; x += 24) G.rect(x, 108, 20, 12, WOOD[1]).rect(x, 108, 20, 1, WOOD[0]).rect(x, 119, 20, 1, WOOD[3]).rect(x + 19, 109, 1, 10, WOOD[2]);
  bush(G, 4, 95, 28, 9, 6); bush(G, 72, 95, 28, 9, 7);

  // --- 右:レストラン。木の壁(上は暗く)、看板、ひさし、ガラスごしの店の中 ---
  G.rect(R, 10, W - R, 112, WOOD[2]);
  for (let x = R + 4; x < W; x += 9) G.rect(x, 10, 1, 112, WOOD[3]).rect(x + 1, 10, 1, 112, WOOD[1]);
  G.tone(R, 10, W - R, 10, SHADE);
  // 看板:濃い板に金のふち。皿とフォークとナイフの絵
  G.rect(130, 15, 60, 17, WOOD[3]).outlineRect(130, 15, 60, 17, GOLD[1]).outlineRect(129, 14, 62, 19, GOLD[2]).rect(129, 14, 62, 1, GOLD[0]);
  G.disc(160, 23, 7, 7, C[0]).disc(160, 23, 6, 6, WHITE).disc(160, 23, 3.5, 3.5, C[1]);
  G.rect(147, 18, 1, 11, GOLD[1]).rect(145, 18, 1, 4, GOLD[1]).rect(149, 18, 1, 4, GOLD[1]).rect(145, 22, 5, 1, GOLD[1]).rect(172, 18, 3, 6, GOLD[1]).rect(172, 18, 1, 11, GOLD[1]).rect(173, 18, 1, 6, GOLD[0]);
  for (const sx of [136, 180]) G.rect(sx, 22, 5, 1, GOLD[2]).rect(sx, 25, 5, 1, GOLD[2]);
  // 店の中:奥の壁、ワインの棚、テーブルと灯り
  const ix = 116, iw = 88, iy = 48, ib = 112;
  G.rect(ix, iy, iw, ib - iy, LIT[2]).rect(ix, iy, iw, 4, LIT[1]).rect(ix, 94, iw, ib - 94, LIT[3]).rect(ix, 93, iw, 1, WOOD[2]);
  G.rect(ix + 4, 54, 34, 22, WOOD[2]).outlineRect(ix + 4, 54, 34, 22, WOOD[3]);
  for (let r = 0; r < 3; r++) {
    G.rect(ix + 4, 60 + r * 7, 34, 1, WOOD[0]);
    for (let i = 0; i < 8; i++) { const c = [AWNING[1], LEAF[2], AWNING[0]][(i + r) % 3]; G.rect(ix + 6 + i * 4, 56 + r * 7, 2, 4, c).px(ix + 6 + i * 4, 55 + r * 7, c).px(ix + 6 + i * 4, 57 + r * 7, LIT[1]); }
  }
  // 絵の額と、つり下がる灯り
  G.rect(ix + 54, 57, 22, 14, GOLD[2]).rect(ix + 55, 58, 20, 12, NIGHT[3]).rect(ix + 55, 65, 20, 5, LEAF[1]).disc(ix + 69, 62, 2, 2, LIT[0]).rect(ix + 54, 57, 22, 1, GOLD[1]);
  for (const x of [ix + 14, ix + 66]) {
    // 白いクロスのテーブル、ろうそく、グラス、いす
    for (const s of [-1, 1]) G.rect(x + 5 + s * 13 - 2, 84, 5, 24, WOOD[2]).rect(x + 5 + s * 13 - 2, 84, 5, 1, WOOD[0]).rect(x + 5 + s * 13 - 1, 87, 3, 7, AWNING[1]);
    G.poly([[x - 5, 95], [x + 17, 95], [x + 19, 109], [x - 7, 109]], C[1]).rect(x - 5, 93, 22, 2, WHITE).rect(x - 3, 97, 1, 11, C[2]).rect(x + 6, 97, 1, 12, C[2]).rect(x + 14, 97, 1, 11, C[2]);
    G.rect(x + 5, 88, 2, 5, WHITE).rect(x + 5, 86, 2, 2, AWN_O).rect(x, 89, 3, 2, C[0]).px(x + 1, 91, C[1]).rect(x + 10, 89, 3, 2, AWNING[0]).px(x + 11, 91, C[1]);
  }
  for (const x of [ix + 20, ix + 46, ix + 72]) G.rect(x, 48, 1, 26, WOOD[3]).poly([[x - 1, 74], [x + 2, 74], [x + 5, 79], [x - 4, 79]], AWNING[0]).rect(x - 3, 79, 8, 1, WHITE);
  // ガラスのわくと入り口
  G.outlineRect(ix, iy, iw, ib - iy, WOOD[3]).outlineRect(ix - 1, iy - 1, iw + 2, ib - iy + 2, WOOD[0]).rect(ix + 43, iy, 2, ib - iy, WOOD[3]).rect(ix + 45, iy, 1, ib - iy, WOOD[0]);
  G.rect(ix - 2, ib + 2, iw + 4, 8, WOOD[1]).rect(ix - 2, ib + 2, iw + 4, 1, WOOD[0]).rect(ix - 2, ib + 9, iw + 4, 1, WOOD[3]);
  // ひさし(赤い布。ひだと、下のふちの波、落ち影)
  for (let x = 110; x < 210; x++) {
    const k = (x - 110) % 10, c = k < 1 ? AWNING[1] : AWNING[0], wave = k > 1 && k < 8 ? 2 : k === 1 || k === 8 ? 1 : 0;
    G.rect(x, 36, 1, 8, c).rect(x, 44, 1, 3 + wave, k < 1 || k > 6 ? AWNING[1] : AWNING[0]).px(x, 47 + wave, OUTLINE);
  }
  G.rect(110, 35, 100, 1, LIT[1]).rect(110, 43, 100, 1, GOLD[1]).tone(ix, 49, iw, 4, SHADE);
  // 入り口の立て板(文字は描かない)と、鉢
  G.rect(195, 95, 14, 17, WOOD[0]).rect(196, 96, 12, 15, LEAF[2]).rect(198, 98, 8, 1, C[0]).rect(198, 101, 5, 1, C[2]).rect(198, 104, 7, 1, C[2]).rect(198, 107, 4, 1, AWN_O).line(196, 112, 194, 121, WOOD[0]).line(207, 112, 210, 121, WOOD[0]).outlineRect(195, 95, 14, 17);
  bush(G, 105, 96, 12, 12, 9);
  G.rect(106, 107, 10, 14, C[2]).rect(106, 107, 10, 1, C[0]).rect(106, 107, 2, 14, C[1]).rect(113, 107, 3, 14, C[3]).outlineRect(106, 107, 10, 14);
  // 仕切りの柱
  G.rect(R - 2, 10, 4, 112, C[2]).rect(R - 2, 10, 1, 112, C[0]).rect(R + 1, 10, 1, 112, C[4]);
  fillHidden(G, WOOD[3]);
  return G.g;
}

// =====================================================================
// 最上階 パーティ会場の大きな窓の外:月と雲と星と、はるか下の小さな街(壁の窓から見える)
// 地平線は y=90。朝になると、これより上に朝焼けの空を重ねる(src/scenes/boss/sunrise.ts)ので、街はその下だけに描く
// =====================================================================
const MOON = [md(7, 7, 5), md(6, 6, 4)];

export function drawTower4Far(): PixelGrid {
  const W = 216, H = 214, HORIZON = 90;
  const G = new Wrap(W, H);
  nightSky(G, 0, HORIZON, 5, 58);
  for (const [x, y] of [[30, 30], [104, 52], [196, 24]]) G.rect(x - 1, y, 3, 1, STAR_D).rect(x, y - 1, 1, 3, STAR_D).px(x, y, WHITE);
  // 大きな月(右下に影、海の模様)
  const mx = 160, my = 31;
  G.disc(mx, my, 13, 13, NIGHT[1]).disc(mx, my, 11, 11, (x, y) => ((x - mx + 4) ** 2 + (y - my + 4) ** 2 > 118 ? MOON[1] : MOON[0]));
  G.disc(mx - 4, my - 3, 3, 2.4, MOON[1]).disc(mx + 3, my + 2, 2.2, 2, MOON[1]).disc(mx - 2, my + 6, 1.8, 1.2, MOON[1]).rect(mx + 2, my - 7, 3, 1, MOON[1]);
  // たなびく雲(上のふちが月に照らされる)
  G.rect(134, 36, 34, 1, NIGHT[2]).rect(140, 35, 16, 1, NIGHT[3]).rect(152, 39, 36, 1, NIGHT[2]).rect(162, 38, 16, 1, NIGHT[3]);
  for (const [x, y, w] of [[20, 58, 46], [40, 61, 30], [96, 70, 38], [186, 66, 34]] as const) {
    G.rect(x + 4, y, w - 12, 1, NIGHT[3]).rect(x, y + 1, w, 1, NIGHT[2]).rect(x + 6, y + 2, w - 8, 1, NIGHT[2]);
  }
  // 地平線の明るみと、遠くの街
  G.rect(0, HORIZON - 3, W, 3, NIGHT[3]).rect(0, HORIZON, W, 34, NIGHT[1]).rect(0, HORIZON, W, 1, LIT[3]);
  // 街は、奥の低い列から手前の高い列へ重ねる
  const row = (tops: number, spread: number, wMin: number, k: TowerInk, seed: number, on: number) => {
    for (let x = -2, i = 0; x < W - 2; i++) {
      const w = wMin + Math.floor(hash(i, 1, seed) * 5);
      tower(G, x, tops + Math.floor(hash(i, 2, seed) * spread), w, 104, k, { seed: seed + i, side: 2, cell: [2, 2], win: [1, 1], on });
      x += w + (hash(i, 3, seed) > 0.6 ? 2 : 0);
    }
  };
  row(91, 3, 6, { face: NIGHT[2], side: NIGHT[1], edge: NIGHT[3], lit: [LIT[3], LIT[2]] }, 71, 0.7);
  row(94, 5, 7, { face: C[5], side: NIGHT[0], edge: C[4], lit: [LIT[2], LIT[1]] }, 171, 0.55);
  fillHidden(G, WOOD[3]);
  G.rect(0, 0, W, 10, NIGHT[0]);
  return G.g;
}

// =====================================================================
// ふつうの階の壁 648×130:天井と柱だけ。柱のあいだは透明で、奥の絵が見える
// =====================================================================
/** 柱の左はし(床の映りこみと合わせる) */
const PILLARS = [48, 156, 264, 372, 480, 588], PILLAR_W = 14;

export function drawTowerWall(): PixelGrid {
  const W = 648, H = 130;
  const G = new Wrap(W, H);
  // 天井:へこんだ板の並びと、埋めこみの明かり。手前のへりに細い光の線
  G.rect(0, 0, W, 9, C[4]).rect(0, 0, W, 2, C[5]);
  for (let x = 0; x < W; x += 36) G.rect(x, 0, 2, 8, C[3]).rect(x + 2, 0, 1, 8, C[5]).rect(x + 13, 3, 12, 3, C[5]).rect(x + 14, 4, 10, 2, WHITE).rect(x + 14, 6, 10, 1, LIT[1]);
  G.rect(0, 8, W, 2, C[2]).rect(0, 8, W, 1, C[0]).rect(0, 10, W, 1, C[4]);
  // 天井からつるした案内板(矢印と、カップやエレベーターの絵)
  [102, 318, 534].forEach((x, k) => {
    G.rect(x - 14, 10, 1, 6, C[4]).rect(x + 13, 10, 1, 6, C[4]);
    G.rect(x - 19, 16, 38, 12, STONE[3]).rect(x - 19, 16, 38, 1, STONE[1]).rect(x - 19, 27, 38, 1, C[5]).outlineRect(x - 19, 16, 38, 12);
    G.rect(x + 4, 21, 9, 2, WHITE).line(x + 10, 18, x + 13, 21, WHITE).line(x + 10, 25, x + 13, 22, WHITE);
    if (k === 0) G.rect(x - 13, 19, 7, 6, WHITE).rect(x - 6, 20, 2, 1, WHITE).rect(x - 5, 21, 1, 2, WHITE).rect(x - 6, 23, 2, 1, WHITE).rect(x - 14, 25, 9, 1, WHITE);
    else if (k === 1) G.rect(x - 14, 18, 10, 8, WHITE).rect(x - 13, 19, 8, 7, STONE[3]).rect(x - 9, 19, 1, 7, WHITE).px(x - 11, 22, WHITE).px(x - 7, 22, WHITE);
    else for (let i = 0; i < 4; i++) G.rect(x - 14 + i * 3, 24 - i * 2, 3, 1, WHITE).rect(x - 12 + i * 3, 23 - i * 2, 1, 2, WHITE);
  });
  // 柱:みがいた石。左の角に光、右の面に影、石の模様、金の帯。1本おきに、灯りか金の板をつける
  PILLARS.forEach((x, k) => {
    const w = PILLAR_W;
    G.rect(x, 10, w, 108, C[1]).rect(x, 10, 2, 108, WHITE).rect(x + 2, 10, 1, 108, C[0]).rect(x + w - 5, 10, 5, 108, C[2]).rect(x + w - 2, 10, 2, 108, C[3]).rect(x - 1, 10, 1, 108, OUTLINE).rect(x + w, 10, 1, 108, OUTLINE);
    // 石の模様(ななめの細いすじ)
    for (let i = 0; i < 3; i++) {
      const y = 24 + i * 34 + Math.floor(hash(i, k, 12) * 12);
      G.line(x + 3, y + 7, x + 8, y + 2, C[2]).line(x + 8, y + 2, x + 10, y - 3, C[3]).line(x + 4, y + 10, x + 7, y + 7, C[0]);
    }
    // 継ぎ目
    for (const y of [40, 76]) G.rect(x, y, w, 1, C[3]).rect(x, y + 1, w - 2, 1, C[0]);
    // 柱の頭と台(金の帯つき)
    G.rect(x - 3, 11, w + 6, 5, C[2]).rect(x - 3, 11, w + 6, 1, C[0]).rect(x - 3, 15, w + 6, 1, C[4]).outlineRect(x - 3, 11, w + 6, 5).rect(x, 17, w, 2, GOLD[1]).rect(x + w - 4, 17, 4, 2, GOLD[2]).rect(x, 17, 2, 1, GOLD[0]);
    G.tone(x, 19, w, 3, { [WHITE]: C[0], ...SHADE });
    G.rect(x - 3, 106, w + 6, 12, C[3]).rect(x - 3, 106, w + 6, 1, C[0]).rect(x - 3, 107, 2, 11, C[2]).rect(x + w, 107, 3, 11, C[4]).outlineRect(x - 3, 106, w + 6, 12).rect(x, 103, w, 2, GOLD[1]).rect(x + w - 4, 103, 4, 2, GOLD[2]);
    if (k % 2 === 0) {
      // 上と下へ光の出る灯り
      G.poly([[x + 4, 47], [x + 9, 47], [x + 11, 28], [x + 2, 28]], (px, py) => (G.get(px, py) === C[1] ? WHITE : G.get(px, py) === C[2] ? C[0] : null));
      G.poly([[x + 4, 54], [x + 9, 54], [x + 11, 70], [x + 2, 70]], (px, py) => (G.get(px, py) === C[1] ? WHITE : G.get(px, py) === C[2] ? C[0] : null));
      G.rect(x + 4, 47, 6, 7, GOLD[1]).rect(x + 4, 47, 2, 7, GOLD[0]).rect(x + 9, 47, 1, 7, GOLD[2]).outlineRect(x + 4, 47, 6, 7).rect(x + 4, 46, 6, 1, LIT[0]).rect(x + 4, 54, 6, 1, LIT[0]);
    } else {
      // 小さな案内の板(点と線)
      G.rect(x + 3, 58, 8, 11, STONE[3]).rect(x + 3, 58, 8, 1, STONE[1]).outlineRect(x + 3, 58, 8, 11, C[4]).rect(x + 5, 61, 4, 1, WHITE).rect(x + 5, 64, 3, 1, STONE[1]).rect(x + 5, 66, 4, 1, STONE[1]);
    }
  });
  // 壁のすそ(床とのさかい)
  G.rect(0, 118, W, 3, C[3]).rect(0, 118, W, 1, C[1]).rect(0, 121, W, 9, OUTLINE);
  return G.g;
}

// =====================================================================
// ふつうの階の床 648×90:みがいた青い石の大きな板。天井のあかりと柱が映りこむ
// =====================================================================
export function drawTowerGround(): PixelGrid {
  const W = 648, H = 90;
  const G = new Wrap(W, H);
  G.rect(0, 0, W, 5, OUTLINE).rect(0, 5, W, H - 5, SLAB[2]);
  // 壁ぎわの濃い石の帯と、金の細い線
  G.rect(0, 5, W, 7, SLAB[3]).rect(0, 5, W, 1, C[4]).rect(0, 12, W, 1, GOLD[2]).rect(0, 13, W, 1, SLAB[1]);
  const slant = (x: number, y: number) => x - Math.round((y - 5) * 0.28);
  // 大きな石の板(72×)。横の目地は手前ほど間を広く。目地の右と下にだけ、とぎれる光
  const rows = [14, 26, 42, 63];
  for (let y = 14; y < H; y++) {
    const r = rows.filter((v) => v <= y).length;
    for (let x = (r % 2) * 36; x < W; x += 72) { G.px(slant(x, y), y, SLAB[3]); if (hash(x, y >> 2, 4) > 0.35) G.px(slant(x, y) + 1, y, SLAB[1]); }
  }
  for (const y of rows.slice(1)) G.rect(0, y, W, 1, SLAB[3]).streak(y + 1, 1, SLAB[1], y, 50);
  // 映りこみ:横長の筆あとを、手前へ行くほど短くまばらに(柱は太く、天井の明かりは細く)
  const gleam = (cx: number, half: number, y1: number, near: string, far: string, seed: number) => {
    for (let y = 15; y < y1; y++) {
      const t = (y - 15) / (y1 - 15);
      if (y % 2 === 1 || (t > 0.55 && y % 4 !== 0)) continue;
      const h = Math.max(1, Math.round(half * (1 - t * 0.6) * (0.8 + hash(y, seed, 27) * 0.4))), at = slant(cx, y) + Math.round((hash(y, seed, 28) - 0.5) * 3);
      for (let i = -h; i <= h; i++) if (G.get(at + i, y) === SLAB[2]) G.px(at + i, y, t < 0.4 ? near : far);
    }
  };
  for (const px of PILLARS) gleam(px + PILLAR_W / 2, 9, 54, SLAB[0], SLAB[1], px);
  for (let x = 19; x < W; x += 36) gleam(x, 5, 36, SLAB[1], SLAB[1], x);
  // 手前のふちは1段暗い
  G.streak(78, 8, SLAB[3], 91, 60).rect(0, 86, W, 4, SLAB[3]);
  return G.g;
}

// =====================================================================
// パーティ会場の壁 648×130:赤いカーテン、金の窓わく、腰の高さの木の壁。窓は透明
// カーテンのある所(216ドットごとの x=76〜140)は、src/scenes/boss/choice.ts の CURTAIN_X0、CURTAIN_X1 と合わせる
// =====================================================================
const RED = [md(7, 2, 3), md(6, 1, 2), md(4, 0, 1), md(2, 0, 1)];
/** じゅうたん。人の赤いマントより暗く、くすませる。模様は1段暗い同じ赤 */
const CARPET = [md(5, 1, 2), md(4, 1, 2), md(3, 0, 1), md(2, 0, 1)];

export function drawPartyWall(): PixelGrid {
  const W = 648, H = 130, TOP = 14, RAIL = 104;
  const G = new Wrap(W, H);
  // 窓の金のわく(36ドットおき。左が光、右が影)。横の桟は2本
  for (const y of [44, 76]) G.rect(0, y, W, 2, GOLD[1]).rect(0, y + 1, W, 1, GOLD[2]);
  for (let x = 0; x < W; x += 36) {
    G.rect(x - 1, TOP, 4, RAIL - TOP, GOLD[1]).rect(x - 1, TOP, 1, RAIL - TOP, GOLD[0]).rect(x + 2, TOP, 1, RAIL - TOP, GOLD[2]).rect(x + 3, TOP, 1, RAIL - TOP, WOOD[3]);
    // 桟との交わりの飾り
    for (const y of [44, 76]) G.rect(x - 2, y - 1, 6, 4, GOLD[1]).rect(x - 2, y - 1, 6, 1, GOLD[0]).rect(x - 2, y + 2, 6, 1, GOLD[2]);
    // 窓の上のアーチ(すみは赤い壁。ふちは金の2本線)
    for (let i = 4; i < 35; i++) {
      const t = (i - 3.5) / 31, y = TOP + Math.round(11 * (1 - Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))));
      G.rect(x + i, TOP, 1, y - TOP + 1, RED[2]).px(x + i, y, GOLD[1]).px(x + i, y + 1, GOLD[2]);
    }
    for (const s of [6, 31]) G.px(x + s, TOP + 2, GOLD[1]);
  }
  // 赤いカーテン(216ドットおき)。ひだは、たばねた所へ向かって細く集まり、下でまたひろがる
  for (let c = 0; c < 3; c++) for (const side of [-1, 1]) {
    const cx = c * 216 + 108;
    // ひだの明るさ(1ひだを8つに分けた並び)
    const fold = [1, 0, 1, 1, 2, 2, 3, 2];
    for (let y = 10; y < 118; y++) {
      const up = y < 70, t = up ? (y - 10) / 60 : (y - 70) / 48;
      const outer = up ? 32 - Math.round(17 * t ** 1.6) : 15 + Math.round(12 * Math.sqrt(t));
      for (let i = 0; i <= outer; i++) {
        const u = i / outer, k = Math.floor(u * 4 * 8 + (up ? 0 : t * 3)) % 8;
        let v = fold[side < 0 ? 7 - k : k];
        if (Math.abs(y - 70) < 4 && v < 2) v++;
        if (i === outer) v = 3;
        G.px(cx + side * (i + (side > 0 ? 1 : 0)), y, RED[v]);
      }
    }
    // たばねた金のひもと、ふさ
    const tx = cx + (side > 0 ? 1 : -15);
    G.rect(tx, 68, 15, 4, GOLD[1]).rect(tx, 68, 15, 1, GOLD[0]).rect(tx, 71, 15, 1, GOLD[2]).rect(tx, 72, 15, 1, RED[3]);
    const fx = cx + side * 13;
    G.rect(fx - 1, 72, 4, 3, GOLD[1]).rect(fx - 1, 75, 4, 7, GOLD[2]).rect(fx - 1, 75, 1, 7, GOLD[1]).rect(fx + 1, 75, 1, 7, GOLD[1]);
  }
  // 上の飾り幕:弓なりにたれた布(36ドットごと)。ひだは弓の形にそう
  G.rect(0, 0, W, 5, RED[2]).rect(0, 0, W, 1, RED[1]);
  for (let x = 0; x < W; x++) {
    const u = ((x + 18) % 36) / 36, sag = Math.sin(u * Math.PI);
    const bottom = 6 + Math.round(8 * sag);
    for (let y = 4; y <= bottom; y++) {
      const k = Math.round((y - 4) / (0.35 + sag * 0.75));
      G.px(x, y, k % 4 === 0 ? RED[0] : k % 4 === 3 ? RED[2] : RED[1]);
    }
    G.px(x, bottom + 1, GOLD[1]).px(x, bottom + 2, x % 2 ? GOLD[2] : WOOD[3]);
  }
  G.rect(0, 3, W, 2, GOLD[1]).rect(0, 3, W, 1, GOLD[0]).rect(0, 5, W, 1, GOLD[2]);
  for (let x = 18; x < W; x += 36) G.rect(x - 2, 3, 4, 7, GOLD[1]).rect(x - 2, 3, 1, 7, GOLD[0]).rect(x + 1, 3, 1, 7, GOLD[2]).rect(x - 1, 10, 2, 3, GOLD[2]);
  // 腰の高さの木の壁:ふくらんだ板(左上に光、右下に影)と、金の手すり
  G.rect(0, RAIL, W, 16, WOOD[2]).rect(0, RAIL, W, 3, GOLD[1]).rect(0, RAIL, W, 1, GOLD[0]).rect(0, RAIL + 2, W, 1, GOLD[2]).rect(0, RAIL + 3, W, 1, WOOD[3]);
  for (let x = 4; x < W; x += 36) {
    G.rect(x, RAIL + 5, 29, 9, WOOD[3]).rect(x + 1, RAIL + 6, 28, 8, WOOD[1]).rect(x + 2, RAIL + 7, 26, 6, WOOD[2]).rect(x + 2, RAIL + 7, 24, 1, WOOD[1]).rect(x + 1, RAIL + 6, 27, 1, WOOD[0]);
    G.rect(x + 8, RAIL + 10, 9, 1, WOOD[1]).rect(x + 15, RAIL + 9, 7, 1, WOOD[1]);
    G.rect(x + 31, RAIL + 4, 1, 12, WOOD[1]).rect(x + 33, RAIL + 4, 1, 12, WOOD[3]);
  }
  // 窓のあいだの灯り(金の腕と、2本のろうそく形の明かり)
  for (let c = 0; c < 3; c++) {
    const x = c * 216 + 1;
    G.rect(x - 2, 54, 5, 9, GOLD[1]).rect(x - 2, 54, 1, 9, GOLD[0]).rect(x + 2, 54, 1, 9, GOLD[2]).rect(x - 1, 63, 3, 2, GOLD[2]).outlineRect(x - 2, 54, 5, 9, WOOD[3]);
    G.rect(x - 6, 57, 13, 1, GOLD[1]);
    for (const s of [-6, 5]) G.rect(x + s, 54, 2, 3, GOLD[0]).rect(x + s - 1, 48, 4, 6, LIT[0]).rect(x + s, 46, 2, 2, LIT[1]).rect(x + s, 50, 2, 3, WHITE);
  }
  G.rect(0, 120, W, 10, OUTLINE);
  return G.g;
}

// =====================================================================
// パーティ会場の床 648×90:寄せ木と、まん中に赤いじゅうたん(金のふちどりと、同じ色の織り模様)
// =====================================================================
export function drawPartyGround(): PixelGrid {
  const W = 648, H = 90;
  const G = new Wrap(W, H);
  // 寄せ木:長い板を、段ごとにずらして並べる。板ごとに色を変え、上のふちに光、継ぎ目は暗い線
  const planks = (y0: number, hs: readonly number[]) => {
    let y = y0;
    hs.forEach((h, r) => {
      for (let k = -1; k < W / 36; k++) {
        const x = k * 36 + (r % 2) * 18, v = hash(k, r, y0);
        G.rect(x, y, 36, h, v > 0.6 ? WOOD[1] : WOOD[2]).rect(x, y, 36, 1, v > 0.6 ? WOOD[0] : WOOD[1]).rect(x, y + h - 1, 36, 1, WOOD[3]).rect(x, y, 1, h, WOOD[3]);
        if (h > 3) G.rect(x + 8 + Math.floor(v * 12), y + 2, 9, 1, v > 0.6 ? WOOD[2] : WOOD[3]);
      }
      y += h;
    });
  };
  planks(3, [3, 4]);
  planks(76, [4, 5, 5]);
  G.rect(0, 0, W, 3, OUTLINE).tone(0, 3, W, 2, SHADE);
  // じゅうたん。上は壁の影で暗く、まん中が明るい
  G.rect(0, 10, W, 66, CARPET[1]).rect(0, 10, W, 1, OUTLINE).rect(0, 75, W, 1, OUTLINE);
  G.rect(0, 11, W, 1, CARPET[0]);
  // 金のふちどり:2本の線のあいだに、ひし形の並び
  for (const [y, h] of [[13, 5], [66, 7]]) {
    G.rect(0, y, W, 1, GOLD[2]).rect(0, y + h, W, 1, GOLD[2]).rect(0, y + 1, W, h - 1, CARPET[3]);
    for (let x = 0; x < W; x += 12) {
      const m = y + (h >> 1);
      G.rect(x + 5, m, 3, 1, GOLD[1]).px(x + 6, m - 1, GOLD[2]).px(x + 6, m + 1, GOLD[2]);
      if (h > 5) G.px(x + 4, m, GOLD[2]).px(x + 8, m, GOLD[2]);
    }
  }
  // 織り模様:つぼみの形をかわるがわるに。じゅうたんより1段暗い同じ赤なので、人のじゃまをしない
  const motif = ['.....#.....', '....###....', '...##.##...', '..##...##..', '.##..#..##.', '##..###..##', '.##..#..##.', '..##...##..', '...##.##...', '....###....', '.....#.....'];
  for (let r = 0; r < 3; r++) for (let x = 8 + (r % 2) * 36; x < W; x += 72) {
    const oy = 21 + r * 15;
    motif.forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') G.px(x + i * 2 - Math.round(j * 0.3), oy + j, CARPET[2]).px(x + i * 2 + 1 - Math.round(j * 0.3), oy + j, CARPET[2]); }));
  }
  // 寄せ木に映るシャンデリアの光(短い横線)
  for (let x = 54; x < W; x += 108) for (const [y, n] of [[77, 26], [81, 18], [86, 10]] as const) G.tone(x - (n >> 1), y, n, 2, { [WOOD[1]]: WOOD[0], [WOOD[2]]: WOOD[1], [WOOD[0]]: LIT[1] });
  return G.g;
}

// =====================================================================
// エレベーターの中 216×214(1枚で、つながらない)。後ろのガラスは透明で、bg_lift_view が見える
// =====================================================================
/** エレベーターの中の決まった場所(コードで重ねるときに使う) */
export const LIFT_LAYOUT = {
  /** 後ろのガラス(透明なところ) */
  glass: { x: 0, y: 16, w: 176, h: 128 },
  /** 扉の口。tw_lift_door を2枚並べる */
  door: { x: 182, y: 30, w: 30, h: 114 },
  /** 階の数字を出す枠(数字はコードで出す) */
  display: { x: 184, y: 2, w: 26, h: 12 },
  /** ボタン(上から6つ。4×4)。ヴィランのそばの1つを紫で塗る */
  buttons: Array.from({ length: 6 }, (_, i) => ({ x: 170, y: 100 + i * 6, w: 4, h: 4 })),
  /** 床の奥のはし */
  floorY: 144
} as const;

export function drawLift(): PixelGrid {
  const W = 216, H = 214;
  const G = new Wrap(W, H);
  const { door: dr, display: d, floorY } = LIFT_LAYOUT;
  // --- ガラスの映りこみ(ななめの細い線)と、わく ---
  for (const x of [22, 80, 138]) for (let i = 0; i < 22; i++) G.px(x + i, 58 - i, NIGHT[3]).px(x + i + 4, 60 - i, NIGHT[3]);
  for (const x of [0, 58, 116, 172]) G.rect(x, 16, 4, 104, C[2]).rect(x, 16, 1, 104, C[0]).rect(x + 3, 16, 1, 104, C[4]);
  G.rect(0, 78, 176, 3, C[2]).rect(0, 78, 176, 1, C[0]).rect(0, 80, 176, 1, C[4]);
  for (const x of [58, 116]) G.rect(x - 1, 77, 6, 5, C[2]).rect(x - 1, 77, 6, 1, C[0]).rect(x - 1, 81, 6, 1, C[4]);
  // --- 天井:奥へせばまる板と、埋めこみの長い明かり ---
  G.rect(0, 0, W, 16, C[4]).rect(0, 13, W, 1, C[1]).rect(0, 14, W, 2, C[3]);
  G.poly([[0, 3], [176, 3], [166, 10], [10, 10]], LIT[0]).rect(10, 9, 157, 1, LIT[1]);
  for (const x of [44, 88, 132]) G.rect(x, 2, 2, 9, C[4]);
  G.rect(0, 2, 176, 1, C[5]);
  // 天井の光がかかる、わくの上のほう
  G.tone(0, 16, 176, 8, { [C[2]]: C[1], [C[4]]: C[3] });
  // 階の数字の枠
  G.rect(d.x, d.y, d.w, d.h, OUTLINE).outlineRect(d.x, d.y, d.w, d.h, GOLD[2]).rect(d.x - 1, d.y - 1, d.w + 2, 1, GOLD[1]);
  // --- 手すりと、木の腰板(金の線つき) ---
  G.rect(0, 120, 176, 24, WOOD[2]).rect(0, 120, 176, 2, GOLD[1]).rect(0, 120, 176, 1, GOLD[0]).rect(0, 122, 176, 1, WOOD[3]);
  for (let x = 2; x < 168; x += 42) {
    G.rect(x, 125, 38, 15, WOOD[1]).rect(x, 125, 38, 1, WOOD[0]).rect(x, 125, 1, 15, WOOD[0]).rect(x, 139, 38, 1, WOOD[3]).rect(x + 37, 126, 1, 14, WOOD[3]);
    // 木目
    for (const [i, j, n] of [[5, 4, 14], [16, 7, 16], [8, 11, 12]] as const) G.rect(x + i, 125 + j, n, 1, WOOD[2]);
  }
  G.rect(0, 141, 176, 3, C[4]).rect(0, 141, 176, 1, C[2]);
  G.rect(0, 113, 166, 3, C[1]).rect(0, 113, 166, 1, WHITE).rect(0, 116, 166, 1, OUTLINE).rect(0, 112, 166, 1, OUTLINE);
  for (const x of [12, 64, 108, 158]) G.rect(x, 117, 3, 4, C[2]).rect(x, 117, 1, 4, C[0]).rect(x + 3, 117, 1, 4, OUTLINE);
  // --- 右:みがいた金属の壁(縦の光のすじ)と、扉の口の向こうの明るいろうか ---
  G.rect(176, 16, 40, 128, C[2]).rect(176, 16, 1, 128, OUTLINE).rect(177, 16, 1, 128, C[0]);
  G.rect(212, 16, 4, 128, C[3]).rect(178, 16, 38, 3, C[3]);
  for (const y of [22, 25]) G.rect(182, y, 30, 1, C[1]);
  G.rect(dr.x, dr.y, dr.w, dr.h, LIT[2]).rect(dr.x, dr.y, dr.w, 5, LIT[1]).rect(dr.x + 6, dr.y + 1, 18, 2, WHITE);
  // ろうか:壁の額、木の腰板、奥へのびるじゅうたん
  G.rect(dr.x + 9, dr.y + 22, 13, 17, GOLD[2]).rect(dr.x + 10, dr.y + 23, 11, 15, STONE[3]).rect(dr.x + 10, dr.y + 31, 11, 7, LEAF[1]).rect(dr.x + 9, dr.y + 22, 13, 1, GOLD[0]).disc(dr.x + 18, dr.y + 27, 1.5, 1.5, LIT[0]);
  G.rect(dr.x, dr.y + 72, dr.w, 30, WOOD[1]).rect(dr.x, dr.y + 72, dr.w, 2, WOOD[0]).rect(dr.x + 14, dr.y + 76, 1, 24, WOOD[2]).rect(dr.x, dr.y + 101, dr.w, 1, WOOD[3]).rect(dr.x, dr.y + 102, dr.w, 12, RED[2]).rect(dr.x, dr.y + 102, dr.w, 1, GOLD[2]);
  G.outlineRect(dr.x, dr.y, dr.w, dr.h).rect(dr.x - 3, dr.y - 1, 2, dr.h + 1, C[1]).rect(dr.x - 3, dr.y - 1, 1, dr.h + 1, WHITE).rect(dr.x - 3, dr.y - 4, dr.w + 6, 3, C[1]).rect(dr.x - 3, dr.y - 4, dr.w + 6, 1, WHITE).rect(dr.x + dr.w + 1, dr.y - 1, 2, dr.h + 1, C[1]);
  // ボタンの板(扉の左)
  G.rect(168, 96, 8, 44, C[1]).rect(168, 96, 8, 1, WHITE).rect(168, 96, 1, 44, WHITE).rect(175, 97, 1, 43, C[3]).outlineRect(168, 96, 8, 44);
  for (const b of LIFT_LAYOUT.buttons) G.rect(b.x, b.y, b.w, b.h, C[4]).rect(b.x, b.y, b.w, 1, C[3]).rect(b.x + 1, b.y + 1, 2, 2, LIT[2]);
  // --- 床:みがいた石。まん中に大きなひし形、まわりに濃い石のふち。天井の明かりが映る ---
  G.rect(0, floorY, W, H - floorY, SLAB[2]);
  G.rect(0, floorY, W, 2, OUTLINE).rect(0, floorY + 2, W, 7, SLAB[3]).rect(0, floorY + 9, W, 1, GOLD[2]).rect(0, H - 8, W, 8, SLAB[3]).rect(0, H - 9, W, 1, GOLD[2]);
  G.poly([[108, 158], [172, 179], [108, 201], [44, 179]], SLAB[3]).poly([[108, 162], [160, 179], [108, 197], [56, 179]], SLAB[2]).poly([[108, 171], [132, 179], [108, 188], [84, 179]], SLAB[3]);
  for (const [x0, x1] of [[44, 0], [172, 215]]) G.line(x0, 179, x1, 179, SLAB[3]);
  G.line(108, 154, 108, 158, SLAB[3]).line(108, 201, 108, 204, SLAB[3]);
  for (const [y, half] of [[155, 66], [157, 60], [160, 48], [163, 40], [168, 28], [174, 16]] as const) for (const cx of [30, 88, 146]) {
    for (let x = cx - (half >> 2); x <= cx + (half >> 2); x++) if (G.get(x, y) === SLAB[2]) G.px(x, y, y < 161 ? SLAB[0] : SLAB[1]);
  }
  // 扉の前の敷居(金属の溝)と、ろうかからさす光
  G.rect(178, floorY, 38, 4, C[1]).rect(178, floorY, 38, 1, WHITE).rect(178, floorY + 2, 38, 1, C[4]).rect(178, floorY + 4, 38, 1, OUTLINE);
  return G.g;
}

/**
 * エレベーターのガラスの向こうの夜景 216×256。上下と左右がつながる(縦に流して、上っていくように見せる)。
 * 遠くのビルの列(窓は細かい)と、すぐそばを通りすぎるビル(窓が大きく、階の床が見える)
 */
export function drawLiftView(): PixelGrid {
  const W = 216, H = 256;
  const G = new Wrap(W, H);
  G.rect(0, 0, W, H, NIGHT[0]);
  // 夜空の星(すき間に見えるだけ)と、うすい雲
  for (let i = 0; i < 40; i++) G.px(Math.floor(hash(i, 1, 81) * W), Math.floor(hash(i, 2, 81) * H), i % 4 === 0 ? WHITE : STAR_D);
  for (let i = 0; i < 9; i++) { const x = Math.floor(hash(i, 5, 81) * W), y = 6 + i * 28; G.rect(x, y, 46, 1, NIGHT[1]).rect(x + 8, y + 1, 50, 1, NIGHT[1]).rect(x + 14, y + 2, 26, 1, NIGHT[1]); }
  // 遠くのビル:正面と暗い横の面。窓は4ドットおき(256で上下がつながる)
  for (const [x0, w, s] of [[4, 14, 1], [56, 18, 2], [82, 12, 3], [100, 16, 4], [162, 16, 5], [184, 13, 6], [202, 11, 7]] as const) {
    G.rect(x0, 0, w, H, NIGHT[2]).rect(x0 + w - 4, 0, 4, H, NIGHT[1]).rect(x0, 0, 1, H, NIGHT[3]);
    for (let f = 0; f < H / 4; f++) {
      const n = Math.floor((w - 5) / 2), from = Math.floor(hash(f, s, 83) * n), len = hash(f >> 2, s, 85) > 0.45 ? Math.floor(hash(f, s, 84) * n) + 1 : 0;
      for (let i = from; i < Math.min(n, from + len); i++) G.px(x0 + 2 + i * 2, f * 4 + 1, f % 5 === 0 ? LIT[1] : i % 3 ? LIT[3] : LIT[2]);
    }
  }
  // すぐそばのビル。階は16ドットごと。明かりのついた部屋の中が少し見える
  for (const [x0, w, seed] of [[18, 36, 1], [118, 42, 2]] as const) {
    const side = 8, fw = w - side;
    G.rect(x0, 0, fw, H, C[4]).rect(x0 + fw, 0, side, H, C[5]).rect(x0, 0, 1, H, C[2]).rect(x0 + 1, 0, 1, H, C[3]).rect(x0 + w, 0, 1, H, OUTLINE);
    for (let f = 0; f < 16; f++) {
      const y = f * 16;
      // 階の床の帯(上に光、下に影)
      G.rect(x0, y + 13, fw, 3, C[3]).rect(x0, y + 13, fw, 1, C[2]).rect(x0 + fw, y + 13, side, 3, C[4]).rect(x0, y, fw, 1, C[5]);
      const n = Math.floor((fw - 2) / 8);
      for (let i = 0; i < n; i++) {
        const x = x0 + 3 + i * 8, on = hash(i >> 1, f, seed) > 0.42;
        G.rect(x, y + 2, 7, 10, on ? LIT[2] : NIGHT[1]);
        if (on) {
          G.rect(x, y + 2, 7, 2, LIT[1]).rect(x, y + 10, 7, 2, LIT[3]);
          const what = Math.floor(hash(i, f, seed + 5) * 4);
          if (what === 0) for (let j = 4; j < 8; j += 2) G.rect(x, y + j, 7, 1, LIT[3]);
          else if (what === 1) G.rect(x + 2, y + 7, 3, 5, C[4]).rect(x + 2, y + 5, 2, 2, C[4]);
          else if (what === 2) G.rect(x + 4, y + 6, 3, 4, WOOD[2]);
        } else G.line(x + 1, y + 9, x + 5, y + 4, NIGHT[2]);
        G.rect(x + 7, y + 2, 1, 10, C[5]);
      }
      if (hash(f, seed, 9) > 0.6) G.rect(x0 + fw + 2, y + 4, 3, 6, LIT[3]);
    }
  }
  return G.g;
}
