// ステージ4の物:ソファ(階ごとの色の4コマ。壊れない)、観葉植物、花のかざり、コピー機、水槽、ワインの棚、
// シャンパンタワー、ピアノ(ふつうと壊れた)、シャンデリア(ふつう、念力で浮く、落ちて壊れた)と、仕分けの画面の机。
// 置くときの基準はコマの下の真ん中(シャンデリアだけは上の真ん中)。
import { md, OUTLINE, PixelGrid } from '../lib';
import { Painter, type Pt, type Ramp, rotateGrid, sprite } from '../world/pix';
import { GOLD, WHITE } from '../world/palette';
import { between, box, chips, curveY, edgeLight, paint, type Ramp4, smoke } from '../world/propKit';
import { PSY } from './palette';

const W0 = WHITE[0];
const GOLDR: Ramp = [GOLD[0], GOLD[1], GOLD[2]];
const LEAF: Ramp = [md(4, 6, 2), md(2, 4, 1), md(1, 2, 1)];
/** 木:光、明るい、ふつう、暗い */
const WOOD: Ramp4 = [md(7, 5, 3), md(5, 3, 1), md(4, 2, 1), md(2, 1, 1)];
const STONE: Ramp = [md(6, 6, 6), md(5, 5, 6), md(4, 4, 5)];
const GLASS = md(6, 7, 7);
const FIZZ = md(7, 6, 2);
const LIT = md(7, 7, 6), FLAME = md(7, 6, 2);

/** ふちを付けて、格子を返す */
const done = (P: Painter): PixelGrid => { P.outline(); return P.g; };

/** 横の丸みにそった金の色(筒や輪)。u は左の端 -1〜右の端 1 */
const goldAt = (u: number): string => (u < -0.75 ? GOLDR[1] : u < -0.15 ? GOLDR[0] : u < 0.45 ? GOLDR[1] : GOLDR[2]);
/** 白い陶器の色 */
const china = (u: number): string => (u < -0.1 ? W0 : u < 0.45 ? STONE[1] : STONE[2]);

// ---------------------------------------------------------------------
// ソファ 48×24。4コマは階ごとの色(灰色、紺、茶色、赤)。壊れない
// ---------------------------------------------------------------------
const SOFA: Ramp[] = [
  [md(5, 5, 5), md(4, 4, 4), md(2, 2, 3)],
  [md(2, 4, 6), md(1, 2, 4), md(1, 1, 3)],
  [md(6, 4, 2), md(4, 2, 1), md(2, 1, 1)],
  [md(7, 2, 2), md(5, 0, 1), md(3, 0, 1)]
];
/** 革のつやの光(どの色のソファにも小さく置く) */
const GLOSS = md(7, 7, 7);

function sofa(k: number): PixelGrid {
  const P = new Painter(48, 24);
  const [hi, mid, lo] = SOFA[k];
  // 脚と、下の影
  for (const x of [5, 40]) P.rect(x, 21, 3, 2, GOLDR[1]);
  P.rect(8, 21, 32, 1, OUTLINE);
  // 背もたれ:上がふっくら丸く、ボタンで留めた革のくぼみ(ひし形のしわ)
  const back = between(P, 6, 41, (x) => (x < 8 || x > 39 ? 4 : x < 11 || x > 36 ? 3 : 2), () => 13);
  paint(P, back, (x, y) => (!back.has(x, y - 1) || !back.has(x, y - 2) ? hi : y > 11 || x > 39 ? lo : mid));
  for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) {
    const x = 10 + i * 7 + r * 3, y = 6 + r * 4;
    if (x > 38) continue;
    P.px(x, y, OUTLINE).px(x - 1, y - 1, lo).px(x + 1, y - 1, lo).px(x - 1, y + 1, lo).px(x + 1, y + 1, lo).rect(x - 1, y + 2, 3, 1, hi);
  }
  P.rect(11, 3, 9, 1, GLOSS).rect(22, 3, 2, 1, GLOSS);
  // 座面のクッション3つ:前のふちが丸く光り、下は影
  for (let i = 0; i < 3; i++) {
    const m = box(P, 7 + i * 11 + (i > 0 ? 1 : 0), 12, i === 1 ? 11 : 11, 6);
    paint(P, m, (x, y) => (y === 12 ? mid : y === 13 ? hi : y === 17 || x === 17 + i * 11 + (i > 0 ? 1 : 0) ? lo : mid), 'outline');
    P.rect(9 + i * 11 + (i > 0 ? 1 : 0), 13, 3, 1, GLOSS);
  }
  // 前の板
  paint(P, box(P, 6, 19, 36, 2), (_x, y) => (y === 19 ? mid : lo), 'outline');
  // ひじかけ:前の丸い巻きと、びょう(金)
  for (const x0 of [1, 40]) {
    const arm = P.mask().ellipse(x0 + 3, 10, 3.4, 3.2).union(box(P, x0 + 1, 11, 5, 10)).union(box(P, x0, 10, 7, 2));
    paint(P, arm, (x, y) => (x === x0 + 1 || y < 9 || (x === x0 && y < 11) ? hi : x > x0 + 4 ? lo : mid), 'outline');
    P.rect(x0 + 2, 9, 3, 1, lo).px(x0 + 2, 10, lo).px(x0 + 4, 11, hi).px(x0 + 3, 11, lo).px(x0 + 1, 8, GLOSS).px(x0 + 2, 7, GLOSS);
    for (let y = 13; y < 20; y += 3) P.px(x0 + 3, y, GOLDR[1]);
  }
  return done(P);
}

// ---------------------------------------------------------------------
// 観葉植物 24×44(1階、18階)
// ---------------------------------------------------------------------
/** 先のとがった葉。付け根 (x, y) から角度 a(度。0が右、-90が上)へ、長さ len。葉の筋の上は明るく、下は暗い */
function leaf(P: Painter, x: number, y: number, a: number, len: number, wide: number, r: Ramp = LEAF): void {
  const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180);
  const m = P.mask();
  const side = new Map<number, number>();
  for (let py = 0; py < P.h; py++) for (let px = 0; px < P.w; px++) {
    const dx = px - x, dy = py - y;
    const u = (dx * c + dy * s) / len, v = -dx * s + dy * c;
    if (u < 0 || u > 1) continue;
    if (Math.abs(v) > wide * Math.sin(Math.PI * Math.pow(u, 0.75)) + 0.35) continue;
    m.set(px, py);
    // 光は左上から。葉の上を向いた側が明るい
    side.set(py * P.w + px, Math.abs(v) < 0.45 && u > 0.15 && u < 0.85 ? 2 : v * (c >= 0 ? 1 : -1) < 0 ? 0 : 1);
  }
  paint(P, m, (px, py) => r[side.get(py * P.w + px)!], 'outline');
}
const LEAF_BACK: Ramp = [LEAF[1], LEAF[2], LEAF[2]];

