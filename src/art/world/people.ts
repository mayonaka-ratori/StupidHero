// 市民と悪党。組の市民とワルは同じ Look と同じポーズをもとにして、小物と行2(sortIdle)だけ変える。
// ボスの化けた姿も、ここの市民の Look とポーズを伸ばして作る。
import { md, type PixelGrid } from '../lib';
import {
  type Build, HAND_R, HAIR_BUN, HAIR_GRANNY, HAIR_MOHAWK, HAIR_SHORT, HAIR_SLICK, type Look, type Pose,
  clonePose, drawPerson, movePose, moveUpper
} from './figure';
import {
  BAG_RED, BLADE, GOLD, HAIR, KNIFE_YELLOW, OUTLINE, SKIN, TATTOO, WALLET_BROWN, WHITE
} from './palette';
import { type Painter, type Pt, type Ramp, sprite } from './pix';
import { STAND, civRows, walkFrames, withFace } from './poses';
import { disguiseRows } from './bossKit';

const pick = (P: Painter, x: number, y: number, c: string) => P.px(Math.round(x), Math.round(y), c);
const R = (p: Pt): Pt => [Math.round(p[0]), Math.round(p[1])];

/** 手首のあたり(手の真ん中からひじの方へ d ドット) */
function wristOf(pose: Pose, arm: 'aF' | 'aB', d = 2.6): Pt {
  const a = pose[arm];
  const dx = a.e[0] - a.h[0], dy = a.e[1] - a.h[1];
  const L = Math.hypot(dx, dy) || 1;
  return [a.h[0] + (dx / L) * d, a.h[1] + (dy / L) * d];
}

/** 塗った物の上に、ふちで囲んだ小さな絵を置く(pix.ts の sprite)。rows の文字: 0,1,2=ramp、o=ふち、ほかは extra の色 */
function rampSprite(P: Painter, x: number, y: number, rows: string[], ramp: Ramp, extra: Record<string, string> = {}): void {
  sprite(P, x, y, rows, { ...extra, 0: ramp[0], 1: ramp[1], 2: ramp[2], o: OUTLINE });
}

// =====================================================================
// パーカーの男
// =====================================================================
const HOODIE_TOP: Ramp = [md(5, 5, 6), md(4, 4, 5), md(3, 3, 4)];
const JEANS: Ramp = [md(2, 3, 5), md(1, 2, 4), md(1, 1, 3)];
const SNEAKER: Ramp = [WHITE[0], WHITE[0], WHITE[2]];
const HOODIE_BUILD: Build = { sh: 8, wa: 6.5, arm: 2.4, thigh: 3.1, shin: 2.5, hem: -1, chest: 1 };

function hoodieLook(extra: Partial<Look> = {}): Look {
  return {
    skin: SKIN, hair: HAIR, hairStyle: HAIR_SHORT,
    top: HOODIE_TOP, sleeve: 'long', bottom: JEANS, legs: 'pants', shoes: SNEAKER, sole: HOODIE_TOP[2],
    build: HOODIE_BUILD,
    torso(P, pose) {
      const n = pose.neck, p = pose.hip;
      // フードのかたまり(首の後ろ)
      const hood = P.mask().ellipse(n[0] - 4, n[1] + 1.5, 3.2, 2.4);
      P.fill(hood, HOODIE_TOP, { sep: 'outline', hi: 0.45, lo: 0.7 });
      // ひも
      pick(P, n[0] + 2, n[1] + 2, WHITE[0]); pick(P, n[0] + 2, n[1] + 3, WHITE[0]); pick(P, n[0] + 2, n[1] + 4, WHITE[2]);
      pick(P, n[0] + 4, n[1] + 2, WHITE[0]); pick(P, n[0] + 4, n[1] + 3, WHITE[2]);
      // おなかのポケット
      const dx = (p[0] - n[0]) * 0.8;
      for (let i = 0; i < 6; i++) pick(P, n[0] + dx + i, p[1] - 8, HOODIE_TOP[2]);
      for (let j = 5; j <= 7; j++) pick(P, n[0] + dx - 1, p[1] - j, HOODIE_TOP[2]);
      // すそのリブ
      for (let x = -7; x <= 7; x++) {
        const y = p[1] - 2, c = P.g.get(Math.round(p[0] + x), y);
        if (c === HOODIE_TOP[1] || c === HOODIE_TOP[0]) pick(P, p[0] + x, y, HOODIE_TOP[2]);
      }
    },
    ...extra
  };
}

/** 後ろのポケットの位置 */
const backPocket = (pose: Pose): Pt => R([pose.hip[0] - 7, pose.hip[1] - 1]);

function drawWallet(P: Painter, pose: Pose): void {
  const [x, y] = backPocket(pose);
  rampSprite(P, x - 1, y - 3, ['0000', '1112', '2222', '1112', '1112'], WALLET_BROWN, { w: SKIN[0] });
  P.px(x, y - 3, SKIN[0]);
}

function drawKnifeHandle(P: Painter, pose: Pose): void {
  const [x, y] = backPocket(pose);
  rampSprite(P, x - 1, y - 6, ['.0.', '0o2', '012', '012', '012', '012', 'ooo'], KNIFE_YELLOW);
}

// 手がかりの出し分け(logic/tells.ts)。ワルは危ない物、市民は同じ場所に似た形の害のない物。どれも後ろのポケットから上に出す

/** ワル:メリケンサック(銀。指を通す穴が2つ見える) */
function drawKnuckles(P: Painter, pose: Pose): void {
  const [x, y] = backPocket(pose);
  rampSprite(P, x - 3, y - 5, ['.0.0.0.', '0o0o0o0', '0101010', '1111112', '.22222.'], BLADE);
}

/**
 * ワル:スタンガン(黒い本体、銀の2本の先、先のあいだに白い火花)。
 * 本体のふちは銀にする(パーカーの色ちがいの黒でも形が見えるように)。本体の色はパーカーの色の表(variants.ts)にない色
 */
function drawStunGun(P: Painter, pose: Pose): void {
  const [x, y] = backPocket(pose);
  rampSprite(P, x - 2, y - 8, ['w..w', '.ww.', 'b..b', 'bbbb', 'bkrb', 'bkkb', 'bkkb', 'bbbb'], [STUN_BODY, STUN_BODY, STUN_BODY], {
    b: BLADE[1], k: STUN_BODY, w: WHITE[0], r: BAG_RED[1]
  });
}

