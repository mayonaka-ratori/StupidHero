// ステージ2の物:ギャングのワゴン、女ボスの高級車(4コマずつ)と、柱、料金所のバー、三角コーン、消火器の箱(ふつうと壊れた)。
import { md, OUTLINE, PixelGrid } from '../lib';
import { type Mask, Painter, type Pt, type Ramp, sprite } from '../world/pix';
import { between, box, chips, curveY, dentAt, edgeLight, paint, smoke, tent, warp, wheel, wheelArch, type WheelLook } from '../world/propKit';

const METAL: Ramp = [md(6, 6, 6), md(4, 4, 5), md(3, 3, 4)];
const WHITE = md(7, 7, 7);
const HEAD = md(7, 7, 4);
const TAIL = md(7, 1, 1), TAIL_D = md(4, 0, 1);
const RUBBER = md(1, 1, 1);

/** 塗ってあるドットの形 */
function solid(P: Painter): Mask {
  const m = P.mask();
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) if (P.g.get(x, y)) m.set(x, y);
  return m;
}

/** 割れた窓:中は真っ暗で、ふちにガラスのとげが残る */
function brokenGlass(P: Painter, glass: Mask, shards: Pt[][], c: string, hi: string): void {
  paint(P, glass, OUTLINE, 'outline');
  for (const sh of shards) {
    const m = P.mask().poly(sh).intersect(glass);
    paint(P, m, c);
    edgeLight(P, m, hi, null, true);
  }
}

// ---------------------------------------------------------------------
// ギャングのワゴン 128×64(基準:下の真ん中)
// ---------------------------------------------------------------------
/** 黒っぽい塗装:光、明るい、ふつう、暗い、いちばん暗い */
const VAN = [md(5, 5, 6), md(3, 3, 4), md(2, 2, 3), md(1, 1, 2), RUBBER] as const;
const STRIPE = md(6, 1, 1), STRIPE_D = TAIL_D;
const TINT: Ramp = [md(3, 4, 5), md(1, 2, 3), md(1, 1, 2)];
const VAN_WHEEL: WheelLook = { tire: RUBBER, tireHi: VAN[1], rim: METAL, hole: OUTLINE, spokes: 6 };

/** 車体の上の線(後ろ、屋根、前の窓、短いボンネット) */
const VAN_TOP = curveY([[3, 24], [4, 14], [6, 8], [10, 5], [20, 4], [92, 4], [101, 6], [107, 13], [114, 25], [120, 28], [124, 33], [125, 40]]);
const VAN_WINDOWS: Pt[][] = [
  [[9, 24], [10, 13], [13, 11], [31, 11], [31, 24]],
  [[38, 24], [38, 11], [84, 11], [84, 24]],
  [[92, 25], [92, 11], [99, 11], [102, 13], [109, 25]]
];