function plant(broken: boolean): PixelGrid {
  const P = new Painter(24, 44);
  if (!broken) {
    // 白い鉢(丸みのある筒)と、口の土
    const pot = P.mask().poly([[5, 32], [19, 32], [17, 43], [7, 43]]);
    paint(P, pot, (x, y) => (y > 41 ? STONE[2] : china((x - 12) / 6)));
    paint(P, box(P, 4, 30, 16, 3), (x, y) => (y === 32 ? STONE[2] : china((x - 11.5) / 8)), 'outline');
    P.rect(5, 30, 14, 1, WOOD[3]);
    // 幹
    P.line([12, 29], [12, 14], WOOD[1]).line([13, 29], [13, 14], WOOD[3]).line([11, 24], [8, 19], WOOD[2]).line([14, 23], [17, 18], WOOD[3]);
    // 奥の葉、手前の葉の順に重ねる
    for (const [x, y, a, l, w] of [[12, 16, -140, 12, 2.6], [12, 16, -40, 12, 2.6], [12, 15, -75, 13, 2.6], [12, 15, -110, 12, 2.4], [15, 20, 10, 9, 2.4], [9, 20, 170, 9, 2.4]] as const) leaf(P, x, y, a, l, w, LEAF_BACK);
    for (const [x, y, a, l, w] of [[13, 17, 25, 11, 2.7], [11, 17, 155, 11, 2.7], [12, 13, -90, 12, 2.6], [13, 14, -35, 11, 2.7], [11, 14, -145, 11, 2.7], [12, 18, 75, 9, 2.4], [11, 17, 115, 9, 2.4], [12, 15, -65, 9, 2.4], [12, 16, -170, 9, 2.4]] as const) leaf(P, x, y, a, l, w);
    return done(P);
  }
  // 鉢が割れて横に倒れ、土がこぼれ、幹ごと左へたおれる
  paint(P, P.mask().poly([[5, 44], [8, 39], [15, 37], [21, 40], [23, 44]]), (x, y) => (y < 40 ? WOOD[2] : (x * 5 + y * 3) % 7 === 0 ? WOOD[1] : WOOD[3]), 'outline');
  paint(P, P.mask().poly([[14, 31], [21, 33], [23, 40], [18, 38], [17, 41], [13, 38]]), (x, y) => (x + y < 49 ? W0 : x + y < 56 ? STONE[1] : STONE[2]), 'outline');
  P.line([16, 33], [18, 37], STONE[2]);
  P.line([14, 38], [7, 32], WOOD[1]).line([14, 39], [7, 33], WOOD[3]);
  for (const [x, y, a, l, w] of [[8, 33, -100, 11, 2.4], [8, 33, -50, 11, 2.4], [8, 34, 170, 8, 2.2]] as const) leaf(P, x, y, a, l, w, LEAF_BACK);
  for (const [x, y, a, l, w] of [[8, 34, -140, 10, 2.5], [8, 34, -75, 9, 2.4], [8, 35, 140, 9, 2.4], [8, 35, 60, 8, 2.2], [8, 34, -20, 8, 2.2]] as const) leaf(P, x, y, a, l, w);
  // 鉢のかけらと、ちぎれた葉
  sprite(P, 0, 41, ['w..', 'wg.', 'wgd'], { w: W0, g: STONE[1], d: STONE[2] });
  sprite(P, 20, 41, ['.wg', 'wgd'], { w: W0, g: STONE[1], d: STONE[2] });
  leaf(P, 13, 42, 10, 6, 1.2);
  return done(P);
}

// ---------------------------------------------------------------------
// 花のかざり 26×50(1階)。金の台に白い花びん、色とりどりの花
// ---------------------------------------------------------------------
/** 花の色:明るい、ふつう、影 */
const BLOOMS: Ramp[] = [
  [md(7, 5, 5), md(7, 3, 4), md(5, 1, 3)],
  [GOLD[0], GOLD[1], GOLD[2]],
  [W0, W0, STONE[2]],
  [W0, md(5, 4, 7), md(3, 2, 5)]
];
/** 巻いた花びらの花 5×5 */
function bloom(P: Painter, x: number, y: number, k: number): void {
  const [h, m, d] = BLOOMS[k];
  sprite(P, x, y, ['.hhm.', 'hmdmm', 'hdhmd', 'mmmdm', '.mdm.'], { h, m, d });
}

function flowers(broken: boolean): PixelGrid {
  const P = new Painter(26, 50);
  if (!broken) {
    // 金の台(みぞのある柱と、段のある足)
    paint(P, box(P, 10, 30, 7, 15), (x) => ([GOLDR[1], GOLDR[0], GOLDR[2], GOLDR[0], GOLDR[1], GOLDR[2], GOLDR[2]][x - 10]));
    for (const [x, y, w] of [[8, 28, 11], [8, 43, 11], [6, 46, 15]] as const) {
      const c = x + (w - 1) / 2;
      paint(P, box(P, x, y, w, y === 46 ? 3 : 2), (px, py) => (py === y ? goldAt((px - c) / (w / 2) - 0.2) : py === y + 2 ? GOLDR[2] : goldAt((px - c) / (w / 2))), 'outline');
    }
    // 花びん(肩の張った白い陶器。金の帯)
    paint(P, P.mask().poly([[10, 17], [16, 17], [19, 20], [19, 23], [16, 27], [10, 27], [7, 23], [7, 20]]), (x, y) => (y === 21 ? goldAt((x - 13) / 6) : china((x - 13) / 6)), 'outline');
    P.rect(9, 19, 1, 2, W0).rect(10, 27, 7, 1, STONE[2]);
    // 葉と花(こんもり丸い花束)
    for (const [x, y, a] of [[12, 16, 165], [14, 16, 15], [12, 15, -150], [14, 15, -30], [13, 14, -90], [10, 16, 140], [16, 16, 40]] as const) leaf(P, x, y, a, 11, 1.7);
    for (const [x, y, k] of [[11, 0, 1], [6, 2, 0], [16, 2, 3], [2, 7, 2], [20, 7, 0], [10, 5, 2], [15, 7, 1], [6, 8, 3], [3, 12, 1], [18, 12, 2], [13, 11, 0], [8, 13, 0]] as const) bloom(P, x, y, k);
    return done(P);
  }
  // 台が折れて倒れ、花びんが割れて、花と水が床に散る
  paint(P, P.mask().ellipse(12, 48, 12, 1.6), (x) => (x < 8 ? GLASS : STONE[1]));
  paint(P, box(P, 9, 45, 13, 4), (x, y) => (y === 45 ? goldAt((x - 15) / 7 - 0.2) : y === 48 ? GOLDR[2] : goldAt((x - 15) / 7)), 'outline');
  // 斜めに折れた柱
  paint(P, P.mask().poly([[12, 45], [18, 45], [24, 31], [19, 28], [17, 31], [16, 30]]), (x, y) => { const u = x - 14 - (45 - y) * 0.42; return u < -1 ? GOLDR[2] : u < 0 ? GOLDR[1] : u < 1 ? GOLDR[2] : u < 2 ? GOLDR[0] : u < 3 ? GOLDR[1] : GOLDR[2]; }, 'outline');
  for (const [x, y, a, l] of [[8, 44, -150, 9], [8, 45, -100, 10], [20, 46, -30, 7]] as const) leaf(P, x, y, a, l, 1.7);
  // 割れた花びんの底と肩
  paint(P, P.mask().poly([[0, 49], [1, 41], [4, 44], [6, 40], [9, 43], [9, 49]]), (x, y) => (y === 45 ? GOLDR[1] : china((x - 5) / 5)), 'outline');
  sprite(P, 22, 45, ['..w', '.wg', 'wgd', 'ggd'], { w: W0, g: STONE[1], d: STONE[2] });
  bloom(P, 5, 34, 0); bloom(P, 0, 37, 1); bloom(P, 9, 39, 3); bloom(P, 3, 45, 2); bloom(P, 12, 44, 0); bloom(P, 18, 45, 1);
  return done(P);
}