/**
 * 市民:おやつのバナナ。ポケットの上に、両はしが上を向いた弓の形で横たわる(まっすぐなナイフの柄とまちがえないように)。
 * 左のはしは茶色の軸、右のはしは黒い先
 */
function drawBanana(P: Painter, pose: Pose): void {
  const [x, y] = backPocket(pose);
  rampSprite(P, x - 4, y - 6, ['s.......', 's0.....o', '00....12', '.01..112', '.001112.', '..1122..'], KNIFE_YELLOW, { s: HAIR[1] });
}

/** 市民:家のカギ(銀の輪に2本のカギ) */
function drawKeys(P: Painter, pose: Pose): void {
  const [x, y] = backPocket(pose);
  rampSprite(P, x - 2, y - 7, ['.00..', '0..0.', '0..0.', '.00..', '.1.1.', '.121.', '.1.2.', '.2.2.'], BLADE);
}

/** スマホの本体(黒に近い灰色。スーツの男と買い物袋の女性の絵だけで使う) */
const PHONE: Ramp = [md(3, 3, 4), md(2, 2, 3), md(1, 1, 2)];
/** スタンガンの本体(黒)。パーカーの服の色(md(3,3,4) など)とかぶらない色 */
const STUN_BODY = md(1, 1, 2);

/** 突き飛ばす:ため → 踏みこむ → 両手で突く(当たり) → 残心 */
function pushMischief(): Pose[] {
  const f0 = withFace(movePose(STAND, -1, 0), 'angry');
  f0.head = [30, 19]; f0.neck = [30, 20];
  f0.aF = { e: [26, 29], h: [30, 27] };
  f0.aB = { e: [34, 29], h: [37, 26] };
  f0.lF = { k: [31, 47], a: [31, 56] };
  f0.lB = { k: [27, 47], a: [25, 56] };
  const f1 = withFace(movePose(STAND, 2, 0), 'angry');
  f1.head = [37, 19]; f1.neck = [36, 20];
  f1.aF = { e: [33, 28], h: [38, 27] };
  f1.aB = { e: [40, 27], h: [44, 26] };
  f1.lF = { k: [38, 46], a: [40, 56] };
  f1.lB = { k: [30, 48], a: [27, 55], toe: 0.3 };
  const f2 = withFace(movePose(STAND, 3, 0), 'grin');
  f2.head = [41, 20]; f2.neck = [39, 21];
  f2.aF = { e: [42, 25], h: [48, 24] };
  f2.aB = { e: [46, 25], h: [52, 24] };
  f2.lF = { k: [40, 47], a: [43, 56] };
  f2.lB = { k: [30, 49], a: [25, 55], toe: 0.3 };
  const f3 = withFace(movePose(STAND, 2, 0), 'grin');
  f3.head = [37, 19]; f3.neck = [36, 20];
  f3.aF = { e: [38, 27], h: [44, 26] };
  f3.aB = { e: [41, 27], h: [47, 25] };
  f3.lF = { k: [38, 47], a: [40, 56] };
  f3.lB = { k: [30, 48], a: [27, 56] };
  return [f0, f1, f2, f3];
}

/** 手がかりの小物の描き方 */
type ItemFn = (P: Painter, pose: Pose) => void;

/** パーカーの男の手がかり(絵のキーの後ろにつける名前 → 描き方。'' は元の絵。名前は logic/tells.ts と同じ) */
const HOODIE_CIV_ITEMS: Record<string, ItemFn> = { '': drawWallet, banana: drawBanana, keys: drawKeys };
const HOODIE_BAD_ITEMS: Record<string, ItemFn> = { '': drawKnifeHandle, knuckles: drawKnuckles, stungun: drawStunGun };

/** 市民:おなかのポケットに手を入れて待つ(体をゆらし、つま先でリズム) */
function hoodieCiv(item: ItemFn): PixelGrid[][] {
  const base = STAND;
  const inPocket = (p: Pose): Pose => {
    const q = clonePose(p);
    q.aF = { e: [q.neck[0] - 3, q.neck[1] + 9], h: [q.hip[0] + 1, q.hip[1] - 6], noHand: true };
    q.aB = { e: [q.neck[0] + 5, q.neck[1] + 9], h: [q.hip[0] + 5, q.hip[1] - 6], noHand: true };
    return q;
  };
  const c1 = inPocket(moveUpper(base, 0, 1));
  const c2 = inPocket(moveUpper(base, 0, 1)); c2.lF.toe = -0.5; c2.lF.a = [28, 55];
  const c3 = inPocket(base); c3.face = 'shut';
  return civRows(hoodieLook({ front: item }), base, [inPocket(base), c1, c2, c3]);
}

/** ワル:後ろのポケットを押さえてキョロキョロ。悪さは突き飛ばす */
function hoodieBad(item: ItemFn): PixelGrid[][] {
  const badLook = hoodieLook({ front: item });
  const base = STAND;
  const press = (p: Pose): Pose => {
    const q = clonePose(p);
    q.aF = { e: [q.neck[0] - 7, q.neck[1] + 9], h: [q.hip[0] - 6, q.hip[1] + 2] };
    return q;
  };
  const badSort = [
    press(withFace(base, 'sly')),
    press(withFace(base, 'worried', { look: -1 })),
    press(withFace(moveUpper(base, 0, 1), 'sly', { look: -1 })),
    press(withFace(base, 'worried'))
  ];
  const bad = civRows(badLook, base, badSort);
  bad.push(pushMischief().map((p) => drawPerson(badLook, p)));
  return bad;
}

// =====================================================================
// スーツの男
// =====================================================================
const SUIT: Ramp = [md(3, 3, 5), md(2, 2, 4), md(1, 1, 3)];
const TIE = md(1, 4, 4);
const LEATHER: Ramp = [SKIN[2], HAIR[1], OUTLINE];
const SUIT_BUILD: Build = { sh: 8, wa: 6, arm: 2.3, thigh: 3, shin: 2.5, hem: 2, chest: 1, tall: 1.03 };
/** ピンクのがま口 */
const PURSE_PINK: Ramp = [md(7, 5, 6), BAG_RED[0], BAG_RED[1]];