function vanBody(broken: boolean): PixelGrid {
  const P = new Painter(128, 64);
  const body = between(P, 3, 125, VAN_TOP, () => 53);
  paint(P, body, (x, y) => {
    const t = y - Math.round(VAN_TOP(x));
    if (t <= 0) return VAN[0];
    if (t <= 2) return VAN[1];
    // 屋根のふちの雨どいと、その下の影
    if (y === 8 && x < 100) return VAN[0];
    if (y === 9 && x < 100) return VAN[3];
    if (x > 122) return VAN[3];
    if (x < 5) return VAN[1];
    // 肩の光、赤い線、腰の折り目
    if (y === 27 && x < 112) return VAN[0];
    if (y === 31 || y === 32) return STRIPE;
    if (y === 33) return STRIPE_D;
    if (y < 34) return VAN[2];
    if (y < 40) return VAN[2];
    if (y === 40) return VAN[0];
    if (y < 46) return VAN[3];
    // すそは地面の照り返しで少し明るい
    if (y < 49) return VAN[2];
    return y < 51 ? VAN[3] : VAN[4];
  });
  // 横のドア(引き戸)と前のドア。線の右のふちに光
  const seam = (x: number, y0: number, y1: number): void => { P.rect(x, y0, 1, y1 - y0 + 1, OUTLINE).rect(x + 1, y0 + 1, 1, y1 - y0 - 1, VAN[1]); };
  seam(34, 10, 51); seam(88, 10, 50);
  P.line([112, 27], [112, 38], OUTLINE).line([112, 38], [109, 44], OUTLINE);
  // 引き戸のレールと取っ手
  P.rect(5, 36, 29, 1, OUTLINE).rect(5, 37, 29, 1, VAN[1]);
  for (const x of [79, 92]) P.rect(x, 36, 6, 2, OUTLINE).rect(x, 36, 5, 1, METAL[1]);
  // 窓(黒いゴムのわくとスモーク)
  const glass = P.mask();
  for (const w of VAN_WINDOWS) glass.union(P.mask().poly(w));
  if (!broken) {
    paint(P, glass, (x, y) => (!glass.has(x, y - 2) || !glass.has(x - 1, y) ? TINT[2] : TINT[1]), 'outline');
    // 中の人影(ギャングの頭が2つ)
    for (const x of [58, 74]) paint(P, P.mask().ellipse(x, 18, 2.6, 3).union(P.mask().ellipse(x, 25, 5, 3.6)).intersect(glass), TINT[2]);
    // 映りこみの帯
    for (const [x0, w] of [[17, 4], [23, 1], [46, 5], [53, 1], [67, 3], [97, 4]] as const) glass.each((x, y) => {
      const k = x - x0 + (y - 12) * 0.6;
      if (k >= 0 && k < w && glass.has(x, y - 1)) P.px(x, y, TINT[0]);
    });
    for (const x of [19, 49, 99]) P.line([x, 13], [x - 2, 16], WHITE);
  } else {
    brokenGlass(P, glass, [
      [[38, 11], [48, 11], [42, 14], [38, 20]], [[38, 24], [42, 19], [46, 24]], [[84, 24], [84, 15], [80, 20], [76, 24]], [[60, 24], [63, 18], [68, 24]], [[84, 11], [74, 11], [80, 14]],
      [[92, 25], [92, 17], [97, 25]], [[109, 25], [101, 25], [104, 17]], [[31, 24], [31, 15], [26, 24]], [[9, 24], [10, 14], [15, 24]], [[14, 11], [24, 11], [18, 15]]
    ], TINT[1], TINT[0]);
  }
  return P.g;
}

/** 銀のバンパー(上に光、真ん中に黒いゴム)。左上から右上への線にそって、厚さ6で描く */
function bumper(P: Painter, a: Pt, b: Pt, r: Ramp, hi: string, h = 6): void {
  const slope = (b[1] - a[1]) / (b[0] - a[0]);
  const m = P.mask();
  for (let x = a[0]; x <= b[0]; x++) for (let k = 0; k < h; k++) m.set(x, Math.round(a[1] + (x - a[0]) * slope) + k);
  paint(P, m, (x, y) => {
    const k = y - Math.round(a[1] + (x - a[0]) * slope);
    return k === 0 ? hi : k === 1 ? r[0] : k === 2 ? r[1] : k === 3 && h > 5 ? OUTLINE : r[2];
  }, 'outline');
}

function van(state: 0 | 1 | 2 | 3): PixelGrid {
  if (state === 3) return vanWreck();
  const P = new Painter(128, 64);
  const bob = state === 1 ? -1 : 0;
  P.blit(vanBody(false), 0, bob);
  const body = solid(P);
  for (const cx of [26, 101]) wheelArch(P, body, cx, 53 + bob, 11, VAN[0], VAN[4], OUTLINE);
  P.rect(38, 54 + bob, 52, 2, OUTLINE);
  // 四角いライトと、だいだい色のない細長い尾灯
  paint(P, box(P, 119, 34 + bob, 5, 6), (x, y) => (x < 121 && y < 37 + bob ? WHITE : HEAD), 'outline');
  paint(P, box(P, 3, 34 + bob, 3, 9), (_x, y) => (y === 34 + bob ? WHITE : y < 40 + bob ? TAIL : TAIL_D), 'outline');
  bumper(P, [1, 47 + bob], [11, 47 + bob], METAL, WHITE);
  bumper(P, [116, 47 + bob], [126, 47 + bob], METAL, WHITE);
  // 横の鏡
  paint(P, box(P, 105, 20 + bob, 5, 7), (x, y) => (x === 105 || y === 20 + bob ? VAN[0] : VAN[2]), 'outline');
  // 走るときは、スポークを回す
  const spin = [0.3, 0, 0.52][state];
  wheel(P, 26, 53, 9.4, VAN_WHEEL, spin);
  wheel(P, 101, 53, 9.4, VAN_WHEEL, spin);
  if (state === 1) smoke(P, [[2, 57, 3.2]], METAL);
  if (state === 2) smoke(P, [[1, 53, 2], [3, 57, 2.6]], METAL);
  P.outline();
  return P.g;
}

