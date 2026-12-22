// 壊れる物(2コマ:ふつう、壊れた)。
import { md, OUTLINE, PixelGrid } from '../lib';
import { Painter, type Pt, type Ramp, sprite } from './pix';
import { between, box, chips, curveY, dentAt, edgeLight, paint, type Ramp4, tent, warp, wheel, wheelArch, type WheelLook } from './propKit';

const METAL: Ramp = [md(6, 6, 6), md(4, 4, 5), md(3, 3, 4)];
const WHITE = md(7, 7, 7);

// ---------------------------------------------------------------------
// ゴミ箱 32×32(基準:下の真ん中)
// ---------------------------------------------------------------------
/** ブリキ:光(白)、明るい、ふつう、暗い、いちばん暗い */
const TIN = [WHITE, md(6, 6, 6), md(4, 4, 5), md(3, 3, 4), md(2, 2, 3)] as const;
const BAG: Ramp = [md(3, 5, 3), md(2, 3, 2), md(1, 2, 2)];
const BANANA = md(7, 6, 1), BANANA_D = md(5, 4, 0), CAN = md(6, 1, 1);

/** ブリキの筒の、丸みにそった縦の帯。t は左の端0〜右の端1。左から3割に光、右の端には地面の照り返し */
const tin = (t: number): string => (t < 0.1 ? TIN[2] : t < 0.24 ? TIN[1] : t < 0.33 ? TIN[0] : t < 0.5 ? TIN[1] : t < 0.7 ? TIN[2] : t < 0.92 ? TIN[3] : TIN[2]);