// ---------------------------------------------------------------------
// コピー機 32×32(18階)。灰色の箱、ふた、紙の出口、操作の板
// ---------------------------------------------------------------------
const COPIER: Ramp4 = [W0, md(6, 6, 6), md(5, 5, 5), md(3, 3, 4)];
const PANEL = md(2, 3, 5), SCREEN = md(4, 6, 7), GO_BTN = md(3, 6, 2), INK = md(2, 2, 3);

/** 本体の下の箱(引き出し3つ)。右の面は影 */
function copierBase(P: Painter): void {
  paint(P, box(P, 3, 17, 24, 13), (x, y) => (x > 24 ? COPIER[3] : x === 3 || y === 17 ? COPIER[0] : COPIER[2]));
  for (const y of [18, 22, 26]) {
    P.rect(4, y, 20, 3, COPIER[1]).rect(4, y + 3, 21, 1, COPIER[3]).rect(4, y, 20, 1, COPIER[0]);
    P.rect(11, y + 1, 6, 1, INK).rect(11, y + 2, 6, 1, COPIER[2]).rect(21, y + 1, 2, 1, PANEL);
  }
  P.rect(5, 30, 3, 1, INK).rect(21, 30, 3, 1, INK);
}

function copier(broken: boolean): PixelGrid {
  const P = new Painter(32, 32);
  copierBase(P);
  if (!broken) {
    // 紙の出てくる暗い口と、出てきた紙
    paint(P, box(P, 3, 12, 24, 5), (x, y) => (x < 5 || x > 23 ? COPIER[2] : y === 12 ? OUTLINE : INK));
    P.rect(7, 14, 13, 2, W0).rect(7, 16, 14, 1, STONE[1]).rect(6, 15, 1, 2, W0).rect(9, 14, 6, 1, STONE[2]);
    // 読み取りの部分と、中からもれる光
    paint(P, box(P, 2, 8, 26, 4), (x, y) => (y === 8 ? COPIER[0] : x > 25 || y === 11 ? COPIER[3] : x < 4 ? COPIER[0] : COPIER[1]), 'outline');
    P.rect(3, 9, 14, 1, LIT);
    // ふた(紙を送る部分が左に盛り上がる)
    paint(P, P.mask().poly([[2, 8], [2, 5], [4, 3], [11, 3], [13, 5], [18, 5], [18, 8]]), (x, y) => (y < 4 || (y < 6 && x > 12) ? COPIER[0] : y === 7 ? COPIER[3] : x < 4 ? COPIER[0] : COPIER[1]), 'outline');
    P.rect(5, 2, 6, 1, W0).rect(5, 5, 6, 1, INK);
    // 手前へかたむいた操作の板(画面とボタン)
    paint(P, P.mask().poly([[19, 5], [28, 5], [29, 10], [19, 10]]), (_x, y) => (y === 5 ? SCREEN : PANEL), 'outline');
    P.rect(20, 6, 4, 3, SCREEN).rect(20, 6, 2, 1, W0).rect(26, 6, 1, 2, GO_BTN).px(26, 9, W0);
    // 右の受け皿
    paint(P, P.mask().poly([[28, 17], [31, 14], [31, 16], [28, 19]]), (_x, y) => (y < 16 ? COPIER[0] : COPIER[2]), 'outline');
    return done(P);
  }
  // ふたがはね上がって折れ、真ん中がつぶれ、黒いインクの煙と紙がふき出す
  paint(P, P.mask().poly([[3, 17], [3, 13], [8, 15], [13, 18], [19, 15], [27, 11], [27, 17]]), (x, y) => (x > 24 ? COPIER[3] : y < 14 ? COPIER[0] : COPIER[2]), 'outline');
  paint(P, P.mask().poly([[6, 15], [13, 18], [23, 13], [22, 21], [15, 24], [8, 20]]), OUTLINE);
  P.line([9, 18], [14, 21], PANEL).rect(16, 18, 4, 2, COPIER[3]).px(17, 18, GO_BTN).px(12, 19, LIT).px(13, 20, FLAME);
  // ゆがんで飛び出した引き出し
  paint(P, P.mask().poly([[1, 25], [18, 23], [19, 27], [2, 29]]), (_x, y) => (y < 25 ? COPIER[0] : y > 27 ? COPIER[3] : COPIER[1]), 'outline');
  P.line([7, 26], [13, 25], INK);
  smoke(P, [[17, 13, 3.4], [21, 9, 3.2], [18, 6, 2.8], [22, 3, 2.4]], [COPIER[3], INK, INK]);
  // はね上がったふた
  paint(P, P.mask().poly([[2, 13], [7, 1], [11, 2], [6, 15]]), (x, y) => (x + y * 0.4 < 8 ? COPIER[0] : x + y * 0.4 > 10 ? COPIER[3] : COPIER[1]), 'outline');
  // 外れて垂れた操作の板
  paint(P, P.mask().poly([[24, 13], [30, 15], [29, 20], [23, 18]]), PANEL, 'outline');
  P.rect(25, 15, 3, 2, OUTLINE).px(26, 15, SCREEN).line([24, 11], [25, 13], INK);
  // 飛び散った紙
  sprite(P, 13, 1, ['.ww', 'wwg', 'ww.'], { w: W0, g: STONE[2] });
  sprite(P, 27, 6, ['ww.', 'wwg', '.wg'], { w: W0, g: STONE[2] });
  sprite(P, 25, 28, ['.wwww', 'wwggw', 'wwww.'], { w: W0, g: STONE[2] });
  sprite(P, 0, 29, ['wwww.', '.wggw'], { w: W0, g: STONE[2] });
  sprite(P, 20, 24, ['ww', 'wg', 'ww'], { w: W0, g: STONE[2] });
  return done(P);
}