function suitLook(extra: Partial<Look> = {}): Look {
  return {
    skin: SKIN, hair: HAIR, hairStyle: HAIR_SLICK,
    top: SUIT, sleeve: 'long', bottom: SUIT, legs: 'pants', shoes: LEATHER,
    build: SUIT_BUILD, cuff: WHITE[0],
    torso(P, pose) {
      const n = pose.neck;
      const lean = (pose.hip[0] - n[0]) / Math.max(1, pose.hip[1] - n[1]);
      const X = (dx: number, dy: number) => n[0] + dx + lean * dy;
      // シャツのV字とネクタイ
      for (let dy = 0; dy <= 7; dy++) {
        const w = Math.max(0, 3 - Math.floor(dy / 2.5));
        for (let dx = 0; dx <= w; dx++) pick(P, X(2 + dx, dy), n[1] + dy, WHITE[dx === w ? 1 : 0]);
        pick(P, X(1, dy), n[1] + dy, SUIT[2]);
        if (w > 0) pick(P, X(3 + w, dy), n[1] + dy, SUIT[2]);
      }
      pick(P, X(3, 0), n[1], TIE); pick(P, X(3, 1), n[1] + 1, OUTLINE);
      for (let dy = 2; dy <= 8; dy++) pick(P, X(3, dy), n[1] + dy, TIE);
      pick(P, X(4, 3), n[1] + 3, TIE); pick(P, X(4, 4), n[1] + 4, TIE);
      // ボタンと前の合わせ
      pick(P, X(4, 11), n[1] + 11, OUTLINE);
      for (let dy = 9; dy <= 19; dy++) pick(P, X(3, dy), n[1] + dy, SUIT[2]);
    },
    ...extra
  };
}

/** 腕時計(金色) */
function drawWatch(P: Painter, pose: Pose): void {
  const [x, y] = R(wristOf(pose, 'aF', 2.4));
  rampSprite(P, x - 1, y - 1, ['010', '101', '212'], GOLD, {});
  P.px(x, y, WHITE[0]);
}

/** 女物のバッグ(赤)を手前の脇に抱える */
function drawBag(P: Painter, pose: Pose, at?: Pt): void {
  const [x, y] = R(at ?? [pose.hip[0] - 2, pose.hip[1] - 8]);
  rampSprite(P, x - 4, y - 3, [
    '..oooo..',
    '.o....o.',
    '00000000',
    '01111112',
    '1111w112',
    '11111112',
    '.222222.'
  ], BAG_RED, { w: WHITE[0] });
  // 抱えている手を上に描き直す
  const h = pose.aF.h;
  if (Math.abs(h[0] - x) < 6 && Math.abs(h[1] - y) < 6) P.fill(P.mask().ellipse(h[0], h[1], 1.7, 1.7), SKIN, { sep: 'outline' });
}

const holdBag = (p: Pose): Pose => {
  const q = clonePose(p);
  q.aF = { e: [q.neck[0] - 5, q.neck[1] + 8], h: [q.hip[0] + 1, q.hip[1] - 10] };
  return q;
};

function snatchMischief(): Pose[] {
  const f0 = withFace(movePose(STAND, 0, 1), 'sly');
  f0.head = [37, 20]; f0.neck = [35, 21];
  f0.aB = { e: [39, 30], h: [36, 36] };
  f0.lF = { k: [36, 47], a: [38, 56] };
  f0.lB = { k: [29, 48], a: [25, 55], toe: 0.4 };
  const f1 = withFace(movePose(STAND, 2, 1), 'grin');
  f1.head = [40, 21]; f1.neck = [38, 22];
  f1.aB = { e: [44, 27], h: [49, 25] };
  f1.lF = { k: [39, 47], a: [42, 56] };
  f1.lB = { k: [31, 48], a: [26, 55], toe: 0.4 };
  const f2 = withFace(movePose(STAND, 4, 1), 'grin');
  f2.head = [43, 21]; f2.neck = [41, 22];
  f2.aB = { e: [48, 27], h: [54, 27] };
  f2.lF = { k: [42, 47], a: [46, 56] };
  f2.lB = { k: [32, 49], a: [27, 55], toe: 0.4 };
  const f3 = withFace(movePose(STAND, 1, 0), 'grin');
  f3.head = [37, 19]; f3.neck = [35, 20];
  f3.aB = { e: [40, 27], h: [37, 31] };
  f3.lF = { k: [30, 47], a: [28, 56] };
  f3.lB = { k: [37, 46], a: [39, 54], toe: 0.3 };
  return [f0, f1, f2, f3].map(holdBag);
}

/** ひったくったバッグ(奥の手に持つ) */
function snatchedBag(P: Painter, pose: Pose, i: number): void {
  if (i < 2) return;
  const [x, y] = R(pose.aB.h);
  rampSprite(P, x - 2, y, ['.oo..', 'o..o.', '00000', '11112', '11112', '22222'], BAG_RED);
}

/** 抱えている手を上に描き直す(小物が手の近くにあるとき) */
function handOver(P: Painter, pose: Pose, x: number, y: number): void {
  const h = pose.aF.h;
  if (Math.abs(h[0] - x) < 6 && Math.abs(h[1] - y) < 6) P.fill(P.mask().ellipse(h[0], h[1], 1.7, 1.7), SKIN, { sep: 'outline' });
}

/** ワル:ピンクのがま口(金の口金)を手前の脇に抱える。バッグと同じ場所 */
function drawPurse(P: Painter, pose: Pose, at?: Pt): void {
  const [x, y] = R(at ?? [pose.hip[0] - 2, pose.hip[1] - 8]);
  rampSprite(P, x - 3, y - 3, [
    '.y..y.',
    'gyyyyg',
    '000000',
    '011112',
    '111112',
    '.2222.'
  ], PURSE_PINK, { y: GOLD[1], g: GOLD[1] });
  handOver(P, pose, x, y);
}

/**
 * ワル:真珠の首飾り。抱えた手から、白い玉をつないだ輪がひとまわり下がる(白と灰色の玉を交互にして、玉の並びに見せる)
 */
function drawPearls(P: Painter, pose: Pose, at?: Pt): void {
  const [x, y] = R(at ?? [pose.hip[0] - 2, pose.hip[1] - 8]);
  rampSprite(P, x - 3, y - 2, [
    '..w.w..',
    '.g...g.',
    'w.....w',
    'g.....g',
    '.w...w.',
    '..gwg..'
  ], WHITE, { w: WHITE[0], g: WHITE[2] });
  handOver(P, pose, x, y);
}