function trash(broken: boolean): PixelGrid {
  const P = new Painter(32, 32);
  if (!broken) {
    // 本体(下へ少しすぼまる筒)。出っぱった輪が3本
    const body = P.mask().poly([[7, 12], [25, 12], [24, 31], [8, 31]]);
    paint(P, body, (x, y) => {
      const t = (x - 7.5) / 16;
      if (y === 13) return TIN[4]; // ふたの落とす影
      if (y === 14) return TIN[3];
      const k = (y - 17) % 5;
      if (y >= 17 && y < 29 && k === 0) return t < 0.55 ? TIN[0] : t < 0.8 ? TIN[1] : TIN[2];
      if (y >= 17 && y < 29 && k === 1) return t < 0.55 ? TIN[3] : TIN[4];
      if (y >= 30) return TIN[4];
      return tin(t);
    });
    // ふた:広いへりと、上のまるい面
    const lid = P.mask().rect(6, 10, 21, 3);
    paint(P, lid, (x, y) => (y === 10 ? (x < 20 ? TIN[0] : TIN[1]) : y === 11 ? tin((x - 6) / 20) : TIN[4]), 'outline');
    const dome = P.mask().ellipse(16, 10, 9, 4).intersect(box(P, 0, 0, 32, 10));
    paint(P, dome, (x, y) => (x + y * 1.5 < 23 ? TIN[0] : x < 17 ? TIN[1] : x < 21 ? TIN[2] : TIN[3]), 'outline');
    // 取っ手
    paint(P, box(P, 13, 4, 7, 3).subtract(box(P, 14, 5, 5, 2)), (x, y) => (y === 4 ? TIN[0] : x < 16 ? TIN[1] : TIN[3]), 'outline');
    // 横の持ち手と、ふたのすき間からのぞくバナナの皮
    P.rect(10, 20, 1, 1, TIN[4]).rect(20, 13, 4, 1, BANANA).px(23, 13, BANANA_D).px(22, 14, BANANA).px(23, 14, BANANA_D).px(22, 15, BANANA_D);
    P.outline();
    return P.g;
  }
  // 本体の後ろに立てかかったふた(まるい円盤。取っ手が見える)
  const lid = P.mask().ellipse(7, 13, 6.4, 6.4);
  paint(P, lid, (x, y) => {
    const d = Math.hypot(x - 7, y - 13), k = x - 7 + y - 13;
    if (d > 5.4) return k < 0 ? TIN[0] : TIN[3];
    if (d > 4.4) return TIN[3];
    return k < -3 ? TIN[0] : k < 3 ? TIN[1] : TIN[2];
  });
  P.rect(5, 11, 5, 1, TIN[4]).px(5, 12, TIN[4]).px(9, 12, TIN[4]).rect(6, 10, 3, 1, TIN[1]);
  // 横に倒れた本体(底が左、口が右)。上がなぐられてへこんでいる
  const dent = (x: number): number => Math.round(tent(x, 11, 4.5) * 4);
  const body = between(P, 1, 19, (x) => (x === 1 ? 20 : 17 + dent(x)), (x) => (x === 1 ? 29 : 31));
  paint(P, body, (x, y) => {
    const t = (y - 17) / 14, edge = y - 17 - dent(x);
    // 倒れた輪のすじ(左に光、右に影)。へこみにそって曲がる
    const k = [4, 9, 14].indexOf(x) >= 0 ? 1 : [5, 10, 15].indexOf(x) >= 0 ? 2 : 0;
    if (k === 1) return t < 0.6 ? TIN[0] : TIN[1];
    if (k === 2) return t < 0.4 ? TIN[3] : TIN[4];
    if (edge === 0) return dent(x) && x < 11 ? TIN[3] : TIN[0];
    if (dent(x) && edge < 3) return x < 11 ? TIN[4] : TIN[1];
    return t < 0.36 ? TIN[1] : t < 0.6 ? TIN[2] : t < 0.88 ? TIN[3] : TIN[4];
  }, 'outline');
  // 口(暗い穴とへり)
  paint(P, P.mask().ellipse(20, 24, 3.2, 7.4), (x, y) => (y < 20 ? TIN[0] : x < 20 ? TIN[1] : y > 28 ? TIN[3] : TIN[2]), 'outline');
  paint(P, P.mask().ellipse(20.6, 24.2, 2, 5.6), OUTLINE);
  // 口からあふれたゴミ袋(黒っぽい緑のビニール。結び目と光るしわ)
  const bag = P.mask().ellipse(27, 27.5, 3.9, 3.9).union(P.mask().ellipse(23.5, 29, 2.4, 2));
  P.fill(bag, BAG, { sep: 'outline', hi: 0.32, lo: 0.62, clean: true });
  P.px(25, 26, WHITE).px(26, 25, WHITE).line([28, 27], [28, 29], BAG[0]);
  sprite(P, 26, 21, ['a.a', '.b.'], { a: BAG[0], b: BAG[1] });
  // 床に散ったバナナの皮、空き缶
  sprite(P, 12, 28, ['..y..', '.yyy.', 'yd.yd'], { y: BANANA, d: BANANA_D });
  sprite(P, 5, 29, ['wrrr', 'rrrd'], { w: WHITE, r: CAN, d: TIN[4] });
  P.outline();
  return P.g;
}

// ---------------------------------------------------------------------
// 窓 24×32(基準:真ん中)。背景の壁の窓もこの絵を使う
// ---------------------------------------------------------------------
const WIN_FRAME: Ramp = [md(5, 4, 4), md(4, 3, 3), md(2, 2, 2)];
const WIN_LIT: Ramp = [md(7, 7, 5), md(7, 6, 3), md(6, 4, 2)];
const WIN_DARK: Ramp = [md(3, 3, 5), md(2, 2, 4), md(1, 1, 3)];
const CURTAIN = md(5, 2, 2);