// ---------------------------------------------------------------------
// 水槽 40×32(35階)。黒い台の上のガラスの箱。水、魚、水草、泡
// ---------------------------------------------------------------------
/** 水:光、明るい、ふつう、深い */
const WATER: Ramp4 = [md(5, 7, 7), md(3, 5, 7), md(2, 4, 6), md(1, 2, 4)];
const FISH = [md(7, 4, 1), md(7, 6, 2)];
const CABINET: Ramp4 = [md(3, 3, 4), md(2, 2, 3), md(1, 1, 2), OUTLINE];
const SAND = md(6, 5, 3);

function tankCabinet(P: Painter): void {
  // つやのある黒い台。扉が2枚と金の取っ手
  paint(P, box(P, 3, 22, 34, 9), (x, y) => (y === 22 ? CABINET[0] : x === 3 ? CABINET[1] : x > 34 ? CABINET[3] : CABINET[2]));
  for (const x of [5, 21]) {
    P.rect(x, 24, 14, 6, CABINET[3]).rect(x + 1, 25, 13, 5, CABINET[2]).rect(x, 30, 14, 1, CABINET[1]);
    P.line([x + 3, 29], [x + 6, 25], CABINET[1]).line([x + 4, 29], [x + 7, 25], CABINET[1]);
  }
  P.rect(17, 26, 1, 2, FISH[1]).rect(22, 26, 1, 2, FISH[1]);
}

/** 魚。k は 0 がオレンジと白のしま、1 が黄色 */
function fish(P: Painter, x: number, y: number, k: number): void {
  if (k === 0) sprite(P, x, y, ['o..oo.', 'ooWoWo', 'o.oWoo'], { o: FISH[0], W: W0 });
  else sprite(P, x, y, ['.yy.y', 'yyyyy', '.yy.y'], { y: FISH[1] });
}

function tank(broken: boolean): PixelGrid {
  const P = new Painter(40, 32);
  tankCabinet(P);
  if (!broken) {
    // 水:上から光がさし、下と右は深い色
    paint(P, box(P, 2, 3, 36, 18), (x, y) => {
      if (y < 5) return y === 3 ? WATER[0] : WATER[0];
      const ray = (x + y * 0.5) % 13;
      if (y < 14 && ray > 4 && ray < 7) return WATER[1];
      return y > 16 || x > 33 ? WATER[3] : y > 7 || x > 26 ? WATER[2] : WATER[1];
    });
    // 砂と石、水草(ゆれる2列の葉)
    paint(P, between(P, 2, 37, (x) => 19 - (x > 11 && x < 22 ? 1 : 0), () => 20), SAND);
    sprite(P, 13, 15, ['.wg..', 'wggd.', 'wggdd'], { w: W0, g: CABINET[0], d: CABINET[1] });
    const weed = (x: number, h: number): void => { for (let i = 0; i < h; i++) { const dx = [0, 0, 1, 1][i % 4]; P.px(x + dx, 18 - i, LEAF[1]).px(x + dx + 1, 18 - i, i % 2 ? LEAF[0] : LEAF[2]); } };
    weed(5, 9); weed(8, 6); weed(31, 11); weed(28, 5);
    fish(P, 18, 9, 0); fish(P, 24, 14, 1); fish(P, 10, 12, 1);
    // 泡と、ガラスの左の光
    P.px(15, 12, WATER[0]).px(14, 9, WATER[0]).px(15, 6, WATER[0]).px(16, 7, WATER[0]);
    P.rect(3, 6, 1, 11, WATER[0]).rect(4, 6, 1, 3, WATER[0]).rect(36, 6, 1, 6, WATER[1]);
    // 上と下の黒いわく(灯りのふた)
    paint(P, box(P, 1, 0, 38, 3), (_x, y) => (y === 0 ? CABINET[0] : y === 1 ? CABINET[2] : WATER[0]), 'outline');
    P.rect(1, 21, 38, 1, CABINET[1]);
    return done(P);
  }
  // 前のガラスが割れ、水がどっとあふれて台を流れ落ち、床にたまる。魚がはねる
  for (const sh of [[[2, 20], [2, 3], [5, 3], [7, 8], [5, 12], [10, 17], [9, 20]], [[38, 20], [38, 8], [35, 10], [34, 14], [30, 16], [30, 20]]] as Pt[][]) {
    const m = P.mask().poly(sh);
    paint(P, m, (_x, y) => (y > 12 ? WATER[2] : WATER[1]), 'outline');
    edgeLight(P, m, W0, WATER[3]);
  }
  paint(P, box(P, 2, 17, 36, 4), (x, y) => (y === 17 ? WATER[0] : (x * 3 + y) % 5 && y > 19 ? SAND : WATER[2]));
  P.rect(24, 15, 2, 3, LEAF[1]).px(25, 14, LEAF[0]).px(27, 16, LEAF[1]);
  // 滝のように流れる水
  const fall = P.mask().poly([[9, 18], [28, 18], [31, 22], [31, 26], [35, 31], [4, 31], [8, 26], [8, 21]]);
  paint(P, fall, (x, y) => (!fall.has(x - 1, y) || !fall.has(x - 2, y) ? WATER[0] : !fall.has(x + 1, y) || !fall.has(x + 2, y) || !fall.has(x + 3, y) ? WATER[2] : WATER[1]), 'outline');
  // 落ちる水のすじ(長さをばらばらに)と、上のふちの泡
  for (const [x, y, l] of [[13, 20, 5], [16, 23, 4], [21, 19, 7], [25, 22, 3]] as const) P.rect(x, y, 1, l, WATER[0]);
  for (const [x, y, l] of [[18, 21, 6], [27, 20, 5], [12, 26, 2]] as const) P.rect(x, y, 1, l, WATER[2]);
  P.rect(10, 18, 6, 1, W0).rect(18, 18, 3, 1, W0).rect(23, 18, 4, 1, W0);
  paint(P, P.mask().ellipse(19.5, 30, 19.5, 1.8), (x, y) => (y < 30 ? WATER[0] : y === 30 && (x < 5 || (x > 32 && x < 37)) ? W0 : WATER[1]), 'outline');
  for (const [x, y, q] of [[6, 28, 2], [11, 29, 1.8], [17, 28.4, 2.2], [23, 29, 1.8], [30, 28, 2.4]] as const) P.g.rect(Math.round(x - q), Math.round(y), Math.round(q * 2), 1, W0).rect(Math.round(x - q + 1), Math.round(y) - 1, Math.round(q * 2) - 2, 1, W0);
  for (const [x, y] of [[8, 14], [13, 11], [18, 13], [23, 10], [29, 12], [4, 26], [35, 25]] as const) P.rect(x, y, 2, 1, WATER[0]).px(x, y - 1, W0);
  fish(P, 13, 6, 0); fish(P, 30, 26, 1); fish(P, 1, 27, 1);
  // 外れたふた
  paint(P, P.mask().poly([[20, 5], [38, 0], [39, 2], [21, 8]]), (x, y) => (y < 5 - (x - 20) * 0.27 ? CABINET[0] : CABINET[2]), 'outline');
  return done(P);
}