/**
 * 壊れたワゴン:一目で壊れたと分かるように、屋根がV字につぶれ、窓は全部割れ、後ろがつぶれ、
 * 引き戸が外れかけ、前のタイヤがパンクして前のめりに傾き、バンパーが落ちかけている
 */
function vanWreck(): PixelGrid {
  const P = new Painter(128, 64);
  const lean = (x: number): number => Math.max(0, x - 30) * 0.055;
  P.blit(warp(vanBody(true), (x, y) => {
    // 後ろの真ん中あたりがへこんで、しわが寄る
    const sx = x < 24 ? x - (24 - x) * 0.45 * tent(y, 30, 22) : x > 108 ? 108 + (x - 108) * 1.15 : x;
    let sy = y - lean(x);
    const drop = 11 * tent(x, 62, 40);
    if (sy < 27) sy = 27 - ((27 - sy) * 23) / (23 - drop);
    return [sx, sy];
  }), 0, 0);
  const body = solid(P);
  // 外れかけた引き戸:真っ暗なすき間と、こちらへ倒れてきた板の光るふち
  paint(P, P.mask().poly([[86, 14], [92, 15], [92, 54], [87, 54]]).intersect(body), OUTLINE);
  P.line([85, 17], [86, 53], VAN[0]).line([84, 18], [85, 53], VAN[1]);
  // 横腹の大きなへこみと、すれたきず
  dentAt(P, 60, 41, 13, 8, [VAN[4], VAN[3], VAN[2], VAN[0]]);
  P.line([40, 30], [52, 35], VAN[0]).line([40, 31], [52, 36], VAN[4]).line([70, 46], [82, 50], VAN[0]);
  // 後ろのしわ
  P.line([6, 20], [15, 25], VAN[0]).line([7, 22], [15, 26], OUTLINE).line([9, 34], [18, 41], OUTLINE).line([9, 33], [18, 40], VAN[0]);
  for (const cx of [26, 101]) wheelArch(P, body, cx, cx < 50 ? 53 : 55, 11, VAN[0], VAN[4], OUTLINE);
  P.line([38, 54], [89, 57], OUTLINE).line([38, 55], [89, 58], OUTLINE);
  // 割れたライトと、垂れたバンパー
  paint(P, box(P, 115, 39, 5, 6), OUTLINE, 'outline');
  P.px(116, 40, HEAD).px(118, 43, WHITE).px(117, 42, METAL[2]);
  bumper(P, [1, 57], [12, 51], METAL, WHITE, 5);
  bumper(P, [111, 52], [125, 58], METAL, WHITE, 5);
  wheel(P, 26, 53, 9.4, VAN_WHEEL, 0.4);
  wheel(P, 102, 53, 9.4, VAN_WHEEL, 1.1, true);
  chips(P, [[84, 62], [87, 61]], TINT[0], TINT[1]);
  P.outline();
  return P.g;
}

// ---------------------------------------------------------------------
// 女ボスの高級車 128×56(基準:下の真ん中)。長いボンネットと金のグリルの、真珠色の車。紫のスモーク
// ---------------------------------------------------------------------
/** 真珠色の塗装:光、明るい、ふつう、紫がかった影、いちばん暗い */
const PEARL = [WHITE, md(6, 6, 7), md(5, 5, 6), md(4, 3, 5), md(2, 1, 3)] as const;
const GOLD: Ramp = [md(7, 7, 3), md(7, 5, 1), md(5, 3, 0)];
const PTINT: Ramp = [PEARL[3], PEARL[4], md(1, 0, 2)];
const BOSS_WHEEL: WheelLook = { tire: RUBBER, tireHi: PTINT[2], rim: GOLD, hole: PTINT[1], wall: WHITE, spokes: 5 };

/** 車体の上の線(後ろのトランク、低い屋根、ねた前の窓、長くて平らなボンネット) */
const BOSS_TOP = curveY([[2, 25], [4, 21], [10, 19], [26, 18], [32, 15], [41, 8], [50, 6], [66, 6], [73, 8], [84, 17], [88, 18], [112, 19], [119, 21], [121, 24], [122, 40]]);
/** 前のフェンダーから後ろへ流れる、横腹の折り目 */
const BOSS_LINE = curveY([[3, 27], [30, 26], [44, 29], [62, 31], [84, 28], [104, 24], [122, 25]]);
const BOSS_WINDOWS: Pt[][] = [
  [[36, 18], [44, 10], [48, 9], [57, 9], [57, 18]],
  [[61, 18], [61, 9], [67, 9], [71, 11], [79, 18]]
];

