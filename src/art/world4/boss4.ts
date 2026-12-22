// ビルのオーナー(親玉の正体)。96×96、足の裏は y=91、体の真ん中は x=48。
// 肩の張った白いスーツ、広いえりと紫のネクタイ、床まで届く紫のマント。なでつけた黒髪に白い一筋。目が紫に光る(超能力の紫 PSY)。
// 体は bossKit の道具で組み立てる(人の仕組み figure.ts は使わない)。
import { OUTLINE, PixelGrid, md } from '../lib';
import { Painter, type Pt } from '../world/pix';
import {
  type Act, type BArm, type BLeg, type BPose, type Bones, type Cuts, type FacePatch, type HeadMap, type Ramp4, Solid,
  alignFeet, alongLine, drawCloth, drawHand, drawNeckAndHead, drawScraps, dropShadow, farRamp, makePose, paint, paintHead, shoeMask, stroke
} from '../world/bossKit';
import { PSY } from './palette';

// ---------- 色(15色) ----------
/** 黒い髪、シャツ、靴。白いスーツの中の線もこの色 */
const DARK = md(1, 1, 2);
const SKIN: Ramp4 = [md(7, 6, 5), md(7, 5, 4), md(5, 3, 3)];
/** 白いスーツ(影は青みの灰色) */
const SUIT: Ramp4 = [md(7, 7, 7), md(5, 5, 6), md(3, 3, 5), DARK];
/** 紫のマント(超能力の紫 PSY とは別の、暗い紫) */
const CAPE: Ramp4 = [md(5, 2, 6), md(3, 1, 4), md(2, 0, 3), OUTLINE];
/** 白いスーツは、白い面を広く塗る */
const WHITE: Cuts = [0.56, 0.08, -0.5];
const SHOE: Ramp4 = [SUIT[2], DARK, OUTLINE];
const GOLD = md(7, 5, 1);
/** 化けていた服の切れはし(ドレスの女性、ウェイター、手品師)。表の色と影の色を交互に */
const SCRAP = [CAPE[0], CAPE[1], SUIT[0], SUIT[1], SUIT[2], DARK, GOLD, SKIN[2]];

// ---------- 頭 ----------

/** s 肌、h 髪、w v 白い一筋、b a c 肌の決まった色(ふつう、明るい、影)、o ふち色、d 黒、p q r 紫の光 */
const HEAD: HeadMap = {
  nx: 10, ny: 19,
  rows: [
    '......hhhhhhh......',
    '....hhhhhhhhhhh....',
    '...hhhhhwwwwwhhhh..',
    '..hhhhwwvvhhhhhhh..',
    '.hhhhwvhhhhhhhsss..',
    '.hhhwvhhhhhhssssss.',
    'hhhhvhhhhhssssssss.',
    'hhhhhhhhhsssssssss.',
    'hhhhhhhhsoosssssoo.',
    'hhhhssohsboooscoob.',
    'hhhsccsscpqpccspq..',
    '.hhsscsssccccssccb.',
    '.hhhsssssssssssabs.',
    '..hhsscssssssssabs.',
    '..hh.scsssscsssccc.',
    '..h..sscssscsssss..',
    '.....sscssooooos...',
    '.....cssssscccs....',
    '......cssssssss....',
    '.......cccsssc.....'
  ],
  auto: {
    s: { ramp: SKIN, ball: [10, 10, 10, 13], cut: [0.6, 0, -9] },
    h: { ramp: [SUIT[2], DARK, DARK], ball: [7, 7, 9, 9], cut: [0.9, 0.1, -9] }
  },
  fixed: { w: SUIT[0], v: SUIT[1], a: SKIN[0], b: SKIN[1], c: SKIN[2], o: OUTLINE, d: DARK, p: PSY[1], q: PSY[0], r: PSY[2] }
};
const FACES = {
  /** 冷たい笑い(片方の口の端だけ上げる) */
  smirk: [[9, 15, ['     o ', ' oooo  ']]],
  /** 歯を見せて笑う */
  grin: [[9, 14, ['       o', 'oo     o', ' owwwwo ', '  oooo  ']], [8, 11, ['rrr   rr']]],
  /** 叫ぶ */
  shout: [[10, 14, [' oooo ', 'owwwwo', 'orrooo', ' oooo ']], [8, 11, ['rrr   rr']]],
  hurt: [
    [8, 8, ['ssssssssss', 'soossssoos', 'csooosooss', 'soosccsoos']],
    [10, 14, [' oooo ', 'owwwwo', 'oooooo', ' cccc ']]
  ],
  ko: [
    [8, 8, ['ssssssssss', 'osossssosc', 'sosssssso ', 'osossssos ']],
    [10, 15, ['ooooo', 'ocoo ']]
  ]
} satisfies Record<string, FacePatch[]>;
type Face = keyof typeof FACES;