export function windowGrid(state: 'lit' | 'dark' | 'broken', seed = 0): PixelGrid {
  const P = new Painter(24, 32);
  // 上のまぐさと下の窓台
  P.fill(P.mask().rect(1, 0, 22, 3), WIN_FRAME, { sep: 'none', hi: 0.5, lo: 0.8 });
  P.fill(P.mask().rect(0, 28, 24, 4), WIN_FRAME, { sep: 'none', hi: 0.4, lo: 0.8 });
  P.rect(0, 28, 24, 1, WIN_FRAME[0]);
  // 窓わく
  P.fill(P.mask().rect(2, 3, 20, 25), WIN_FRAME[2], { sep: 'none', flat: true });
  const glass = P.mask().rect(3, 4, 18, 23);
  if (state === 'lit') {
    P.fill(glass, WIN_LIT, { sep: 'none', flat: true });
    // カーテンと部屋の中の影
    P.rect(3, 4, 4 + (seed % 2), 23, CURTAIN).rect(4, 4, 1, 23, WIN_LIT[2]);
    P.rect(3, 4, 18, 2, WIN_LIT[2]);
    P.rect(15, 18, 5, 9, WIN_LIT[2]);
    P.rect(16, 16, 3, 3, WIN_LIT[2]);
  } else if (state === 'dark') {
    P.fill(glass, WIN_DARK, { sep: 'none', flat: true });
    P.line([5, 25], [12, 9], WIN_DARK[0]).line([7, 25], [14, 9], WIN_DARK[0]);
    P.px(16, 7, WIN_DARK[0]).px(17, 6, WIN_DARK[0]);
  } else {
    P.fill(glass, md(1, 0, 1), { sep: 'none', flat: true });
    P.rect(3, 22, 18, 5, md(1, 1, 2));
    // 残ったガラスのとげ
    const shards: Pt[][] = [
      [[3, 4], [10, 4], [3, 12]], [[13, 4], [21, 4], [21, 9], [17, 7]], [[3, 27], [3, 19], [8, 27]],
      [[21, 27], [21, 15], [18, 22], [15, 27]], [[10, 4], [12, 4], [11, 7]]
    ];
    for (const s of shards) {
      const m = P.mask().poly(s);
      P.fill(m, WIN_DARK[0], { sep: 'none', flat: true });
    }
    P.line([3, 12], [10, 4], WHITE).line([17, 7], [21, 9], WHITE).line([3, 19], [8, 27], WHITE).line([18, 22], [21, 15], WHITE);
  }
  // さん(十字)
  if (state !== 'broken') {
    P.rect(11, 4, 2, 23, WIN_FRAME[2]).rect(3, 15, 18, 1, WIN_FRAME[2]);
    P.rect(11, 4, 1, 23, WIN_FRAME[1]);
  } else {
    P.rect(11, 4, 2, 8, WIN_FRAME[2]).rect(11, 20, 2, 7, WIN_FRAME[2]).rect(3, 15, 6, 1, WIN_FRAME[2]);
    P.line([13, 12], [15, 14], WIN_FRAME[2]);
  }
  return P.g;
}

// ---------------------------------------------------------------------
// 看板 32×24(基準:真ん中)。ネオンの記号(文字なし)
// ---------------------------------------------------------------------
const SIGN_BOX: Ramp4 = [md(5, 3, 6), md(3, 2, 4), md(2, 1, 3), md(1, 0, 2)];
const PINK = md(7, 3, 6), PINK_C = md(7, 6, 7), CYAN = md(3, 7, 7), DEAD = md(3, 3, 4), SPARK = md(7, 7, 2);