// スマホと切符は、手の少し下にずらして持つ(「持ち物」の窓の上のはしで切れないように)

/** 市民:スマホで時間を見る(手前の手に持つ。黒い本体と白く光る画面) */
function drawPhone(P: Painter, pose: Pose): void {
  const [hx, hy] = R(pose.aF.h);
  rampSprite(P, hx - 3, hy - 1, ['000', 'www', 'wgw', '000'], PHONE, { w: WHITE[0], g: WHITE[2] });
  // 画面を持つ親指
  P.px(hx - 1, hy + 2, SKIN[0]);
}

/** 市民:新幹線の切符(白い紙に水色の線)を手前の手に持つ */
function drawTicket(P: Painter, pose: Pose): void {
  const [hx, hy] = R(pose.aF.h);
  rampSprite(P, hx - 5, hy - 2, ['wwww', 'tttw', 'wwgw'], WHITE, { w: WHITE[0], g: WHITE[2], t: TIE });
}

/** スーツの男の手がかり(絵のキーの後ろにつける名前 → 描き方。'' は元の絵。名前は logic/tells.ts と同じ) */
const SUIT_CIV_ITEMS: Record<string, ItemFn> = { '': drawWatch, phone: drawPhone, ticket: drawTicket };
type HoldFn = (P: Painter, pose: Pose, at?: Pt) => void;
const SUIT_BAD_ITEMS: Record<string, HoldFn> = { '': drawBag, purse: drawPurse, pearls: drawPearls };

/** 市民:腕時計(かスマホか切符)を見てあせる */
function suitCivSort(): Pose[] {
  const base = STAND;
  const watch = (p: Pose, raise = true): Pose => {
    const q = clonePose(p);
    q.aF = raise
      ? { e: [q.neck[0] - 2, q.neck[1] + 10], h: [q.neck[0] + 5, q.neck[1] + 7] }
      : { e: [q.neck[0] - 2, q.neck[1] + 10], h: [q.neck[0] + 4, q.neck[1] + 10] };
    return q;
  };
  const civSort = [
    watch(withFace(base, 'worried', { down: true })),
    watch(withFace(moveUpper(base, 0, 1), 'worried', { down: true, sweat: true })),
    watch(withFace(base, 'surprised', { sweat: true }), false),
    watch(withFace(base, 'worried', { down: true, sweat: true }))
  ];
  civSort[3].lF.toe = -0.5; civSort[3].lF.a = [28, 55];
  return civSort;
}

function suitCiv(item: ItemFn): PixelGrid[][] {
  return civRows(suitLook({ front: item }), STAND, suitCivSort());
}

/**
 * ボスの化けた姿の仕分けの動き。市民と同じ動きで、上げた手だけ2ドット低くする
 * (化けた姿は背を伸ばして描くので、そのままだと手に持つスマホや切符が「持ち物」の窓の上にはみ出す)
 */
function suitBossSort(): Pose[] {
  return suitCivSort().map((p) => {
    const q = clonePose(p);
    q.aF = { e: [q.aF.e[0], q.aF.e[1] + 1], h: [q.aF.h[0], q.aF.h[1] + 2] };
    return q;
  });
}

/** ワル:抱えた物を抱え直して、後ろを気にする。悪さはひったくり */
function suitBad(item: HoldFn): PixelGrid[][] {
  const badLook = suitLook({ front: (P, p) => item(P, p) });
  const base = STAND;
  const badSort = [
    holdBag(withFace(base, 'sly')),
    movePose(holdBag(withFace(moveUpper(base, 0, 1), 'normal')), 0, 0),
    holdBag(withFace(base, 'worried', { look: -1 })),
    holdBag(withFace(moveUpper(base, 0, 1), 'sly', { look: -1 }))
  ];
  const badHitch: Look[] = [
    badLook,
    suitLook({ front: (P, p) => item(P, p, [p.hip[0] - 2, p.hip[1] - 10]) }),
    badLook, badLook
  ];
  const bad = civRows(badLook, holdBag(base), badSort, {
    walk: walkFrames(holdBag(base)).map(holdBag),
    lookFor: (p, row) => (row === 2 ? badHitch[badSort.indexOf(p)] ?? badLook : badLook)
  });
  // 吹っ飛ぶコマでは抱えたまま。ひったくるのは、いつも赤いバッグ
  const snatch = snatchMischief();
  bad.push(snatch.map((p, i) => drawPerson(suitLook({
    front: (P, q) => { item(P, q); snatchedBag(P, q, i); }
  }), p)));
  return bad;
}

// =====================================================================
// 買い物袋の女性
// =====================================================================
const CARDIGAN: Ramp = [md(7, 4, 4), md(6, 2, 3), md(4, 1, 2)];
const SKIRT: Ramp = [md(1, 2, 3), md(1, 2, 3), md(1, 1, 2)];
const TOTE: Ramp = [md(3, 5, 3), md(2, 4, 2), md(1, 1, 2)];
/**
 * 長ねぎの葉(袋と同じ緑に、明るい緑を1つ足す。黄緑の3色はステージ3だけの色なので使わない)。
 * 白い所の影は肌のいちばん明るい色にする(ボスの化けた姿の絵も1枚15色に入れるため)
 */
const LEEK: Ramp = [md(3, 6, 3), TOTE[0], TOTE[1]];
/** フランスパン。いちばん暗い色は髪の暗い色と同じにする(ボスの化けた姿の絵も1枚15色に入れるため) */
const BREAD: Ramp = [md(7, 6, 3), md(6, 4, 1), HAIR[1]];
const SHOPPER_BUILD: Build = { sh: 6.5, wa: 5, arm: 2, thigh: 2.6, shin: 2, hem: 1, chest: 1.5, tall: 0.97 };