function bossBody(broken: boolean): PixelGrid {
  const P = new Painter(128, 56);
  const body = between(P, 2, 122, BOSS_TOP, () => 46);
  paint(P, body, (x, y) => {
    const t = y - Math.round(BOSS_TOP(x)), k = y - Math.round(BOSS_LINE(x));
    if (t <= 0) return PEARL[0];
    // 上を向いた面は白
    if (t <= 2 && y < 24) return PEARL[0];
    if (y < 19) return PEARL[1];
    // 金の線とすそ
    if (y === 41) return GOLD[1];
    if (y === 42) return GOLD[2];
    if (y > 42) return y < 45 ? PEARL[3] : PEARL[4];
    if (x > 120) return PEARL[3];
    // 折り目:上は明るく、線に光、下は影、そこから下へだんだん明るい(地面の照り返し)
    if (k < -1) return PEARL[1];
    if (k <= 0) return PEARL[0];
    if (k <= 2) return PEARL[3];
    if (k <= 6) return PEARL[2];
    return y > 38 ? PEARL[2] : PEARL[1];
  });
  // トランクとボンネットの板の線、ドア
  P.line([6, 22], [30, 21], PEARL[3]).line([87, 22], [118, 23], PEARL[3]);
  const seam = (x: number, y0: number, y1: number): void => { P.rect(x, y0, 1, y1 - y0 + 1, PEARL[4]).rect(x + 1, y0 + 1, 1, y1 - y0 - 1, PEARL[0]); };
  seam(59, 19, 40); seam(83, 20, 37);
  P.line([37, 20], [37, 30], PEARL[4]).line([37, 30], [33, 35], PEARL[4]);
  for (const x of [51, 74]) P.rect(x, 23, 6, 1, GOLD[0]).rect(x, 24, 6, 1, GOLD[2]);
  // 窓(紫のスモークと金のふち)
  const glass = P.mask();
  for (const w of BOSS_WINDOWS) glass.union(P.mask().poly(w));
  if (!broken) {
    paint(P, glass, (x, y) => (!glass.has(x, y - 2) ? PTINT[2] : PTINT[1]), 'outline');
    for (const [x0, w] of [[48, 4], [54, 1], [66, 4], [72, 1]] as const) glass.each((x, y) => {
      const k = x - x0 + (y - 10) * 0.9;
      if (k >= 0 && k < w && glass.has(x, y - 1)) P.px(x, y, PTINT[0]);
    });
    P.line([50, 11], [47, 14], WHITE).line([68, 11], [65, 14], WHITE);
  } else {
    brokenGlass(P, glass, [[[45, 9], [54, 9], [46, 13], [40, 18]], [[57, 18], [57, 13], [52, 18]], [[61, 9], [68, 9], [61, 15]], [[79, 18], [71, 11], [73, 18]]], PTINT[1], PTINT[0]);
  }
  P.rect(35, 19, 24, 1, GOLD[1]).rect(60, 19, 22, 1, GOLD[1]);
  // 前の窓(ななめに見える細いガラス)
  P.line([75, 11], [82, 17], broken ? OUTLINE : PTINT[0]);
  return P.g;
}