// ---------------------------------------------------------------------
// ワインの棚 32×48(35階)。木の棚に、横に寝かせたびんが並ぶ
// ---------------------------------------------------------------------
/** びんの底の色(光、ふつう、影):緑と赤 */
const BOTTLE: Ramp[] = [[md(3, 6, 3), md(1, 4, 2), md(1, 2, 1)], [md(6, 2, 2), md(4, 0, 1), md(2, 0, 1)]];
const RACK_DARK = md(1, 0, 1);

/** 棚のわくと、ます目(4列×4段)。1ます6×9。sag は、壊れたときの棚板のずれ */
function rack(P: Painter, sag: (x: number, row: number) => number): void {
  paint(P, box(P, 2, 2, 28, 45), (x, y) => (x === 2 || y === 2 ? WOOD[0] : x < 4 || y < 5 ? WOOD[1] : x > 28 ? WOOD[3] : WOOD[2]));
  P.rect(4, 5, 24, 40, RACK_DARK).rect(2, 45, 28, 2, WOOD[3]).rect(2, 45, 26, 1, WOOD[1]);
  for (let c = 0; c <= 4; c++) P.rect(4 + c * 6 - (c === 4 ? 1 : 0), 5, 1, 40, WOOD[2]);
  for (let r = 1; r < 5; r++) for (let x = 4; x < 28; x++) {
    const y = 4 + r * 9 + Math.round(sag(x, r));
    if (y < 44) P.px(x, y, WOOD[1]).px(x, y + 1, WOOD[3]);
  }
}

/** 奥へ寝かせたびんの底(まるいガラス。左上に光) */
function bottleEnd(P: Painter, x: number, y: number, k: number): void {
  const [h, m, d] = BOTTLE[k];
  ['.hm..', 'hwmm.', 'hmdmd', '.mmd.', '..d..'].forEach((row, j) => {
    for (let i = 0; i < 5; i++) { const c = ({ h, m, d, w: GLASS } as Record<string, string>)[row[i]]; if (c) P.px(x + i, y + j, c); }
  });
}

function wine(broken: boolean): PixelGrid {
  const P = new Painter(32, 48);
  if (!broken) {
    rack(P, () => 0);
    // びん:棚板の上に2段に積む
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      if (r === 2 && c === 1) continue;
      bottleEnd(P, 5 + c * 6, 8 + r * 9, (r * 3 + c * 2 + (r >> 1)) % 3 === 0 ? 1 : (r + c) % 2);
    }
    // 棚の上のかざり板
    P.rect(4, 3, 24, 1, WOOD[0]).rect(14, 3, 4, 2, GOLDR[1]).px(14, 3, GOLDR[0]);
    return done(P);
  }
  // 棚板が真ん中で折れ、びんがなだれ落ちて割れ、赤いワインが流れ出す
  rack(P, (x, r) => (r === 4 ? 0 : Math.max(0, 8 - Math.abs(x - 16)) * (r === 2 ? 1.3 : 0.7)));
  P.rect(15, 13, 2, 32, RACK_DARK).line([10, 13], [13, 25], RACK_DARK);
  // 割れた右のわく
  P.line([27, 15], [29, 20], RACK_DARK).line([29, 20], [27, 24], RACK_DARK).line([28, 15], [30, 20], WOOD[0]);
  bottleEnd(P, 5, 8, 0); bottleEnd(P, 23, 8, 1); bottleEnd(P, 5, 17, 1); bottleEnd(P, 23, 27, 0); bottleEnd(P, 11, 22, 0);
  // ななめに落ちるびんと、流れるワイン
  sprite(P, 16, 24, ['w...', 'gm..', 'mmm.', '.mmm', '..dd'], { w: GLASS, g: BOTTLE[0][0], m: BOTTLE[0][1], d: BOTTLE[0][2] });
  const red = BOTTLE[1];
  for (const [x, y0] of [[9, 26], [14, 33], [20, 31], [25, 33]] as const) P.rect(x, y0, 2, 46 - y0, red[1]).rect(x, y0, 1, 46 - y0, red[0]);
  paint(P, P.mask().ellipse(16, 46, 16, 1.8), (x, y) => (y < 46 || (y === 46 && x > 5 && x < 13) ? red[0] : red[1]), 'outline');
  // 床で割れたびん
  sprite(P, 3, 39, ['....w.', 'gmmmw.', 'mmmdww', '.ddd.w'], { g: BOTTLE[0][0], m: BOTTLE[0][1], d: BOTTLE[0][2], w: GLASS });
  sprite(P, 22, 40, ['.w....', 'w.hmmm', 'wmmmmd', '.dddd.'], { h: red[0], m: BOTTLE[1][1], d: BOTTLE[1][2], w: GLASS });
  chips(P, [[12, 43], [18, 42], [29, 44], [1, 45]], GLASS, BOTTLE[0][0]);
  return done(P);
}

// ---------------------------------------------------------------------
// シャンパンタワー 40×48(最上階)。白いクロスのテーブルに、グラスの4段のピラミッド
// ---------------------------------------------------------------------
/** 口の広いグラス 7×6(泡の線、金色の酒、細い脚) */
const COUPE = ['wyyyyyg', 'wFFyyyg', '.wFyyg.', '..ggg..', '...g...', '..wgg..'];
const coupe = (P: Painter, x: number, y: number): void => sprite(P, x, y, COUPE, { w: W0, g: STONE[2], y: FIZZ, F: LIT });

function table(P: Painter): void {
  // 白いクロス:ひだの山は明るく、谷は影。すそは波うつ
  const cloth = between(P, 1, 38, () => 30, (x) => 46 + ((x + 1) % 8 < 4 ? 1 : 0));
  paint(P, cloth, (x, y) => {
    if (y < 32) return x < 26 ? W0 : STONE[0];
    if (y === 32) return STONE[2];
    const k = (x + (y > 38 ? 1 : 0)) % 8;
    const c = k < 1 ? STONE[2] : k < 2 ? STONE[1] : k < 5 ? W0 : STONE[0];
    return x > 32 && c === W0 ? STONE[0] : x > 32 && c === STONE[0] ? STONE[1] : c;
  });
  // 金のふち飾り
  for (let x = 1; x < 39; x++) P.px(x, 34 + [0, 1, 1, 2, 2, 2, 1, 1][x % 8], GOLDR[x < 28 ? 1 : 2]);
}