/** 看板の箱と記号。half は、壊れたときに左(0)か右(1)の半分だけを描く */
function signFace(broken: boolean): PixelGrid {
  const P = new Painter(32, 24);
  const m = box(P, 1, 3, 30, 19);
  paint(P, m, SIGN_BOX[1]);
  edgeLight(P, m, SIGN_BOX[0], SIGN_BOX[3]);
  // 奥まった黒い板(上のふちの影、下のふちの照り返し)
  P.rect(3, 5, 26, 15, OUTLINE).rect(3, 20, 26, 1, SIGN_BOX[0]).rect(29, 6, 1, 14, SIGN_BOX[2]);
  // 記号のまわりの、板に映った光
  if (!broken) P.rect(4, 6, 12, 1, SIGN_BOX[3]).rect(8, 9, 5, 6, SIGN_BOX[3]);
  P.rect(18, 7, 9, 10, SIGN_BOX[3]);
  // カクテルグラス(水色)
  const c = broken ? DEAD : CYAN;
  P.rect(5, 7, 11, 1, c);
  for (let i = 0; i < 4; i++) P.px(6 + i, 8 + i, c).px(14 - i, 8 + i, c);
  P.rect(10, 12, 1, 5, c).rect(7, 17, 7, 1, broken ? DEAD : CYAN);
  if (!broken) P.rect(7, 7, 4, 1, WHITE).px(8, 10, WHITE).px(10, 14, WHITE).px(9, 17, WHITE).rect(9, 9, 3, 1, CYAN);
  P.px(12, 6, PINK).px(13, 5, PINK);
  // 星(ピンク)
  sprite2(P, 17, 6, [
    '.....p.....',
    '....p.p....',
    '....p.p....',
    'ppppp.ppppp',
    '.p...w...p.',
    '..p.www.p..',
    '..p..w..p..',
    '.p...p...p.',
    '.p.pp.pp.p.',
    '.pp.....pp.'
  ], { p: PINK, w: PINK_C });
  // 下のふち飾りの電球
  for (let x = 4; x < 28; x += 3) P.px(x, 18, broken && x < 20 ? DEAD : PINK);
  return P.g;
}

/** 手で打つ小さな絵(まわりにふちを付けない) */
function sprite2(P: Painter, x: number, y: number, rows: string[], map: Record<string, string>): void {
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = map[r[i]]; if (c) P.px(x + i, y + j, c); } });
}

function sign(broken: boolean): PixelGrid {
  const P = new Painter(32, 24);
  const hook = (x: number): void => { P.rect(x, 0, 2, 3, METAL[1]).px(x, 0, METAL[0]).px(x, 1, METAL[0]); };
  hook(6);
  if (!broken) {
    hook(24);
    P.blit(signFace(false), 0, 0);
    return P.g;
  }
  // 右の金具が外れて斜めにずり落ち、真ん中で割れて、中の線から火花が出る
  const face = signFace(true);
  const cut = (y: number): number => 15 + [0, 1, 2, 1, 0, -1, 0, 1, 2, 3, 2, 1][Math.floor(y / 2) % 12];
  for (let y = 0; y < 24; y++) for (let x = 0; x < 32; x++) {
    const c = face.get(x, y);
    if (!c) continue;
    const right = x > cut(y);
    if (x === cut(y) || x === cut(y) + 1) { if (x === cut(y)) P.px(x, y, OUTLINE); continue; }
    P.px(x, y + (right ? 2 + Math.floor((x - 14) / 6) : 0), c);
  }
  // 切れた線と火花
  P.line([24, 0], [25, 2], METAL[2]).px(26, 3, METAL[2]);
  P.px(27, 1, SPARK).px(28, 0, SPARK).px(28, 3, WHITE).px(29, 2, SPARK);
  sprite2(P, 14, 8, ['s.s', '.w.', 's.s'], { s: SPARK, w: WHITE });
  P.px(17, 14, SPARK).px(13, 13, SPARK);
  return P.g;
}

// ---------------------------------------------------------------------
// 自販機 32×64(基準:下の真ん中)
// ---------------------------------------------------------------------
/** 青い鉄板:光、明るい、ふつう、暗い */
const VBODY: Ramp4 = [md(4, 6, 7), md(2, 4, 7), md(1, 3, 6), md(1, 1, 4)];
/** 銀の部品:明るい、ふつう、影(影は黒に近い青で、色の数を節約する) */
const VMETAL: Ramp = [METAL[0], METAL[1], md(1, 1, 2)];
const VDARK = VMETAL[2], VLIT = md(5, 6, 7);
const DRINKS: [string, string][] = [[md(7, 2, 2), md(4, 0, 1)], [md(7, 6, 1), md(6, 3, 0)], [md(2, 6, 3), VBODY[3]], [WHITE, METAL[1]], [md(6, 3, 0), md(4, 0, 1)]];