function shopperLook(extra: Partial<Look> = {}): Look {
  return {
    skin: SKIN, hair: HAIR, hairStyle: HAIR_BUN,
    top: CARDIGAN, sleeve: 'long', bottom: SKIRT, legs: 'longskirt', shoes: LEATHER,
    build: SHOPPER_BUILD, sweat: null,
    torso(P, pose) {
      const n = pose.neck;
      const lean = (pose.hip[0] - n[0]) / Math.max(1, pose.hip[1] - n[1]);
      // カーディガンの前の合わせとボタン
      for (let dy = 1; dy <= 16; dy++) pick(P, n[0] + 3 + lean * dy, n[1] + dy, CARDIGAN[2]);
      for (const dy of [5, 9, 13]) pick(P, n[0] + 4 + lean * dy, n[1] + dy, SKIN[0]);
    },
    ...extra
  };
}

/** 買い物袋の左上(袋の口の左の端) */
const toteAt = (pose: Pose): Pt => { const [hx, hy] = R(pose.aB.h); return [hx - 5, hy + 3]; };

/** 買い物袋。奥の手に下げる。中身は toteContents で描く */
function drawTote(P: Painter, pose: Pose): void {
  const [hx, hy] = R(pose.aB.h);
  const [x, y] = toteAt(pose);
  // 持ち手
  P.line([hx - 3, hy + 3], [hx - 1, hy], OUTLINE).line([hx + 3, hy + 3], [hx + 1, hy], OUTLINE);
  const m = P.mask().poly([[x, y], [x + 11, y], [x + 12, y + 11], [x - 1, y + 11]]);
  P.fill(m, OUTLINE, { sep: 'outline', flat: true });
  // 面:左の2列は明るく、右の2列と底は影。口のふちは明るく、まん中に折り目
  m.each((px, py) => {
    let l = 0, r = 0;
    while (m.has(px - l - 1, py)) l++;
    while (m.has(px + r + 1, py)) r++;
    const c = py === y ? TOTE[0] : r < 2 || py >= y + 10 ? TOTE[2] : l < 2 ? TOTE[0] : TOTE[1];
    P.px(px, py, c);
  });
  for (let j = 3; j <= 8; j++) P.px(x + 7, y + j, TOTE[2]);
  P.px(x + 8, y + 3, TOTE[0]);
  // 持ち手をにぎる奥の手(胴に隠れないように描き直す)
  P.fill(P.mask().capsule([hx - 1.5, hy - 7], [hx - 1, hy - 4], 2.1), [CARDIGAN[1], CARDIGAN[2], CARDIGAN[2]], { sep: 'outline' });
  P.fill(P.mask().ellipse(hx, hy, HAND_R, HAND_R), [SKIN[1], SKIN[1], SKIN[2]], { sep: 'outline', hi: 0.4, lo: 0.8 });
}

/**
 * 袋の口からのぞく中身(手がかり。名前は logic/tells.ts と同じ)。
 * 市民は白い米袋(rice)、長ねぎ(leek)、フランスパン(bread)。ワルは金色の財布(loot)、人の腕時計(watch)、何台ものスマホ(phones)。
 * none は何も描かない(テストで、小物のない絵と比べるのに使う)。
 * 中身は袋の口のまん中寄りに置き、高さは7ドットまでにする(「持ち物」の窓のふちで切れないように)
 */
type ToteKind = 'rice' | 'leek' | 'bread' | 'loot' | 'watch' | 'phones' | 'none';
function toteContents(P: Painter, pose: Pose, kind: ToteKind): void {
  const [x, y] = toteAt(pose);
  switch (kind) {
    case 'rice':
      rampSprite(P, x + 4, y - 6, ['.000.', '00002', '02202', '00002', '00022', '.002.'], WHITE);
      break;
    case 'leek':
      rampSprite(P, x + 4, y - 7, ['1..1', '01.2', '0112', '.12.', '.ww.', '.wg.', '.wg.'], LEEK, { w: WHITE[0], g: SKIN[0] });
      break;
    case 'bread':
      rampSprite(P, x + 3, y - 7, ['...01', '..012', '..11.', '.012.', '.12..', '012..', '12...'], BREAD);
      break;
    case 'loot':
      rampSprite(P, x + 4, y - 5, ['.000.', '0o1o2', '01112', '11112', '11222'], GOLD);
      break;
    case 'watch':
      rampSprite(P, x + 3, y - 7, ['.1111.', '100002', '10o002', '10oo02', '100002', '.2222.', '..22..'], GOLD);
      break;
    case 'phones':
      rampSprite(P, x + 3, y - 7, ['bbb...', 'bwwbbb', 'bwwbww', 'bwwbww', 'bbbbww', '...bww', '...bbb'], PHONE, { b: PHONE[2], w: WHITE[2] });
      break;
  }
}

/** 袋と中身。手前の腕より後ろに描くときに使う */
function toteBehind(P: Painter, pose: Pose, kind: ToteKind): void {
  toteContents(P, pose, kind);
  drawTote(P, pose);
}

/** 買い物袋の女性の手がかり(絵のキーの後ろにつける名前 → 袋の中身。'' は元の絵) */
const SHOPPER_CIV_ITEMS: Record<string, ToteKind> = { '': 'rice', leek: 'leek', bread: 'bread' };
const SHOPPER_BAD_ITEMS: Record<string, ToteKind> = { '': 'loot', watch: 'watch', phones: 'phones' };

function pickpocketMischief(): Pose[] {
  const bag = (p: Pose): Pose => { const q = clonePose(p); q.aB = { e: [39, 28], h: [40, 35] }; return q; };
  const f0 = bag(withFace(moveUpper(STAND, 0, 1), 'sly'));
  f0.head = [36, 20]; f0.neck = [34, 21];
  f0.aF = { e: [33, 30], h: [38, 33] };
  const f1 = bag(withFace(moveUpper(movePose(STAND, 2, 0), 0, 1), 'sly'));
  f1.head = [38, 20]; f1.neck = [36, 21];
  f1.aF = { e: [38, 30], h: [45, 35] };
  f1.lF = { k: [36, 47], a: [39, 56] };
  const f2 = bag(withFace(moveUpper(movePose(STAND, 3, 0), 0, 1), 'grin'));
  f2.head = [40, 20]; f2.neck = [37, 21];
  f2.aF = { e: [41, 30], h: [49, 34] };
  f2.lF = { k: [37, 47], a: [41, 56] };
  const f3 = bag(withFace(movePose(STAND, 0, 0), 'grin'));
  f3.aF = { e: [30, 30], h: [37, 30] };
  return [f0, f1, f2, f3];
}