function champagne(broken: boolean): PixelGrid {
  const P = new Painter(40, 48);
  table(P);
  if (!broken) {
    // 奥のグラスから、下の段の順に積む
    for (let row = 0; row < 4; row++) {
      const n = 4 - row;
      for (let i = 0; i < n; i++) coupe(P, Math.round(16.5 - (n - 1) * 4 + i * 8), 24 - row * 6);
    }
    // いちばん上からあふれて、段を流れ落ちる酒
    P.rect(19, 3, 2, 2, W0).px(20, 2, LIT).px(18, 4, LIT).px(22, 4, LIT);
    for (const [x, y] of [[15, 9], [24, 9], [11, 15], [28, 15], [20, 14], [7, 21], [32, 21], [16, 20], [24, 20]] as const) P.px(x, y, FIZZ).px(x, y + 1, LIT);
    return done(P);
  }
  // 塔がなだれて、倒れたグラスとかけらの山。酒がテーブルのふちから流れ落ちる
  paint(P, P.mask().ellipse(19, 30, 15, 1.4), FIZZ);
  for (const [x, l] of [[8, 9], [14, 5], [22, 12], [28, 6]] as const) P.rect(x, 31, 2, l, FIZZ).rect(x, 31, 1, l, LIT).px(x, 31 + l, GOLDR[1]);
  coupe(P, 3, 24);
  const side = ['.ww...', 'wyyg..', 'yyyggg', 'wyyg.g', '.gg...'];
  sprite(P, 11, 25, side, { w: W0, y: FIZZ, g: STONE[2] });
  sprite(P, 28, 25, side.map((r) => [...r].reverse().join('')), { w: W0, y: LIT, g: STONE[2] });
  sprite(P, 19, 21, ['w....', 'wg.w.', 'gyg.g', '.gyg.', '..ggw', '.wggw', '..g..', '.wgg.'], { w: W0, y: FIZZ, g: STONE[2] });
  chips(P, [[10, 29], [17, 28], [26, 29], [35, 29], [6, 46], [16, 47], [31, 46]], W0, GLASS);
  // 飛び散るしぶき
  for (const [x, y] of [[15, 20], [24, 18], [29, 21], [11, 22], [20, 17]] as const) P.px(x, y, FIZZ).px(x + 1, y - 1, LIT);
  return done(P);
}

// ---------------------------------------------------------------------
// ピアノ 62×44(最上階)。黒いグランドピアノ。ふたが開いている
// ---------------------------------------------------------------------
/** 黒いうるし:くっきりした光、映りこみ、ふつう、影 */
const PIANO: Ramp4 = [md(5, 5, 7), md(3, 3, 5), md(1, 1, 2), OUTLINE];

/** 胴の上の線と下の線(左がけん盤、右が丸いおしり) */
const PIANO_TOP = curveY([[2, 19], [16, 18], [44, 17], [54, 18], [59, 21]]);
const PIANO_BOT = curveY([[2, 28], [24, 28], [46, 27], [55, 26], [59, 23]]);

function pianoBody(P: Painter, open: boolean): void {
  if (open) {
    // 大きなふた(裏に部屋の光が映る)と、つっかえ棒
    const lid = P.mask().poly([[13, 16], [35, 1], [46, 1], [54, 5], [57, 11], [56, 17]]);
    paint(P, lid, (x, y) => {
      const k = x - 13 - (17 - y) * 1.45;
      if (k < 2) return PIANO[0];
      const b = (x + y * 1.6) % 30;
      return b > 6 && b < 12 ? PIANO[1] : b > 14 && b < 16 ? PIANO[1] : PIANO[2];
    }, 'outline');
    // 中の金の板と弦
    paint(P, between(P, 14, 56, () => 15, () => 18), (x, y) => (y === 15 ? WOOD[1] : x % 3 === 0 ? GOLDR[2] : x < 34 ? GOLDR[0] : GOLDR[1]), 'outline');
    P.line([39, 16], [44, 5], GOLDR[1]).line([40, 16], [45, 5], WOOD[3]);
    // 楽譜の台
    paint(P, P.mask().poly([[10, 18], [13, 11], [21, 11], [19, 18]]), (x, y) => (y > 16 || x < 12 ? PIANO[2] : W0), 'outline');
    P.rect(14, 13, 5, 1, STONE[2]).rect(13, 15, 5, 1, STONE[2]);
  }
  // 胴:うるしの面に、横に長い光と、下の床の照り返し
  const body = between(P, 2, 59, PIANO_TOP, PIANO_BOT);
  paint(P, body, (x, y) => {
    const t = y - Math.round(PIANO_TOP(x));
    if (t === 0) return x < 50 ? PIANO[0] : PIANO[1];
    if (t === 1) return PIANO[2];
    if (t === 3 && x > 26 && x < 50) return PIANO[0];
    if ((t === 4 && x > 24 && x < 53) || (t === 3 && x > 50 && x < 54)) return PIANO[1];
    return !body.has(x, y + 1) ? PIANO[1] : PIANO[2];
  }, 'outline');
  // けん盤(白いけんの上に黒いけん)と、前の板の金の線
  paint(P, box(P, 1, 22, 23, 4), (x, y) => (y === 25 ? STONE[2] : x % 3 === 0 ? STONE[2] : W0), 'outline');
  for (let x = 2; x < 23; x += 3) if (x % 21 !== 11) P.rect(x + 1, 22, 1, 2, OUTLINE);
  P.rect(1, 21, 23, 1, PIANO[3]).rect(3, 27, 20, 1, PIANO[0]);
  P.rect(26, 26, 26, 1, GOLDR[2]).rect(26, 26, 12, 1, GOLDR[1]);
}

/** 下へ細くなる脚と、金の車 */
function pianoLeg(P: Painter, x: number, y: number, h: number): void {
  paint(P, P.mask().poly([[x - 2, y], [x + 3, y], [x + 2, y + h], [x - 1, y + h]]), (px) => (px < x ? PIANO[0] : px === x ? PIANO[1] : PIANO[2]), 'outline');
  P.rect(x - 1, y + h - 1, 3, 2, GOLDR[1]).px(x - 1, y + h - 1, GOLDR[0]);
}