function bosscar(state: 0 | 1 | 2 | 3): PixelGrid {
  const P = new Painter(128, 56);
  const broken = state === 3;
  // エンジンをふかすと車体だけが揺れる(タイヤは地面に着いたまま)
  const [ox, oy] = ([[0, 0], [-1, -1], [1, 0], [0, 0]] as Pt[])[state];
  let g = bossBody(broken);
  if (broken) g = warp(g, (x, y) => {
    const drop = 7 * tent(x, 56, 26);
    let sy = y;
    if (y < 19) sy = 19 - ((19 - y) * 13) / (13 - drop);
    else if (x > 88) sy = y - (x - 88) * 0.09;
    return [x > 100 ? 100 + (x - 100) * 1.2 : x, sy];
  });
  P.blit(g, ox, oy);
  const body = solid(P);
  const wx = [23, 101] as const;
  for (const cx of wx) wheelArch(P, body, cx + ox, 45 + oy, 10.6, PEARL[0], PEARL[3], OUTLINE);
  P.rect(35 + ox, 47 + oy, 54, 1, OUTLINE);
  if (!broken) {
    // 前に立つ金のグリルと、羽の飾り
    paint(P, box(P, 119 + ox, 21 + oy, 5, 18), (x, y) => (y === 21 + oy ? WHITE : (x - ox) % 2 ? GOLD[1] : y < 28 + oy ? GOLD[0] : GOLD[2]), 'outline');
    P.rect(120 + ox, 17 + oy, 2, 3, GOLD[1]).px(120 + ox, 16 + oy, WHITE).px(121 + ox, 16 + oy, GOLD[0]).px(119 + ox, 18 + oy, GOLD[0]).px(118 + ox, 17 + oy, GOLD[0]).px(122 + ox, 18 + oy, GOLD[2]).px(123 + ox, 17 + oy, GOLD[2]);
    // まるいライト
    paint(P, P.mask().ellipse(115 + ox, 28 + oy, 2.6, 3.2), (x, y) => (x + y < 142 + ox + oy ? WHITE : HEAD), 'outline');
    bumper(P, [1 + ox, 39 + oy], [11 + ox, 39 + oy], GOLD, WHITE, 5);
    bumper(P, [114 + ox, 39 + oy], [126 + ox, 39 + oy], GOLD, WHITE, 5);
  } else {
    // 山なりに開いたボンネットと、中の黒いエンジン
    paint(P, P.mask().poly([[86, 19], [97, 11], [116, 22], [116, 27], [90, 25]]), OUTLINE, 'outline');
    P.rect(98, 18, 6, 4, METAL[2]).rect(99, 18, 4, 1, PEARL[2]).rect(107, 20, 4, 3, METAL[2]);
    paint(P, P.mask().poly([[84, 17], [86, 14], [108, 1], [111, 3], [87, 19]]), (x, y) => { const k = y - 16.5 + (x - 85) * 0.6; return k < 0 ? PEARL[0] : k < 1.6 ? PEARL[1] : PEARL[3]; }, 'outline');
    // 曲がったグリル、割れたライト、落ちかけた金のバンパー、横腹のへこみ
    paint(P, P.mask().poly([[114, 25], [118, 23], [122, 38], [118, 40]]), (x, y) => ((x + (y >> 3)) % 2 ? GOLD[1] : GOLD[2]), 'outline');
    paint(P, P.mask().ellipse(110, 32, 2.6, 3), OUTLINE, 'outline');
    P.px(109, 31, WHITE).px(111, 33, HEAD);
    bumper(P, [1, 39], [11, 39], GOLD, WHITE, 5);
    bumper(P, [111, 43], [125, 49], GOLD, WHITE, 4);
    dentAt(P, 68, 34, 11, 6.5, [PEARL[4], PEARL[3], PEARL[2], PEARL[0]]);
    P.line([34, 27], [54, 34], PEARL[4]).line([34, 28], [54, 35], PEARL[0]).line([38, 33], [50, 38], PEARL[4]);
  }
  // 縦に長い尾灯
  paint(P, box(P, 2 + ox, 25 + oy, 2, 10), (_x, y) => (y === 25 + oy ? WHITE : TAIL), 'outline');
  wheel(P, wx[0], 46, 9, BOSS_WHEEL, 0.3 + state * 0.42);
  wheel(P, wx[1], 46, 9, BOSS_WHEEL, 0.3 + state * 0.42, broken);
  // エンジンをふかす:後ろの煙
  const EXHAUST: Ramp = [PEARL[1], PEARL[2], PEARL[3]];
  if (state === 1) smoke(P, [[3, 49, 3.4]], EXHAUST);
  if (state === 2) smoke(P, [[2, 44, 2.2], [4, 49, 2.8]], EXHAUST);
  P.outline();
  return P.g;
}

// ---------------------------------------------------------------------
// 柱 32×96(基準:下の真ん中)
// ---------------------------------------------------------------------
/** コンクリート:光、明るい、ふつう、暗い、いちばん暗い */
const CONC = [md(6, 6, 6), md(5, 5, 5), md(4, 4, 4), md(3, 3, 3), md(2, 2, 3)] as const;
const CONC3: Ramp = [CONC[0], CONC[2], CONC[3]];
const HAZ_Y = md(7, 6, 1), HAZ_YD = md(5, 4, 0), HAZ_K = md(1, 1, 1);
const PLATE = md(2, 3, 6);
const RUST = md(4, 2, 1);