const shopperWithBag = (p: Pose): Pose => { const q = clonePose(p); q.aB = { e: [q.neck[0] + 7, q.neck[1] + 9], h: [q.neck[0] + 8, q.neck[1] + 16] }; return q; };

/** 市民:袋を持ち直す */
function shopperCiv(kind: ToteKind): { rows: PixelGrid[][]; civSort: Pose[]; civLook: Look } {
  const base = shopperWithBag(STAND);
  const civLook = shopperLook({ mid: drawTote, front: (P, p) => toteContents(P, p, kind) });
  const lift = (p: Pose, dy: number): Pose => { const q = clonePose(p); q.aB.h[1] -= dy; q.aB.e[1] -= Math.ceil(dy / 2); q.aB.h[0] -= 1; return q; };
  const civSort = [
    base,
    lift(moveUpper(base, 0, 1), 3),
    (() => { const q = lift(base, 2); q.aF = { e: [q.neck[0] + 1, q.neck[1] + 10], h: [q.aB.h[0] - 2, q.aB.h[1] + 2] }; return q; })(),
    lift(withFace(base, 'shut'), 1)
  ];
  // 驚く、吹っ飛ぶ、のびているコマでは袋を手放す
  const noBag = shopperLook();
  const rows = civRows(civLook, base, civSort, { walk: walkFrames(base).map(shopperWithBag), lookFor: (_p, row) => (row >= 3 ? noBag : civLook) });
  return { rows, civSort, civLook };
}

/** ワル:袋の口を手でふさぐ。悪さは市民のポケットから財布を抜く(抜くのは、いつも金色の財布) */
function shopperBad(kind: ToteKind): PixelGrid[][] {
  const base = shopperWithBag(STAND);
  const badLook = shopperLook({ mid: drawTote, front: (P, p) => toteContents(P, p, kind) });
  const cover = (p: Pose, dx = 0): Pose => {
    const q = clonePose(p);
    q.aF = { e: [q.neck[0] + 2, q.neck[1] + 11], h: [q.aB.h[0] - 3 + dx, q.aB.h[1] + 2] };
    return q;
  };
  const badSort = [
    cover(withFace(base, 'sly')),
    cover(withFace(moveUpper(base, 0, 1), 'sly', { down: true }), 1),
    cover(withFace(base, 'worried', { look: -1 }), 0),
    cover(withFace(base, 'sly'), 1)
  ];
  const noBag = shopperLook();
  const bad = civRows(badLook, base, badSort, { walk: walkFrames(base).map(shopperWithBag), lookFor: (_p, row) => (row >= 3 ? noBag : badLook) });
  const pp = pickpocketMischief();
  bad.push(pp.map((p, i) => drawPerson(shopperLook({
    mid: (P, q) => toteBehind(P, q, kind),
    front: i >= 2 ? (P, q) => rampSprite(P, Math.round(q.aF.h[0]) - 1, Math.round(q.aF.h[1]) - 3, ['0000', '0o11', '1111'], GOLD) : undefined
  }), p)));
  return bad;
}

// =====================================================================
// モヒカン
// =====================================================================
export const MOHAWK: Ramp = [md(7, 3, 6), md(6, 1, 5), md(3, 0, 3)];
const VEST: Ramp = [md(3, 2, 4), md(2, 1, 3), md(1, 1, 2)];
const RIPPED: Ramp = [md(3, 4, 5), md(2, 3, 4), md(1, 2, 3)];
const MOHAWK_BUILD: Build = { sh: 9, wa: 6.5, arm: 2.8, thigh: 3.3, shin: 2.7, hem: -1, chest: 2, tall: 1.03 };

function knife(P: Painter, h: Pt, ang: number): void {
  const c = Math.cos(ang), s = Math.sin(ang);
  const at = (d: number): Pt => [h[0] + c * d, h[1] + s * d];
  // 柄(手の後ろ)
  P.line(at(-3), at(-1), VEST[1]);
  const m = P.mask().capsule(at(2), at(8), 0.9, 0.4);
  P.fill(m, BLADE, { sep: 'outline', flat: true });
  P.line(at(2), at(8), BLADE[0]);
  P.px(Math.round(at(1.5)[0]), Math.round(at(1.5)[1]), OUTLINE);
}

export function mohawkLook(knifeAng: number | null): Look {
  return {
    skin: SKIN, hair: MOHAWK, hairStyle: HAIR_MOHAWK,
    top: VEST, sleeve: 'none', bottom: RIPPED, legs: 'pants', shoes: VEST, sole: OUTLINE,
    build: MOHAWK_BUILD,
    headExtra(g, pose) {
      // サングラス(横長の枠と2つのレンズ)と、ほおの傷
      const top = HAIR_MOHAWK.top + (pose.down ? 1 : 0);
      if (pose.face !== 'ko' && pose.face !== 'hurt') {
        for (let x = 6; x <= 12; x++) g.px(x, top + 4, OUTLINE);
        for (const x of [8, 10, 11]) g.px(x, top + 5, OUTLINE);
        g.px(7, top + 5, BLADE[0]);
      }
      g.px(7, top + 7, SKIN[2]); g.px(8, top + 8, SKIN[2]);
    },
    torso(P, pose) {
      const n = pose.neck, p = pose.hip;
      const lean = (p[0] - n[0]) / Math.max(1, p[1] - n[1]);
      // えりもとの V と、前のジッパー
      for (let dy = 0; dy <= 4; dy++) for (let dx = 0; dx <= 3 - Math.floor(dy * 0.7); dx++) pick(P, n[0] + 2 + dx + lean * dy, n[1] + dy, dx === 0 ? SKIN[1] : SKIN[0]);
      for (let dy = 5; dy <= 16; dy++) pick(P, n[0] + 3 + lean * dy, n[1] + dy, dy % 2 ? BLADE[1] : VEST[2]);
      // 肩のびょう
      pick(P, n[0] - 4, n[1] + 1, BLADE[0]); pick(P, n[0] - 6, n[1] + 3, BLADE[0]); pick(P, n[0] - 2, n[1] + 2, BLADE[0]);
      // ベルト
      for (let x = -6; x <= 6; x++) pick(P, p[0] + x, p[1] - 3, x === 2 ? BLADE[0] : OUTLINE);
    },
    front(P, pose) {
      // 破れたひざ
      const k = R(pose.lF.k);
      P.px(k[0], k[1], SKIN[0]).px(k[0] + 1, k[1], SKIN[1]).px(k[0], k[1] + 1, SKIN[1]);
      // 手首のトゲ
      const w = R(wristOf(pose, 'aF', 2.2));
      P.px(w[0], w[1], OUTLINE).px(w[0] - 1, w[1], OUTLINE).px(w[0] + 1, w[1], OUTLINE);
      if (knifeAng !== null) knife(P, pose.aB.h, knifeAng);
    }
  };
}