// ---------- 体 ----------

const BONES: Bones = { spine: 28, up: 14, fore: 13, thigh: 17.4, shin: 17.2, shF: [-12, 5], shB: [11, 4], hipW: 4, neck: 2 };

interface BossOpts {
  /** 化けた服の切れはし(大きいほど遠くへ) */
  scraps?: number;
  /** 念力の光を出す手 */
  glow?: ('F' | 'B')[];
  /** 光を大きくする */
  big?: boolean;
  /** 奥の腕を胴の手前に描く(腕組み) */
  cross?: boolean;
  /** マントのなびき:[すそが左右に広がる量、すそが左へ流れる量、すそが持ち上がる量] */
  cape?: readonly [number, number, number];
}

/** 白いそで、黒いシャツの袖口と金のカフス、手 */
function drawArm(P: Painter, arm: BArm, far: boolean): void {
  const su = far ? farRamp(SUIT) : SUIT, fold = far ? su[1] : su[2];
  const { s, e, h } = arm, up = alongLine(s, e), fo = alongLine(e, h);
  const S = new Solid(P).ball(up(0.08), 6, 5.6, 1).rod(s, e, 5.2, 4.3).rod(e, fo(0.72), 4.4, 3.5);
  paint(P, S, su, { cut: WHITE });
  // ひじの内側のしわ
  const bend = Math.sign((e[0] - s[0]) * (h[1] - e[1]) - (e[1] - s[1]) * (h[0] - e[0])) || 1;
  stroke(P, [fo(0.02, -bend * 3.4), fo(0.12, -bend * 0.5)], fold, S.m);
  stroke(P, [fo(0.22, -bend * 3.4), fo(0.24, -bend * 1.4)], fold, S.m);
  // 黒いシャツの袖口、金のカフス
  paint(P, new Solid(P).rod(fo(0.76), fo(0.84), 2.9), far ? [DARK, OUTLINE, OUTLINE] : [DARK, DARK, OUTLINE]);
  const c = fo(0.78, bend * 1.2);
  P.px(c[0], c[1], GOLD);
  drawHand(P, arm, 3.4, far ? farRamp(SKIN) : SKIN, [0.6, 0, -9]);
}

/** 折り目のついた白いズボンと、黒い革靴 */
function drawLeg(P: Painter, { j, k, a, toe }: BLeg, far: boolean): void {
  const su = far ? farRamp(SUIT) : SUIT, fold = far ? su[1] : su[2];
  const th = alongLine(j, k), sh = alongLine(k, a);
  const shoe = new Solid(P).slab(shoeMask(P, a, toe, 10, 4, 5, 2.5), 3);
  paint(P, shoe, far ? [DARK, OUTLINE, OUTLINE] : SHOE, { cut: [far ? 0.5 : 0.86, 0.1, -9] });
  const S = new Solid(P).rod(j, k, 5.8, 5).rod(k, sh(0.92), 5, 4.6);
  paint(P, S, su, { cut: WHITE });
  // 前の折り目(明るい線)と、その後ろの影。すそのたるみ
  stroke(P, [th(0.45, 1.6), th(1, 1.4), sh(0.5, 1.6), sh(0.86, 1.6)], su[0], S.m);
  stroke(P, [sh(0.8, -3.6), sh(0.72, 0.4)], fold, S.m);
  stroke(P, [th(0.92, -4.4), th(1, -1.4)], fold, S.m);
}

/** 念力の光:手のまわりの紫の火花(四方にとがった星) */
function psyHand(P: Painter, arm: BArm, big: boolean): void {
  const star = (x: number, y: number, r: number): void => {
    for (let i = -r; i <= r; i++) { const c = Math.abs(i) === r ? PSY[2] : PSY[1]; P.px(x + i, y, c); P.px(x, y + i, c); }
    P.px(x, y, PSY[0]);
    if (r > 2) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) P.px(x + dx, y + dy, PSY[0]);
  };
  // 体から遠い側に置く(顔や胴に重ならないように)
  const [hx, hy] = arm.h, out = hx < 48 ? -1 : 1;
  const at = (dx: number, dy: number): Pt => [Math.round(hx + out * dx), Math.max(3, Math.round(hy + dy))];
  star(...at(10, -1), big ? 3 : 2);
  star(...at(7, -8), 1);
  if (big) star(...at(7, 8), 1);
}