function pillar(broken: boolean): PixelGrid {
  const P = new Painter(32, 96);
  const x0 = 5, w = 22, turn = x0 + 16;
  // 四角い柱:左の角を落とした細い面が光り、正面はふつう、右の面は影
  P.fill(box(P, x0, 0, w, 96), CONC[2], { sep: 'none', flat: true });
  P.rect(x0, 0, 1, 96, CONC[1]).rect(x0 + 1, 0, 2, 96, CONC[0]).rect(x0 + 3, 0, 1, 96, CONC[1]);
  P.rect(turn, 0, 6, 96, CONC[3]).rect(turn, 0, 1, 96, CONC[1]).rect(x0 + w - 1, 0, 1, 96, CONC[4]);
  // 天井のそばは暗い
  P.rect(x0, 0, w, 2, CONC[4]).rect(x0 + 1, 2, 15, 1, CONC[3]).rect(turn, 2, 6, 1, CONC[4]);
  // 型わくの継ぎ目(上に影、下に光)と、とめ金具の穴
  for (const y of [21, 49]) P.rect(x0 + 1, y, 15, 1, CONC[3]).rect(x0 + 1, y + 1, 15, 1, CONC[0]).rect(turn, y, 6, 1, CONC[4]);
  for (const y of [9, 42, 63]) for (const x of [x0 + 6, x0 + 12]) P.rect(x, y, 2, 1, CONC[4]).px(x, y + 1, CONC[4]).px(x + 1, y + 1, CONC[3]).rect(x, y + 2, 2, 1, CONC[0]);
  // コンクリートのむらと、水のたれたしみ
  P.rect(x0 + 4, 16, 3, 1, CONC[1]).rect(x0 + 4, 17, 5, 1, CONC[1]).rect(x0 + 10, 54, 5, 1, CONC[1]).rect(x0 + 12, 55, 3, 1, CONC[1]).rect(x0 + 4, 70, 4, 1, CONC[1]);
  P.rect(x0 + 13, 23, 1, 3, CONC[3]).rect(x0 + 5, 51, 1, 9, CONC[3]).rect(x0 + 6, 51, 1, 5, CONC[3]);
  // 番号の板(文字なし)と、板の落とす影
  P.rect(x0 + 4, 26, 12, 12, CONC[4]).rect(x0 + 3, 25, 12, 12, md(7, 7, 7)).rect(x0 + 4, 26, 10, 10, PLATE);
  P.rect(x0 + 6, 28, 6, 1, md(7, 7, 7)).rect(x0 + 6, 33, 6, 1, md(7, 7, 7));
  // 下のしま模様(右の面は暗い)
  for (let y = 76; y < 94; y++) for (let x = x0; x < x0 + w; x++) {
    const k = Math.floor((x - y + 200) / 4) % 2;
    P.px(x, y, k ? (x >= turn ? HAZ_YD : HAZ_Y) : HAZ_K);
  }
  P.rect(x0, 75, w, 1, OUTLINE).rect(x0, 94, w, 2, CONC[4]).rect(x0, 94, 16, 1, CONC[3]);
  if (broken) {
    // 車がぶつかったように左が大きくえぐれ、割れた面と曲がった鉄筋が見える。ひびが上へ走る
    const bite = P.mask().poly([[3, 33], [11, 37], [9, 41], [17, 45], [14, 51], [19, 56], [13, 60], [15, 66], [8, 69], [3, 73]]);
    bite.each((x, y) => P.px(x, y, null));
    const inner = P.mask().poly([[11, 37], [16, 40], [14, 43], [21, 46], [18, 51], [22, 56], [17, 60], [19, 66], [9, 70], [15, 66], [13, 60], [19, 56], [14, 51], [17, 45], [9, 41]]);
    paint(P, inner, (x, y) => (!inner.has(x - 1, y) ? CONC[1] : !inner.has(x + 1, y) || !inner.has(x + 2, y) ? CONC[4] : CONC[3]));
    const bite2 = P.mask().poly([[28, 8], [21, 12], [23, 17], [20, 22], [28, 27]]);
    bite2.each((x, y) => P.px(x, y, null));
    paint(P, P.mask().poly([[21, 12], [19, 13], [21, 17], [18, 22], [21, 23], [23, 17]]), CONC[4]);
    // 鉄筋
    P.line([8, 36], [8, 44], RUST).line([8, 44], [5, 52], RUST).line([5, 52], [8, 62], RUST).line([8, 62], [8, 70], RUST);
    P.line([12, 40], [13, 52], RUST).line([13, 52], [11, 58], RUST).line([24, 10], [24, 26], RUST);
    // ひび
    P.line([16, 40], [20, 32], CONC[4]).line([20, 32], [17, 26], CONC[4]).line([19, 66], [15, 73], CONC[4]).line([20, 22], [12, 18], CONC[4]).line([12, 18], [10, 12], CONC[4]);
    P.line([17, 40], [21, 32], CONC[0]);
    // 足元のがれき
    for (const [x, y, r] of [[5, 92, 3.2], [12, 94, 2], [26, 93, 2.8], [20, 94.5, 1.6], [30, 95, 1.4]] as const) {
      P.fill(P.mask().poly([[x - r, y + r], [x - r * 0.9, y - r * 0.4], [x - r * 0.1, y - r], [x + r, y - r * 0.2], [x + r * 1.1, y + r]]), CONC3, { sep: 'outline', hi: 0.4, lo: 0.7 });
    }
  }
  P.outline();
  return P.g;
}