function mohawkSheets(): PixelGrid[][] {
  // 少しがに股で前かがみ
  const base = withFace(STAND, 'angry');
  base.lB = { k: [37, 47], a: [37, 56] }; base.lF = { k: [28, 47], a: [27, 56] };
  base.hip = [32, 38]; base.head = [34, 19]; base.neck = [33, 20];
  base.aB = { e: [41, 28], h: [45, 32] };
  base.aF = { e: [30, 30], h: [36, 33] };
  const K = -0.6;
  const look = mohawkLook(K);
  // ナイフをくるくる回す
  const twirl = [-1.4, -0.2, 1.2, 2.6];
  const sort = twirl.map((_, i) => {
    const q = withFace(i % 2 ? moveUpper(base, 0, 1) : base, i === 3 ? 'grin' : 'angry');
    q.aB = { e: [41, 28], h: [45, 30] };
    return q;
  });
  const rows = civRows(look, base, sort, {
    walk: walkFrames(base),
    lookFor: (p, row) => (row === 2 ? mohawkLook(twirl[sort.indexOf(p)]) : row >= 4 ? mohawkLook(null) : look)
  });
  // ナイフで脅す
  const f0 = withFace(movePose(base, -1, 0), 'angry');
  f0.aB = { e: [38, 24], h: [37, 17] };
  const f1 = withFace(movePose(base, 1, 0), 'angry');
  f1.head = [37, 19]; f1.neck = [35, 20];
  f1.aB = { e: [42, 25], h: [43, 20] };
  f1.lF = { k: [33, 47], a: [33, 56] };
  const f2 = withFace(movePose(base, 3, 0), 'grin');
  f2.head = [40, 20]; f2.neck = [38, 21];
  f2.aB = { e: [46, 27], h: [51, 27] };
  f2.lB = { k: [42, 47], a: [45, 56] }; f2.lF = { k: [30, 48], a: [26, 55], toe: 0.3 };
  const f3 = withFace(movePose(base, 2, 0), 'grin');
  f3.head = [38, 19]; f3.neck = [36, 20];
  f3.aB = { e: [44, 28], h: [48, 25] };
  f3.lB = { k: [41, 47], a: [43, 56] };
  const angs = [-1.9, -1.2, 0, -0.5];
  rows.push([f0, f1, f2, f3].map((p, i) => drawPerson(mohawkLook(angs[i]), p)));
  return rows;
}

// =====================================================================
// おばあさん
// =====================================================================
const GRAY_HAIR: Ramp = [md(7, 7, 7), md(5, 5, 6), md(3, 3, 4)];
const SHAWL: Ramp = [md(5, 3, 6), md(4, 2, 5), md(2, 1, 3)];
const LONGSKIRT: Ramp = [md(3, 3, 2), md(3, 3, 2), md(2, 2, 1)];
const CANE: Ramp = [md(4, 2, 1), md(4, 2, 1), md(4, 2, 1)];
const GRANNY_BUILD: Build = { sh: 7, wa: 5.5, arm: 2, thigh: 2.6, shin: 2, hem: 1, chest: 0 };

function grannyLook(extra: Partial<Look> = {}): Look {
  return {
    skin: SKIN, hair: GRAY_HAIR, hairStyle: HAIR_GRANNY,
    top: SHAWL, sleeve: 'long', bottom: LONGSKIRT, legs: 'longskirt', shoes: LEATHER,
    build: GRANNY_BUILD,
    headExtra(g, pose) {
      const top = HAIR_GRANNY.top + (pose.down ? 1 : 0);
      // めがね(上の縁と、白く光るレンズ)としわ
      if (pose.face !== 'ko') {
        for (let x = 7; x <= 12; x++) g.px(x, top + 4, OUTLINE);
        g.px(7, top + 5, GRAY_HAIR[0]); g.px(10, top + 5, GRAY_HAIR[0]);
      }
      g.px(7, top + 7, SKIN[1]); g.px(10, top + 7, SKIN[1]);
    },
    torso(P, pose) {
      const n = pose.neck;
      // ショールのふさ
      const lean = (pose.hip[0] - n[0]) / Math.max(1, pose.hip[1] - n[1]);
      for (let i = -5; i <= 6; i += 2) pick(P, n[0] + i + lean * 9, n[1] + 9 + (i % 4 === 1 ? 1 : 0), SHAWL[2]);
    },
    ...extra
  };
}

function drawCane(P: Painter, pose: Pose): void {
  const [hx, hy] = R(pose.aB.h);
  const foot: Pt = [hx + 3, 58];
  const m = P.mask().capsule([hx, hy - 1], foot, 0.6).union(P.mask().capsule([hx - 2, hy - 2], [hx + 1, hy - 2], 0.6)).union(P.mask().rect(hx - 3, hy - 2, 1, 2));
  P.fill(m, CANE, { sep: 'outline', flat: true });
  P.line([hx, hy - 1], foot, CANE[1]);
  P.line([hx - 2, hy - 2], [hx, hy - 2], CANE[0]);
  // 手を上に描き直す
  P.fill(P.mask().ellipse(hx, hy, 1.6, 1.6), SKIN, { sep: 'outline' });
}

function grannyBase(): Pose {
  const b: Pose = {
    head: [38, 23], face: 'normal',
    neck: [35, 24], hip: [30, 39],
    aB: { e: [40, 32], h: [43, 37] },
    aF: { e: [31, 32], h: [34, 38] },
    lB: { k: [34, 48], a: [34, 56] },
    lF: { k: [29, 48], a: [27, 56] }
  };
  return b;
}