function drawBoss(act: Act, face: Face, o: BossOpts = {}): PixelGrid {
  const P = new Painter(96, 96), pose: BPose = makePose(BONES, act);
  const { T, hip } = pose, lying = pose.up;
  if (o.scraps) drawScraps(P, T(0, 14), o.scraps, SCRAP);

  // マント:肩から床まで。広がったすそが、体の両側に見える
  const [open, flow, lift] = o.cape ?? [0, 0, 0];
  const hem = Math.min(90, hip[1] + 36) - lift;
  if (lying) {
    // 倒れたら、体の下に広がる
    drawCloth(P, [T(-8, 0), T(-17, 16), T(-17, 44)], [T(8, 2), T(4, 20), T(-4, 50)], CAPE, { folds: 3, wave: 0.12 });
  } else {
    drawCloth(P,
      [T(-11, 0), [hip[0] - 18 - open * 0.5 - flow * 0.5, hip[1] - 9], [hip[0] - 22 - open - flow, hem]],
      [T(11, 0), [hip[0] + 15 + open * 0.4 - flow * 0.35, hip[1] - 8], [hip[0] + 18 + open * 0.8 - flow * 0.8, hem - 3]],
      CAPE, { folds: 6, wave: 0.07, dark: 0.35 });
  }

  // 奥の腕と脚
  if (!o.cross) drawArm(P, pose.aB, true);
  drawLeg(P, pose.lB, true);
  drawLeg(P, pose.lF, false);

  // 上着:張った肩、しぼったウエスト。ボタンの下で前が左右に開き、すそは腰のすぐ下で終わる
  const coat = P.mask().poly([
    T(-5, -2), T(5, -2), T(13, 1), T(14, 6), T(11.5, 14), T(9, 20), T(11, 27), T(12.4, 32.5), T(8.6, 33.5), T(4, 24.5), T(2.6, 24.5), T(-3, 34.5), T(-12, 33.5), T(-11, 27), T(-9, 20), T(-12.5, 13), T(-15, 6), T(-13.5, 1)
  ]);
  // すその下と、前の開きから見えるズボンは、上着の影になる
  const under = P.mask().poly([T(-11, 24), T(11, 24), T(12, 36), T(-11, 37.5)]);
  dropShadow(P, under, [SUIT, farRamp(SUIT)]);
  dropShadow(P, P.mask().poly([T(3.3, 24), T(9, 34.5), T(-4, 35.5)]), [SUIT, farRamp(SUIT)]);
  const S = new Solid(P).slab(coat, 5);
  // 胸の丸み
  S.bump(P.mask().poly([T(3, 0), T(12, 0), T(13, 33), T(5, 33)]).intersect(coat), -0.12);
  paint(P, S, SUIT, { cut: WHITE });
  // ウエストのしわ(ボタンから外へ)と、わきのポケット
  stroke(P, [T(1, 21), T(-4, 21.5), T(-7, 23)], SUIT[2], coat);
  stroke(P, [T(6, 20), T(8, 22)], SUIT[2], coat);
  stroke(P, [T(-9, 27.5), T(-3.5, 28.5)], SUIT[2], coat);
  // 黒いシャツと紫のネクタイ
  const vee = P.mask().poly([T(-3, -2), T(7, -2), T(4.6, 17), T(2.6, 17)]);
  vee.each((x, y) => { P.px(x, y, DARK); });
  const tie = P.mask().poly([T(1, 1), T(4.6, 1), T(4, 4), T(5.2, 12), T(3.6, 17), T(1.6, 12), T(2, 4)]).intersect(vee);
  tie.each((x, y) => { P.px(x, y, tie.has(x - 1, y) ? (tie.has(x + 1, y) ? CAPE[1] : CAPE[2]) : CAPE[0]); });
  // 広いえり(先がとがる)
  for (const pts of [
    [T(-3, -2), T(-7, -1), T(-10.5, 7), T(-6.5, 7), T(-8, 10), T(2.6, 18.5), T(-1, 6)],
    [T(6.6, -2), T(9, 0), T(11.5, 7), T(8.6, 7), T(9.6, 10), T(4.4, 18.5), T(6, 6)]
  ]) {
    const m = P.mask().poly(pts);
    paint(P, new Solid(P).slab(m, 2.5), [SUIT[0], SUIT[0], SUIT[1], SUIT[2]], { sep: 'line' });
  }
  // 金のボタン
  for (const y of [18.5, 22.5]) { const q = T(3.4, y); P.rect(q[0], q[1], 2, 2, GOLD); }

  if (o.cross) drawArm(P, pose.aB, false);
  // マントの立てたえり:先のとがった2枚の布。内側は暗い裏地、外側へ折れた面とふちが明るい
  const collar = (pts: Pt[], fold: Pt[], [edge, out, lining]: readonly string[]): void => {
    const m = P.mask().poly(pts);
    P.fill(m, lining!, { flat: true, sep: 'outline' });
    P.mask().poly(fold).intersect(m).each((x, y) => { P.px(x, y, out!); });
    stroke(P, [pts[1]!, pts[2]!], edge!, m);
  };
  collar([T(5, 3), T(8, -5), T(16, -13), T(15.5, -3), T(12, 3)], [T(16, -14), T(18, -3), T(13, 4), T(10, 4), T(13, -4)], [CAPE[1], CAPE[2], OUTLINE]);
  collar([T(-3, 4), T(-7, -5), T(-16, -14), T(-16, -3), T(-13, 3)], [T(-16, -15), T(-18, -3), T(-14, 4), T(-9, 4), T(-13, -4)], [CAPE[0], CAPE[1], CAPE[2]]);
  drawNeckAndHead(P, pose, paintHead(HEAD, FACES[face], pose.up), 3.2, SKIN, -1);
  drawArm(P, pose.aF, false);
  const ho = alongLine(T(-13, 1), T(-6, 3));
  paint(P, new Solid(P).rod(ho(0), ho(1), 2.6, 2), CAPE);
  const cl = T(-6, 3);
  P.rect(cl[0] - 1, cl[1] - 1, 3, 3, GOLD).px(cl[0], cl[1], SUIT[0]);
  for (const s of o.glow ?? []) psyHand(P, s === 'F' ? pose.aF : pose.aB, !!o.big);
  P.outline();
  return P.g;
}