// ---------------------------------------------------------------------
// 料金所のバー 64×32(基準:下の真ん中)
// ---------------------------------------------------------------------
const BOX: Ramp = [md(7, 6, 3), md(6, 5, 1), md(4, 3, 0)];

function barrier(broken: boolean): PixelGrid {
  const P = new Painter(64, 32);
  // 台の箱:上の面、正面、右の横の面
  paint(P, box(P, 2, 10, 13, 20), (x, y) => (y === 10 ? WHITE : y === 11 || x === 2 ? BOX[0] : x > 11 ? BOX[2] : BOX[1]));
  // 画面(ひさしの影と緑の印)と、ふたの合わせ目、足元の台
  P.rect(4, 13, 7, 5, OUTLINE).rect(5, 14, 5, 3, broken ? OUTLINE : md(2, 6, 3));
  if (!broken) P.rect(5, 14, 2, 1, WHITE);
  P.rect(4, 21, 7, 1, BOX[2]).rect(4, 22, 7, 1, BOX[0]).rect(9, 24, 1, 2, BOX[2]);
  P.rect(1, 29, 15, 2, METAL[2]).rect(1, 29, 11, 1, METAL[1]);
  // 上の回る明かり
  paint(P, box(P, 5, 9, 6, 1), METAL[2], 'outline');
  paint(P, P.mask().ellipse(8, 7, 2.4, 2.6).intersect(box(P, 0, 0, 64, 9)), (x) => (broken ? (x < 8 ? METAL[1] : METAL[2]) : x < 7 ? WHITE : x < 9 ? HAZ_Y : BOX[2]), 'outline');
  /** 赤白の棒。上に光、下に影 */
  const bar = (a: Pt, b: Pt): void => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), slope = (b[1] - a[1]) / (b[0] - a[0]);
    const m = P.mask();
    for (let x = a[0]; x <= b[0]; x++) for (let k = 0; k < 4; k++) m.set(x, Math.round(a[1] + (x - a[0]) * slope) + k);
    paint(P, m, (x, y) => {
      const k = y - Math.round(a[1] + (x - a[0]) * slope);
      const red = Math.floor(((x - a[0]) * (L / (b[0] - a[0])) + k) / 6) % 2 === 0;
      return red ? (k === 3 ? TAIL_D : TAIL) : k === 3 ? METAL[1] : k === 2 ? METAL[0] : WHITE;
    }, 'outline');
  };
  if (!broken) bar([14, 14], [62, 14]);
  else {
    // 棒が折れて、残りは上へはね、先が床に落ちた
    bar([14, 14], [32, 9]);
    sprite(P, 32, 7, ['w..', '.ww', 'r..', '.rw'], { w: WHITE, r: TAIL });
    bar([33, 27], [61, 24]);
    sprite(P, 30, 25, ['..w', 'ww.', '..r', 'rr.'], { w: WHITE, r: TAIL });
    P.rect(3, 23, 9, 1, BOX[2]).line([3, 23], [6, 27], BOX[2]).line([6, 27], [11, 24], BOX[2]).line([4, 25], [6, 28], BOX[0]).line([7, 28], [11, 25], BOX[0]);
    chips(P, [[20, 30], [26, 29]], WHITE, TAIL);
  }
  // 棒の付け根の金具
  paint(P, P.mask().ellipse(14, 16, 3, 3), (x, y) => (x + y < 28 ? WHITE : x + y > 31 ? METAL[2] : METAL[1]), 'outline');
  P.px(14, 16, OUTLINE);
  P.outline();
  return P.g;
}

// ---------------------------------------------------------------------
// 三角コーン 16×16(基準:下の真ん中)
// ---------------------------------------------------------------------
const ORANGE: Ramp = [md(7, 5, 2), md(7, 3, 0), md(5, 1, 0)];