function vending(broken: boolean): PixelGrid {
  const P = new Painter(32, 64);
  // 箱:正面と、右に少し見える横の面
  const front = box(P, 2, 3, 24, 59), side = box(P, 26, 4, 4, 58);
  paint(P, side, (x) => (x === 29 ? VDARK : VBODY[3]));
  paint(P, front, (x, y) => (x === 2 || y === 3 ? VBODY[0] : x === 3 ? VBODY[1] : x >= 25 ? VBODY[3] : VBODY[2]));
  // 上の看板の帯(光る。文字はなく、波の形だけ)
  P.rect(4, 4, 20, 5, broken ? VDARK : WHITE);
  if (!broken) {
    P.rect(4, 8, 20, 1, VLIT);
    for (let x = 5; x < 23; x++) P.px(x, 6 + [0, -1, -1, 0, 1, 1][x % 6], DRINKS[0][0]).px(x, 7 + [0, -1, -1, 0, 1, 1][x % 6], DRINKS[0][0]);
  } else P.line([5, 7], [12, 5], VMETAL[2]).line([12, 5], [15, 8], VMETAL[2]);
  // 見本の窓:黒いわくの中が明るく、棚が3段
  P.rect(3, 10, 22, 26, OUTLINE);
  P.rect(4, 11, 20, 24, broken ? VDARK : VLIT);
  if (!broken) P.rect(4, 11, 20, 2, WHITE);
  for (let row = 0; row < 3; row++) {
    const y = 12 + row * 8;
    P.rect(4, y + 6, 20, 1, VMETAL[1]).rect(4, y + 7, 20, 1, broken ? OUTLINE : VMETAL[2]);
    for (let i = 0; i < 5; i++) {
      const x = 4 + i * 4, [c, d] = DRINKS[(i + row * 2) % 5];
      if (broken && [2, 3, 6, 7, 8, 11, 12, 14].includes(row * 5 + i)) continue;
      // 1段目と3段目はびん、2段目は缶
      if (row === 1) P.rect(x + 1, y + 1, 3, 5, c).rect(x + 3, y + 2, 1, 4, d).rect(x + 1, y + 1, 3, 1, VMETAL[0]).px(x + 1, y + 3, WHITE);
      else P.rect(x + 1, y + 2, 3, 4, c).rect(x + 3, y + 2, 1, 4, d).px(x + 2, y, c).px(x + 2, y + 1, c).px(x + 1, y + 3, WHITE);
      if (!broken) P.px(x + 2, y + 6, i % 2 ? DRINKS[0][0] : DRINKS[2][0]);
    }
  }
  // お金を入れる所(銀の板。画面、すき間、返却口)
  const coin = box(P, 16, 38, 8, 11);
  paint(P, coin, VMETAL[1], 'outline');
  edgeLight(P, coin, VMETAL[0], VMETAL[2]);
  P.rect(18, 40, 4, 2, broken ? OUTLINE : DRINKS[2][0]).rect(18, 43, 1, 3, OUTLINE).rect(20, 46, 3, 1, OUTLINE).px(21, 44, DRINKS[0][0]);
  // 鉄板のへこんだ飾りの線
  for (const y of [40, 43, 46]) P.rect(5, y, 8, 1, VBODY[3]).rect(5, y + 1, 8, 1, VBODY[1]);
  // 取り出し口(奥まった黒い口と、透明なふた)
  const slot = box(P, 4, 51, 20, 8);
  paint(P, slot, VMETAL[1], 'outline');
  edgeLight(P, slot, VMETAL[0], VMETAL[2]);
  P.rect(6, 53, 16, 4, OUTLINE).rect(6, 53, 16, 2, broken ? OUTLINE : VBODY[3]);
  if (!broken) P.rect(7, 53, 6, 1, VLIT);
  // 屋根と足元
  P.rect(2, 60, 24, 2, VBODY[3]).rect(3, 62, 26, 1, OUTLINE);
  if (!broken) {
    // ガラスの映りこみ
    P.line([22, 11], [18, 18], WHITE).line([23, 12], [20, 18], WHITE).line([8, 27], [6, 33], WHITE);
    P.outline();
    return P.g;
  }
  // 壊れた:大きく割れたガラス、なぐられたへこみ、足元にあふれた缶
  for (const sh of [[[4, 11], [13, 11], [8, 15], [4, 22]], [[24, 11], [24, 19], [20, 14], [18, 11]], [[4, 35], [4, 28], [9, 35]], [[24, 35], [24, 26], [19, 31], [16, 35]]] as Pt[][]) paint(P, P.mask().poly(sh), VLIT);
  P.line([4, 22], [8, 15], WHITE).line([8, 15], [12, 11], WHITE).line([20, 14], [23, 19], WHITE).line([4, 28], [8, 34], WHITE).line([19, 31], [23, 26], WHITE);
  dentAt(P, 9, 43, 4.6, 4, [VDARK, VBODY[3], VBODY[2], VBODY[0]]);
  // 返却口のふたが開いて垂れる
  P.rect(16, 49, 8, 1, OUTLINE).rect(21, 50, 3, 3, VMETAL[0]).rect(20, 50, 1, 3, OUTLINE);
  P.outline();
  const can = (x: number, y: number, k: number): void => sprite(P, x, y, ['mccc', 'mcwd', 'mddd'], { m: VMETAL[0], c: DRINKS[k][0], d: DRINKS[k][1], w: WHITE });
  can(6, 57, 1); can(0, 60, 0); can(12, 60, 2); can(21, 58, 4); can(17, 61, 0); can(26, 60, 1); can(6, 61, 4);
  P.outline();
  return P.g;
}