function piano(broken: boolean): PixelGrid {
  const P = new Painter(62, 44);
  if (!broken) {
    pianoLeg(P, 8, 28, 13); pianoLeg(P, 53, 26, 15); pianoLeg(P, 38, 27, 13);
    // ペダルの柱
    paint(P, P.mask().poly([[24, 28], [30, 28], [28, 40], [26, 40]]), (x) => (x < 26 ? PIANO[1] : PIANO[2]), 'outline');
    P.rect(24, 40, 7, 1, PIANO[2]).rect(24, 41, 2, 1, GOLDR[0]).rect(27, 41, 1, 1, GOLDR[1]).rect(29, 41, 2, 1, GOLDR[1]);
    pianoBody(P, true);
    return done(P);
  }
  // 前の脚が折れてけん盤から床につっこみ、ふたが割れて落ち、弦がはじけて、けんが飛び散る
  const B = new Painter(62, 44);
  pianoLeg(B, 53, 26, 15);
  pianoBody(B, false);
  B.outline();
  P.blit(rotateGrid(B.g, -0.26, 53, 42, 55, 42), 0, 0);
  // 胴の割れ目と、とび出した弦
  const rip = P.mask().poly([[27, 20], [34, 15], [36, 21], [41, 18], [39, 26], [33, 25], [30, 30]]);
  paint(P, rip, OUTLINE);
  P.line([28, 20], [34, 15], WOOD[0]).line([31, 28], [34, 24], WOOD[1]).line([36, 21], [41, 18], WOOD[0]);
  for (const pts of [[[31, 22], [28, 13], [31, 7], [28, 3]], [[34, 21], [36, 11], [33, 6]], [[36, 23], [43, 13], [41, 8]]] as Pt[][]) {
    for (let i = 0; i + 1 < pts.length; i++) P.line(pts[i], pts[i + 1], i % 2 ? GOLDR[0] : GOLDR[1]);
  }
  // まっ二つのふた
  paint(P, P.mask().poly([[23, 43], [29, 35], [45, 36], [41, 40], [44, 43]]), (x, y) => (y < 37 ? PIANO[0] : (x + y) % 17 < 5 ? PIANO[1] : PIANO[2]), 'outline');
  P.line([44, 37], [41, 40], WOOD[1]).line([41, 40], [43, 42], WOOD[1]);
  // 折れた脚
  paint(P, P.mask().poly([[0, 41], [10, 39], [10, 42], [0, 43]]), (_x, y) => (y < 41 ? PIANO[0] : PIANO[2]), 'outline');
  P.rect(0, 41, 2, 2, GOLDR[1]).px(10, 39, WOOD[0]).px(10, 41, WOOD[0]);
  // 飛び散ったけん
  for (const [x, y, r] of [[13, 41, 0], [19, 42, 1], [2, 34, 2], [7, 30, 2], [47, 41, 0], [56, 42, 1], [18, 38, 2]] as const) {
    sprite(P, x, y, [['www', '..g'], ['wwg'], ['w', 'w', 'g']][r], { w: W0, g: STONE[2] });
  }
  return done(P);
}

// ---------------------------------------------------------------------
// シャンデリア 56×34。0:ふつう、1:念力で浮く(炎が紫)、2:落ちて壊れた
// ---------------------------------------------------------------------
/** 金の輪(横から見た平たい輪)。奥のふちは暗く見える */
function hoop(P: Painter, y: number, rx: number): void {
  const m = P.mask().ellipse(27.5, y, rx, 2.6);
  paint(P, m, (x, yy) => (yy < y - 1 ? GOLDR[2] : yy < y && Math.abs(x - 27.5) < rx - 3 ? OUTLINE : yy <= y ? goldAt((x - 27.5) / rx) : GOLDR[2]), 'outline');
}

/** ろうそく(白)と受け皿と炎 */
function candle(P: Painter, x: number, y: number, h: number, flame: [string, string]): void {
  P.rect(x - 1, y, 4, 1, GOLDR[0]).px(x + 2, y, GOLDR[2]);
  P.rect(x, y - h, 1, h, W0).rect(x + 1, y - h, 1, h, STONE[2]);
  P.px(x, y - h - 1, flame[1]).px(x + 1, y - h - 1, flame[0]).px(x, y - h - 2, flame[1]).px(x + 1, y - h - 2, flame[0]).px(x, y - h - 3, flame[0]);
}

function chandelierArt(psy: boolean): PixelGrid {
  const P = new Painter(56, 34);
  const flame: [string, string] = psy ? [PSY[1], PSY[0]] : [FLAME, LIT];
  // つり下げる棒(ふつうは天井の鎖へつながる。浮いたコマは切れている)と、真ん中の飾り柱
  P.rect(27, psy ? 2 : 0, 2, 12, GOLDR[1]).rect(28, psy ? 2 : 0, 1, 12, GOLDR[2]);
  paint(P, P.mask().ellipse(27.5, 6, 2.6, 2), (x, y) => goldAt((x - 27.5) / 2.6 + (y - 6) * 0.1), 'outline');
  paint(P, P.mask().poly([[25, 13], [31, 13], [29, 17], [32, 21], [24, 21], [26, 17]]), (x) => goldAt((x - 27.5) / 4), 'outline');
  // 上の輪から下の輪へたれる、ガラス玉のつらなり
  for (const s of [-1, 1]) for (const [x0, x1, sag] of [[11, 24, 2.5], [6, 16, 2], [2, 7, 1]] as const) for (let i = 0; i <= 14; i++) {
    const t = i / 14, x = 27.5 + s * (x0 + (x1 - x0) * t), y = 12 + t * 10 + Math.sin(t * Math.PI) * sag;
    P.px(x, y, i % 2 ? W0 : md(3, 5, 6));
  }
  hoop(P, 11, 12);
  for (const x of [17, 23, 31, 37]) candle(P, x, 10, 3, flame);
  hoop(P, 23, 25);
  for (const x of [4, 11, 18, 36, 43, 50]) candle(P, x, 22, 5, flame);
  // 輪の下にたれる、しずくの形のガラス
  for (let i = 0; i < 9; i++) {
    const x = 5 + i * 5 + (i > 4 ? 1 : 0) + (i === 4 ? 1 : 0), l = i % 2 ? 2 : 3;
    if (Math.abs(x - 27.5) < 6) continue;
    P.px(x, 26, GOLDR[2]).rect(x, 27, 1, l, GLASS).px(x, 26 + l, W0).px(x + 1, 26 + l, md(3, 5, 6));
  }
  // 真ん中の下のガラスのかたまり
  paint(P, P.mask().poly([[21, 26], [35, 26], [31, 30], [28.5, 32.5], [27.5, 32.5], [25, 30]]), (x, y) => (x % 3 === 0 ? md(3, 5, 6) : y === 26 || x < 25 ? W0 : x < 31 ? GLASS : STONE[2]), 'outline');
  P.rect(20, 25, 16, 1, GOLDR[2]);
  P.outline();
  if (psy) {
    // 念力:形のまわりを紫で1ドットふちどる(ふち色の外側)
    const g = P.g;
    const add: Pt[] = [];
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
      if (g.get(x, y)) continue;
      if (g.get(x - 1, y) || g.get(x + 1, y) || g.get(x, y - 1) || g.get(x, y + 1)) add.push([x, y]);
    }
    for (const [x, y] of add) g.px(x, y, y < 12 && x < 40 ? PSY[0] : PSY[1]);
  }
  return P.g;
}