function grannySheets(): { civ: PixelGrid[][]; civSort: Pose[]; look: Look } {
  const look = grannyLook({ front: drawCane });
  const base = grannyBase();
  // 腰をたたく
  const tap = (p: Pose, up: boolean): Pose => {
    const q = clonePose(p);
    q.aF = { e: [q.neck[0] - 7, q.neck[1] + 5], h: [q.hip[0] - 6, q.hip[1] - (up ? 7 : 4)] };
    return q;
  };
  const civSort = [
    tap(withFace(base, 'shut'), true),
    tap(withFace(moveUpper(base, 0, 1), 'hurt'), false),
    tap(withFace(base, 'shut'), true),
    tap(withFace(moveUpper(base, 0, 1), 'normal'), false)
  ];
  const walk = walkFrames(base, { swing: 0.6, armSwing: 0.4 }).map((q, i) => {
    q.aB = { e: [40, 32], h: [43 + (i === 0 ? 1 : i === 2 ? -1 : 0), 37 + (i % 2 ? -1 : 0)] };
    return q;
  });
  const civ = civRows(look, base, civSort, {
    walk,
    lookFor: (_p, row) => (row >= 4 ? grannyLook() : look)
  });
  return { civ, civSort, look };
}

// =====================================================================
// ボスの化けた姿:市民の絵を伸ばして、腕に水色の入れ墨を足す
// =====================================================================
function tattoo(P: Painter, pose: Pose): void {
  // 手前の前腕の、袖から出た肌のところに入れ墨(水色1色と、ふち色の線)
  const a = pose.aF;
  const c = R([a.e[0] + (a.h[0] - a.e[0]) * 0.2, a.e[1] + (a.h[1] - a.e[1]) * 0.2 + 1]);
  const pat = ['.11.', '1o11', '11o1', '.11.'];
  const skin = new Set<string>(SKIN);
  pat.forEach((r, j) => {
    for (let i = 0; i < 4; i++) {
      const x = c[0] - 2 + i, y = c[1] - 2 + j;
      const cur = P.g.get(x, y);
      if (r[i] === '.' || !cur || !skin.has(cur)) continue;
      P.px(x, y, r[i] === '1' ? TATTOO[1] : OUTLINE);
    }
  });
}

function disguiseLook(base: Look): Look {
  const b = base.build;
  const prev = base.front;
  return {
    ...base,
    sleeve: 'short',
    build: { ...b, sh: b.sh + 1, arm: b.arm + 0.4, thigh: b.thigh + 0.2 },
    front(P, pose) {
      tattoo(P, pose);
      prev?.(P, pose);
    }
  };
}

/** 化けた姿の3行(待機、歩く、sortIdle) */
const disguise = (look: Look, base: Pose, sort: Pose[], walk?: Pose[], sy?: number): PixelGrid[][] =>
  disguiseRows(disguiseLook(look), base, sort, { sx: 1.06, sy, walk });

// =====================================================================

/**
 * 手がかりの出し分けの絵を足す。items は絵のキーの後ろにつける名前 → 小物('' は元の絵 base そのもの)。
 * 表にない出し分けは描かない(PNGで差し替えたキーも描かない)
 */
function addTellSheets<T>(out: Record<string, PixelGrid[][]>, skip: Set<string>, base: string, items: Record<string, T>, build: (item: T) => PixelGrid[][]): void {
  for (const [suffix, item] of Object.entries(items)) {
    const key = suffix ? `${base}_${suffix}` : base;
    if (!skip.has(key)) out[key] = build(item);
  }
}

export function buildPeople(skip: Set<string>): Record<string, PixelGrid[][]> {
  const out: Record<string, PixelGrid[][]> = {};
  const need = (...k: string[]) => k.some((x) => !skip.has(x));
  addTellSheets(out, skip, 'hoodie_civ', HOODIE_CIV_ITEMS, hoodieCiv);
  addTellSheets(out, skip, 'hoodie_bad', HOODIE_BAD_ITEMS, hoodieBad);
  addTellSheets(out, skip, 'suit_civ', SUIT_CIV_ITEMS, suitCiv);
  addTellSheets(out, skip, 'suit_bad', SUIT_BAD_ITEMS, suitBad);
  // ボスの化けた姿も、市民と同じ小物から選ぶ(logic/tells.ts の bossItemsFor。持ち物でボスでないと分からないように)
  addTellSheets(out, skip, 'boss_disguise_suit', SUIT_CIV_ITEMS, (item) => disguise(suitLook({ front: item }), STAND, suitBossSort()));
  addTellSheets(out, skip, 'shopper_civ', SHOPPER_CIV_ITEMS, (k) => shopperCiv(k).rows);
  addTellSheets(out, skip, 'shopper_bad', SHOPPER_BAD_ITEMS, shopperBad);
  addTellSheets(out, skip, 'boss_disguise_shopper', SHOPPER_CIV_ITEMS, (k) => {
    const s = shopperCiv(k);
    return disguise(s.civLook, s.civSort[0], s.civSort, walkFrames(s.civSort[0]).map(shopperWithBag));
  });
  if (need('villain_mohawk')) out.villain_mohawk = mohawkSheets();
  if (need('granny_civ', 'boss_disguise_granny')) {
    const g = grannySheets();
    out.granny_civ = g.civ;
    const base = grannyBase();
    const walk = walkFrames(base, { swing: 0.6, armSwing: 0.4 }).map((q) => { q.aB = { e: [40, 32], h: [43, 37] }; return q; });
    out.boss_disguise_granny = disguise(g.look, base, g.civSort, walk, 1.15);
  }
  return out;
}

/**
 * テスト用:手がかりの小物を描かない、ステージ1の組の絵(出し分けの絵と比べて、小物のドットだけを取り出す。
 * src/art/variants.test.ts)。キーは元の絵と同じ
 */
export function buildItemlessPeople(): Record<string, PixelGrid[][]> {
  const none = (): void => {};
  const shopper = shopperCiv('none');
  return {
    hoodie_civ: hoodieCiv(none), hoodie_bad: hoodieBad(none),
    suit_civ: suitCiv(none), suit_bad: suitBad(none),
    boss_disguise_suit: disguise(suitLook({ front: none }), STAND, suitBossSort()),
    shopper_civ: shopper.rows, shopper_bad: shopperBad('none'),
    boss_disguise_shopper: disguise(shopper.civLook, shopper.civSort[0], shopper.civSort, walkFrames(shopper.civSort[0]).map(shopperWithBag))
  };
}