// ---------------------------------------------------------------------
// 止めてある小さい車 128×56(基準:下の真ん中)
// ---------------------------------------------------------------------
/** ミント色の塗装:光、明るい、ふつう、暗い、いちばん暗い */
const MINT = [md(5, 7, 6), md(3, 6, 5), md(2, 5, 4), md(1, 3, 3), md(1, 1, 2)] as const;
const CGLASS: Ramp = [md(5, 6, 7), md(2, 3, 5), md(1, 2, 4)];
const TIRE = MINT[4];
const CRED = md(7, 1, 1), CHEAD = md(7, 7, 4);
const CAR_WHEEL: WheelLook = { tire: TIRE, tireHi: METAL[2], rim: METAL, hole: OUTLINE, spokes: 5 };

/** 車体の上の線(後ろの窓、屋根、前の窓、ボンネット) */
const CAR_TOP = curveY([[3, 30], [5, 22], [8, 16], [13, 7], [18, 4], [32, 3], [58, 3], [72, 4], [79, 6], [86, 11], [98, 21], [106, 23], [115, 26], [121, 30], [123, 36]]);
const CAR_WINDOWS: Pt[][] = [
  [[13, 21], [17, 10], [20, 7], [43, 6], [43, 21]],
  [[50, 21], [50, 6], [71, 6], [76, 9], [89, 21]]
];