function chandelierBroken(): PixelGrid {
  const P = new Painter(56, 34);
  // 床にたたきつけられた形。上の真ん中を基準に置くので、落ちた場所ではコードで下へずらす。
  // 下の輪は床でひしゃげ、上の輪は柱が折れてその上に落ちる。ヒーローの前に置かれるので、低くつぶれた形にする
  const upper = new Painter(56, 34);
  paint(upper, box(upper, 26, 7, 4, 6), (x) => goldAt((x - 27.5) / 2), 'outline');
  paint(upper, upper.mask().ellipse(27.5, 7, 3, 2.2), (x) => goldAt((x - 27.5) / 3), 'outline');
  hoop(upper, 13, 13);
  upper.rect(17, 9, 1, 3, W0).rect(18, 9, 1, 3, STONE[2]).rect(35, 8, 1, 4, W0).rect(36, 8, 1, 4, STONE[2]);
  upper.outline();
  const lower = new Painter(56, 34);
  hoop(lower, 26, 23);
  lower.outline();
  P.blit(rotateGrid(lower.g, 0.09, 27, 26, 27, 27), 0, 0);
  P.blit(rotateGrid(upper.g, 0.3, 27, 13, 26, 22), 0, 0);
  // 下の輪の手前のふち(上の輪の根元をかくす)
  for (let x = 6; x < 49; x++) {
    const y = Math.round(27 + (x - 27) * 0.09 + Math.sqrt(Math.max(0, 1 - ((x - 27.5) / 23) ** 2)) * 1.6);
    P.px(x, y, goldAt((x - 27.5) / 23)).px(x, y + 1, GOLDR[2]).px(x, y + 2, OUTLINE);
  }
  // 折れたろうそく
  sprite(P, 5, 21, ['w...', 'wwg.', '.wwg', '..gg'], { w: W0, g: STONE[2] });
  sprite(P, 2, 30, ['wwwwg', 'gggg.'], { w: W0, g: STONE[2] });
  sprite(P, 47, 31, ['.wwwg', 'wwgg.'], { w: W0, g: STONE[2] });
  // ガラス玉の山と、床に散ったかけら
  paint(P, P.mask().poly([[13, 33], [17, 30], [25, 28], [33, 31], [36, 33]]), (x, y) => { const k = (x + (y % 2) * 2) % 5; return k === 4 ? md(3, 5, 6) : k < 2 && y < 32 ? W0 : GLASS; }, 'outline');
  chips(P, [[9, 32], [40, 33], [44, 32], [54, 32], [46, 23], [51, 25]], W0, GLASS);
  return done(P);
}

// ---------------------------------------------------------------------
// 机 40×32(天板と前の板)。ボス戦で念力で投げる家具に使う
// ---------------------------------------------------------------------
/**
 * 机。w×h の大きさで、天板の上の面はどちらの机も上から3〜4段目。
 * dx は引き出しの左の端、rows は引き出しの上の端の行、dh は引き出しの高さ
 */
function deskArt(w: number, h: number, dx: number, rows: number[], dh: number): PixelGrid {
  const P = new Painter(w, h);
  const top = 3, front = h > 24 ? 8 : 7, legR = w - 5;
  // 前の板(奥まった、うす暗い所)と、左の脚の板、右の引き出しの箱
  P.rect(3, front, w - 6, h - front - 1, WOOD[3]);
  paint(P, box(P, 4, front, dx - 6, h - front - 3), (x, y) => (y === front ? OUTLINE : y === front + 1 ? WOOD[3] : x % 7 === 5 ? WOOD[3] : WOOD[2]));
  P.rect(3, front, 1, h - front - 1, WOOD[1]).rect(4, front, 1, h - front - 1, WOOD[2]);
  P.rect(dx - 2, front, legR - dx + 4, h - front - 1, WOOD[2]).rect(dx - 2, front, 1, h - front - 1, WOOD[1]).rect(w - 4, front, 1, h - front - 1, WOOD[3]);
  P.rect(dx - 2, front, legR - dx + 4, 1, WOOD[3]);
  // 引き出し(上と左のふちに光、下と右に影)と、金の取っ手
  for (const y of rows) {
    const m = box(P, dx, y, legR - dx + 1, dh);
    paint(P, m, WOOD[1]);
    edgeLight(P, m, WOOD[0], WOOD[3], true);
    const cx = Math.round((dx + legR) / 2);
    P.rect(cx - 1, y + (dh >> 1), 3, 1, GOLD[1]).px(cx - 1, y + (dh >> 1), GOLD[0]);
    if (dh > 4) P.rect(cx - 1, y + (dh >> 1) + 1, 3, 1, WOOD[3]);
  }
  // 天板:上の面(明るい。木目)と、前のふち
  paint(P, box(P, 1, top, w - 2, front - top), (x, y) => (y === top ? WOOD[0] : y === top + 1 ? ((x + 3) % 11 < 3 ? WOOD[0] : WOOD[1]) : y === front - 1 ? WOOD[3] : x > w - 5 ? WOOD[2] : WOOD[1]), 'outline');
  return done(P);
}

const desk = (): PixelGrid => deskArt(40, 32, 24, [10, 17, 24], 6);

/** 仕分けの画面の小さな机 26×20。仕分けの画面では2倍で置く */
const sideDesk = (): PixelGrid => deskArt(26, 20, 15, [9, 14], 4);

// ---------------------------------------------------------------------
// エレベーターの扉の1枚 15×114(銀の板。右はしに合わせ目の影、上下に細い溝)
// ---------------------------------------------------------------------
const STEEL: Ramp4 = [md(7, 7, 7), md(6, 6, 6), md(5, 5, 5), md(3, 3, 4)];

function liftDoor(): PixelGrid {
  const g = new PixelGrid(15, 114);
  // みがいた鉄板:左に光、右へ行くほど暗い。大きなななめの映りこみが2本
  for (let y = 0; y < 114; y++) for (let x = 0; x < 15; x++) {
    let c = x < 1 ? STEEL[0] : x < 3 ? STEEL[1] : x === 13 ? STEEL[3] : x === 14 ? OUTLINE : STEEL[2];
    const k = x + (y - 14) * 0.45;
    if (x > 2 && x < 13 && ((k > 10 && k < 20) || (k > 23 && k < 25) || (k > 40 && k < 44))) c = STEEL[1];
    g.px(x, y, c);
  }
  // 腰の高さの溝と、下のけとばし板(ねじ)
  g.rect(1, 62, 12, 1, STEEL[3]).rect(1, 63, 12, 1, STEEL[0]);
  g.rect(1, 92, 12, 1, STEEL[3]).rect(1, 93, 12, 1, STEEL[0]).rect(1, 109, 12, 2, STEEL[3]);
  for (const y of [96, 106]) for (const x of [3, 10]) g.px(x, y, STEEL[3]).px(x, y + 1, STEEL[0]);
  g.rect(0, 0, 15, 1, OUTLINE).rect(0, 1, 13, 1, STEEL[3]).rect(0, 113, 15, 1, OUTLINE);
  return g;
}

export function buildProps4(): Record<string, PixelGrid[][]> {
  const two = (f: (b: boolean) => PixelGrid): PixelGrid[][] => [[f(false), f(true)]];
  return {
    prop_sofa: [[sofa(0), sofa(1), sofa(2), sofa(3)]],
    prop_plant: two(plant),
    prop_flowers: two(flowers),
    prop_copier: two(copier),
    prop_tank: two(tank),
    prop_wine: two(wine),
    prop_champagne: two(champagne),
    prop_piano: two(piano),
    prop_chandelier: [[chandelierArt(false), chandelierArt(true), chandelierBroken()]],
    tw_desk: [[desk()]],
    tw_desk_s: [[sideDesk()]],
    tw_lift_door: [[liftDoor()]]
  };
}