function cone(broken: boolean): PixelGrid {
  const P = new Painter(16, 16);
  const map = { a: ORANGE[0], b: ORANGE[1], c: ORANGE[2], w: WHITE, g: METAL[0], m: METAL[1], k: TAIL_D };
  if (!broken) {
    sprite(P, 1, 1, [
      '......bc......',
      '.....abc......',
      '.....abbc.....',
      '.....wwgm.....',
      '....wwwgm.....',
      '....wwwggm....',
      '....aabbcc....',
      '...aaabbcc....',
      '...wwwwggm....',
      '...wwwwggmm...',
      '..aaabbbbcc...',
      '..aabbbbbcck..',
      'aaaabbbbbbccc.',
      'bbbbbbbbbbcccc'
    ], map);
  } else {
    // 横に倒れ、上の面を踏まれてへこみ、先が折れて前へ飛んだ
    sprite(P, 3, 6, [
      '..........aa.',
      '..........bb.',
      '.....w....bbc',
      '.waawww..abbc',
      'wwaawwwbaabbc',
      'wwbbwwgbbbbbc',
      'ggbbgggbbbbbc',
      '.gccgmmcccbbc',
      '..cckmmccckcc'
    ], map);
    sprite(P, 0, 11, ['.a', 'ab', 'bb', 'cc'], map);
  }
  P.outline();
  return P.g;
}

// ---------------------------------------------------------------------
// 消火器の箱 16×24(壁につく。基準:真ん中)
// ---------------------------------------------------------------------
const RED: Ramp = [md(7, 3, 3), md(6, 0, 1), md(4, 0, 1)];

function extinguisher(broken: boolean): PixelGrid {
  const P = new Painter(16, 24);
  const m = box(P, 1, 1, 14, 22);
  paint(P, m, RED[1]);
  edgeLight(P, m, RED[0], RED[2]);
  // 奥まった窓:左と上のふちは影、右と下のふちに光
  P.rect(3, 3, 10, 17, OUTLINE).rect(13, 4, 1, 16, RED[0]).rect(3, 20, 11, 1, RED[0]).rect(5, 21, 6, 1, RED[2]);
  P.rect(4, 4, 8, 15, broken ? OUTLINE : md(2, 2, 3));
  if (!broken) {
    // 中の消火器(黒いホース、銀の口金、白い札)
    sprite(P, 5, 5, ['.mg...', 'kmmgg.', 'k.mm..', 'k.abc.', 'kabbcc', 'kabbcc', 'kwwwwg', 'kwwwwg', '.abbcc', '.abbcc', '.abbcc', '.abbcc', '..bcc.'],
      { a: RED[0], b: RED[1], c: RED[2], k: METAL[2], m: METAL[1], g: METAL[0], w: WHITE });
    // ガラスの光
    P.rect(4, 4, 3, 1, METAL[1]).rect(4, 5, 2, 1, METAL[1]).px(4, 6, METAL[1]).line([9, 18], [11, 16], METAL[1]);
  } else {
    // 割れたガラスのとげと、下にふき出してたまった白い泡
    for (const sh of [[[4, 4], [9, 4], [6, 7], [4, 12]], [[12, 4], [12, 12], [10, 7]]] as Pt[][]) {
      const g = P.mask().poly(sh);
      paint(P, g, METAL[1]);
      edgeLight(P, g, WHITE, null, true);
    }
    P.line([8, 10], [9, 15], RED[1]).line([9, 10], [10, 15], RED[2]).px(8, 9, METAL[1]);
    smoke(P, [[5, 17, 2.8], [10, 16, 3.2], [3, 20, 2.4], [12, 20, 2.8], [7, 20, 3.4]], [WHITE, WHITE, METAL[1]]);
    P.line([2, 3], [5, 1], RED[2]).line([13, 7], [14, 11], RED[2]);
  }
  P.outline();
  return P.g;
}

export function buildProps2(): Record<string, PixelGrid[][]> {
  const four = (f: (s: 0 | 1 | 2 | 3) => PixelGrid): PixelGrid[][] => [[f(0), f(1), f(2), f(3)]];
  return {
    prop_van: four(van),
    prop_bosscar: four(bosscar),
    prop_pillar: [[pillar(false), pillar(true)]],
    prop_barrier: [[barrier(false), barrier(true)]],
    prop_cone: [[cone(false), cone(true)]],
    prop_extinguisher: [[extinguisher(false), extinguisher(true)]]
  };
}