function carBody(broken: boolean): PixelGrid {
  const P = new Painter(128, 56);
  const body = between(P, 3, 123, CAR_TOP, () => 45);
  paint(P, body, (x, y) => {
    const t = y - Math.round(CAR_TOP(x));
    // 上を向いた面(屋根、ボンネット)
    if (t <= 0) return MINT[0];
    if (t <= (x > 97 ? 3 : 2)) return MINT[1];
    if (y < 23) return x < 12 ? MINT[1] : MINT[2];
    // 窓の下の肩に光、腰の折り目から下は影、すその近くは地面の照り返し
    if (y === 23 && x < 100) return MINT[0];
    if (y === 24 && x < 100) return MINT[1];
    if (x > 120) return MINT[3];
    if (x < 5) return MINT[1];
    if (y === 32) return x < 112 ? MINT[0] : MINT[1];
    if (y < 32) return MINT[2];
    if (y < 38) return MINT[3];
    if (y < 41) return MINT[2];
    return y < 43 ? MINT[3] : MINT[4];
  });
  // すそ(車体の下の黒い所)
  for (let x = 3; x <= 123; x++) P.px(x, 45, null);
  // ドアの板の境目(線の右に光)。取っ手、給油口
  const seam = (x: number, y0: number, y1: number): void => { P.rect(x, y0, 1, y1 - y0 + 1, OUTLINE).rect(x + 1, y0 + 1, 1, y1 - y0 - 1, MINT[0]); };
  seam(46, 23, 43);
  P.line([90, 22], [92, 27], OUTLINE).line([92, 27], [91, 36], OUTLINE).line([91, 36], [88, 43], OUTLINE);
  P.line([99, 22], [120, 28], MINT[3]);
  P.rect(50, 26, 6, 1, OUTLINE).rect(50, 27, 6, 1, MINT[0]);
  paint(P, box(P, 29, 26, 5, 5), MINT[2]);
  P.rect(29, 26, 5, 1, MINT[3]).rect(29, 26, 1, 5, MINT[3]).rect(29, 31, 5, 1, MINT[1]).rect(34, 26, 1, 5, MINT[1]);
  // 窓:黒いゴムのわく、暗い車内と座席、ななめの映りこみ
  const glass = P.mask();
  for (const w of CAR_WINDOWS) glass.union(P.mask().poly(w));
  if (!broken) {
    paint(P, glass, (x, y) => (!glass.has(x, y - 2) ? CGLASS[2] : CGLASS[1]), 'outline');
    // 座席(頭あてと背もたれ)とハンドル
    for (const x of [30, 63]) {
      paint(P, P.mask().ellipse(x, 14, 2.4, 2).union(P.mask().poly([[x - 4, 17], [x + 3, 17], [x + 5, 23], [x - 4, 23]])).intersect(glass), CGLASS[2]);
    }
    P.line([79, 16], [82, 20], CGLASS[2]);
    // 映りこみの帯
    for (const [x0, w] of [[24, 5], [31, 1], [58, 6], [67, 2]] as const) glass.each((x, y) => {
      const k = x - x0 + (y - 7) * 0.75;
      if (k >= 0 && k < w && glass.has(x, y - 1)) P.px(x, y, CGLASS[0]);
    });
    P.line([27, 9], [23, 14], WHITE).line([62, 8], [57, 15], WHITE);
  } else {
    // 粉々に割れて、ふちにとげが残る
    paint(P, glass, OUTLINE, 'outline');
    for (const sh of [[[50, 6], [60, 6], [55, 10], [50, 17]], [[89, 21], [80, 13], [82, 21]], [[13, 21], [16, 13], [19, 18], [21, 21]], [[43, 6], [36, 6], [43, 14]], [[60, 21], [63, 16], [67, 21]], [[43, 21], [39, 21], [43, 16]]] as Pt[][]) {
      const m = P.mask().poly(sh).intersect(glass);
      paint(P, m, CGLASS[1]);
      edgeLight(P, m, CGLASS[0], null, true);
    }
  }
  // 前の窓(ななめに見える細いガラス)
  if (!broken) P.line([82, 9], [95, 20], CGLASS[0]).line([81, 9], [94, 20], CGLASS[1]);
  else P.line([82, 9], [95, 20], OUTLINE).px(85, 12, CGLASS[0]).px(91, 17, CGLASS[0]);
  return P.g;
}