/** 立ち姿:脚を開いて、胸を張る */
const STAND: Act = {
  hip: [48, 52], lean: -2, aF: [-8, 14], aB: [12, 24], lF: [39, 86], lB: [57, 86]
};
const act = (a: Partial<Act>): Act => ({ ...STAND, ...a });

export function buildBoss4(): PixelGrid[][] {
  // 0 正体を現す:しゃがんで力をためる → 化けた服が念力で吹き飛ぶ → 伸び上がって両手を広げる → 手をさしのべて立つ
  const reveal = [
    drawBoss(act({ hip: [44, 70], lean: 22, sq: 0.9, head: [1, 2], aF: [36, 128], aB: [6, 122], lF: [25, 87, 60], lB: [60, 86] }), 'smirk', { scraps: 1, cape: [5, 2, 0] }),
    drawBoss(act({ hip: [51, 55], lean: -8, sq: 0.98, tilt: -2, aF: [-48, -100, 'open'], aB: [66, 112, 'open'], lF: [34, 86], lB: [63, 86] }), 'shout', { scraps: 2, glow: ['F', 'B'], cape: [12, 0, 12] }),
    drawBoss(act({ hip: [48, 52], lean: -3, sq: 1.02, aF: [-104, -148, 'open'], aB: [106, 150, 'open'], lF: [38, 86], lB: [59, 86] }), 'shout', { scraps: 3, glow: ['F', 'B'], big: true, cape: [14, 0, 18] }),
    drawBoss(act({ hip: [46, 52], aF: [-34, 66], aB: [62, 94, 'palm'] }), 'grin', { scraps: 4, glow: ['B'], cape: [6, 2, 4] })
  ].map((g) => alignFeet(g));

  // 1 待機:腕を組んで、見下ろす。息をするとマントのすそが少し広がる
  const idleAct = act({ lean: -7, lF: [35, 86], lB: [61, 86], aF: [-16, 99, 'fist', 1.8], aB: [16, -86, 'fist', 1.1] });
  const idle = [
    alignFeet(drawBoss(idleAct, 'smirk', { cross: true, cape: [6, 0, 0] })),
    alignFeet(drawBoss({ ...idleAct, sq: 0.965 }, 'smirk', { cross: true, cape: [8, 1, 1] }))
  ];

  // 2 暴れる:腰を落として両手で物を浮かせる → 伸び上がって持ち上げる → 踏みこんで投げつける → 腕を振りぬいてひるがえす
  const rampage = [
    drawBoss(act({ hip: [46, 58], lean: 6, sq: 0.94, aF: [-46, -88, 'open'], aB: [42, 92, 'open'], lF: [32, 86], lB: [60, 86] }), 'grin', { glow: ['F', 'B'], cape: [4, 2, 0] }),
    drawBoss(act({ hip: [47, 53], lean: -10, sq: 1.02, tilt: -1, aF: [-128, -172, 'open'], aB: [118, 164, 'open'], lF: [37, 86], lB: [59, 86] }), 'shout', { glow: ['F', 'B'], big: true, cape: [10, 0, 14] }),
    drawBoss(act({ hip: [42, 58], lean: 22, sq: 1.02, aF: [70, 88, 'open', 1.3], aB: [70, 84, 'open'], lF: [22, 86, 16], lB: [60, 86] }), 'shout', { glow: ['F'], big: true, cape: [2, 12, 12] }),
    drawBoss(act({ hip: [47, 53], lean: -6, aF: [-36, 34], aB: [94, 134, 'open'], lF: [34, 86], lB: [59, 86] }), 'grin', { glow: ['B'], cape: [8, 6, 8] })
  ].map((g) => alignFeet(g));

  // 3 ラッシュを受ける:のけぞる ⇔ 体を折る
  const hit = [
    drawBoss(act({ hip: [47, 54], lean: -18, tilt: -4, aF: [-50, -20, 'open'], aB: [50, 96, 'open'], lF: [40, 86], lB: [62, 85, -14] }), 'hurt', { cape: [4, -4, 4] }),
    drawBoss(act({ hip: [44, 56], lean: 12, sq: 0.95, tilt: -2, head: [-1, 1], aF: [-26, 20, 'open'], aB: [54, 70, 'open'], lF: [36, 86], lB: [59, 86] }), 'hurt', { cape: [4, 4, 4] })
  ].map((g) => alignFeet(g));

  // 4 やられる:よろける → ひざをつく → 後ろへ倒れる → あおむけでのびる
  const defeat = [
    alignFeet(drawBoss(act({ hip: [51, 54], lean: -24, tilt: -4, aF: [-52, -80, 'open'], aB: [58, 104, 'open'], lF: [43, 86], lB: [69, 80, -24] }), 'hurt', { cape: [6, -6, 8] })),
    alignFeet(drawBoss(act({ hip: [44, 70], lean: 20, sq: 0.94, head: [1, 2], aF: [8, 24, 'open'], aB: [34, 6, 'open'], lF: [57, 86], lB: [28, 87, 60] }), 'hurt', { cape: [4, 4, 0] })),
    drawBoss(act({ hip: [56, 62], lean: -62, up: true, head: [0, 1], aF: [-46, -100, 'open'], aB: [128, 150, 'open'], lF: [82, 78, -30], lB: [84, 58, -50] }), 'ko'),
    alignFeet(drawBoss(act({ hip: [62, 66], lean: -90, up: true, head: [0, 9], aF: [62, 88, 'open'], aB: [48, 104, 'open'], lF: [85, 78, -50], lB: [84, 64, -40] }), 'ko', { cross: true }))
  ];

  // 5 念力の選択:手を合わせて力を集める → 両手を上げて、客とシャンデリアを浮かせる(左上の客へ奥の手、真上のシャンデリアへ手前の手)
  const up = act({ hip: [48, 51], lean: -5, sq: 1.03, lF: [37, 86], lB: [59, 86] });
  const cast = [
    drawBoss(act({ hip: [47, 57], lean: 6, sq: 0.95, aF: [-24, 116, 'open'], aB: [30, 136, 'open'], lF: [35, 86], lB: [60, 86] }), 'smirk', { glow: ['B'], cape: [3, 0, 0] }),
    drawBoss({ ...up, aF: [-108, -158, 'open'], aB: [104, 154, 'open'] }, 'shout', { glow: ['F', 'B'], cape: [8, 0, 8] }),
    drawBoss({ ...up, sq: 1.05, aF: [-116, -164, 'open'], aB: [112, 160, 'open'] }, 'grin', { glow: ['F', 'B'], big: true, cape: [13, 0, 15] }),
    drawBoss({ ...up, aF: [-112, -160, 'open'], aB: [108, 156, 'open'] }, 'grin', { glow: ['F', 'B'], cape: [11, 2, 12] })
  ].map((g) => alignFeet(g));
  return [reveal, idle, rampage, hit, defeat, cast];
}