function car(broken: boolean): PixelGrid {
  const P = new Painter(128, 56);
  let g = carBody(broken);
  // 壊れた車:屋根がV字につぶれ、前がちぢんでボンネットが山なりに持ち上がる
  if (broken) {
    g = warp(g, (x, y) => {
      const sx = x > 88 ? 88 + (x - 88) * 1.2 : x;
      const drop = 10 * tent(x, 58, 34);
      let sy = y;
      if (y < 23) sy = 23 - ((23 - y) * 20) / (20 - drop);
      const hood = 6 * tent(x, 104, 9);
      if (x > 92 && y < 36) sy = y + hood * Math.min(1, (36 - y) / 8);
      return [sx, sy];
    });
  }
  P.blit(g, 0, 0);
  const all = P.mask();
  for (let y = 0; y < 56; y++) for (let x = 0; x < 128; x++) if (P.g.get(x, y)) all.set(x, y);
  // 車輪のまわりの切り欠きと、車体の下の影
  const fx = broken ? 98 : 100;
  for (const cx of [26, fx]) wheelArch(P, all, cx, 45, 11, MINT[0], MINT[4], OUTLINE);
  P.rect(38, 45, 50, 2, OUTLINE);
  // バンパー(ふちの黒いゴムと、丸みのある銀)
  const bump = (x: number, y: number, w: number): void => {
    paint(P, box(P, x, y, w, 5), (_x, yy) => (yy === y ? WHITE : yy === y + 1 ? METAL[0] : yy === y + 2 ? OUTLINE : METAL[2]), 'outline');
  };
  bump(1, 38, 10);
  if (!broken) {
    bump(115, 38, 11);
    // ライト(丸みのある前のライトと、だいだい色の印)
    paint(P, P.mask().poly([[116, 29], [121, 30], [123, 35], [117, 35]]), (x) => (x < 119 ? WHITE : CHEAD), 'outline');
    // 横の鏡
    paint(P, box(P, 88, 18, 5, 4), (_x, y) => (y === 18 ? MINT[0] : y === 21 ? MINT[3] : MINT[2]), 'outline');
  } else {
    // 割れたライト、下がったバンパー、大きくへこんだドア、ボンネットのすき間
    paint(P, P.mask().poly([[109, 31], [115, 32], [117, 37], [110, 37]]), OUTLINE, 'outline');
    P.px(111, 33, CHEAD).px(113, 35, CGLASS[0]).px(114, 34, WHITE);
    paint(P, P.mask().poly([[106, 40], [120, 45], [119, 50], [105, 45]]), (x, y) => { const k = y - 40 - (x - 106) * 0.36; return k < 1 ? WHITE : k < 2 ? METAL[0] : k < 3 ? OUTLINE : METAL[2]; }, 'outline');
    P.line([95, 25], [103, 21], MINT[4]).line([95, 26], [103, 22], OUTLINE).line([104, 21], [110, 29], MINT[3]).line([103, 19], [109, 27], MINT[0]);
    dentAt(P, 69, 33, 11, 7, [MINT[4], MINT[3], MINT[2], MINT[0]]);
    P.line([16, 28], [38, 36], MINT[4]).line([16, 29], [38, 37], MINT[0]).line([20, 34], [33, 39], MINT[4]);
  }
  // 後ろのライト
  paint(P, box(P, 3, 26, 3, 8), (_x, y) => (y === 26 ? WHITE : y > 31 ? CHEAD : CRED), 'outline');
  wheel(P, 26, 46, 9.4, CAR_WHEEL, 0.3);
  wheel(P, fx + (broken ? 2 : 0), 46, 9.4, CAR_WHEEL, broken ? 0.9 : 0.3, broken);
  // 床に落ちたガラスと部品
  if (broken) {
    chips(P, [[78, 54], [81, 53]], CGLASS[0], CGLASS[1]);
    P.rect(120, 53, 4, 2, METAL[1]).rect(120, 53, 3, 1, WHITE);
  }
  P.outline();
  return P.g;
}

// ---------------------------------------------------------------------

function pair(a: PixelGrid, b: PixelGrid): PixelGrid[][] {
  return [[a, b]];
}

export function buildProps(): Record<string, PixelGrid[][]> {
  return {
    prop_trash: pair(trash(false), trash(true)),
    prop_window: pair(windowGrid('lit'), windowGrid('broken')),
    prop_sign: pair(sign(false), sign(true)),
    prop_vending: pair(vending(false), vending(true)),
    prop_car: pair(car(false), car(true))
  };
}
