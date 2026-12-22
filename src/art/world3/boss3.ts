// 宇宙人の親玉(正体)。96×96、足の裏は y=91、体の真ん中は x=48。
// 大きな頭に黒い大きな目と触角。銀の胸当てと軍服、金の房のついた肩章、紫の高いえりとマント、紫の手袋と長靴。
// 目と触角の玉、胸の宝石、ベルトの留め具は黄緑(くずれと同じ色)。
// 体は bossKit の道具で組み立てる(人の仕組み figure.ts は使わない)。
import { OUTLINE, PixelGrid, md } from '../lib';
import { Painter, type Pt } from '../world/pix';
import {
  type Act, type BArm, type BLeg, type Bones, type HeadArt, type Ramp4, Solid,
  alignCenter, alignFeet, alongLine, drawCloth, drawHand, drawNeckAndHead, drawScraps, dropShadow, farRamp, headLight, makePose, paint, shoeMask, stroke, turnHead
} from '../world/bossKit';
import { GLITCH } from './palette';

// ---------- 色(15色) ----------
/** 宇宙人の肌(うすい青緑) */
const ASKIN: Ramp4 = [md(5, 7, 6), md(3, 6, 5), md(2, 4, 4)];
const CAPE: Ramp4 = [md(5, 2, 6), md(3, 1, 4), md(2, 0, 3), OUTLINE];
/** 銀の軍服と胸当て */
const SUIT: Ramp4 = [md(7, 7, 7), md(5, 5, 6), md(3, 3, 4), CAPE[2]];
/** 肩章の房、ふちどり、ベルト */
const GOLD: Ramp4 = [md(7, 5, 1), md(5, 4, 1), CAPE[2]];
const GLOW: Ramp4 = [GLITCH[0], GLITCH[1], GLITCH[2]];
/** 磨いた金属は、明るい所と暗い所の差を大きくして、影の側に照り返しを入れる */
const METAL = [0.72, 0.3, -0.1] as const;
/** 化けていた服の切れはし(おじさんのカーディガン、着ぐるみ、店員のシャツ)。表の色と影の色を交互に */
const SCRAP = [GOLD[0], GOLD[1], SUIT[0], SUIT[1], GOLD[1], CAPE[2]];

type Face = 'smirk' | 'grin' | 'shout' | 'hurt' | 'ko';

// ---------- 頭 ----------

/** 頭の格子の大きさ、首がつながる点、触角の分の余白 */
const HW = 28, HH = 27, NX = 14, NY = 25, AY = 5;

function bossHead(face: Face, up: boolean): HeadArt {
  const P = new Painter(HW, HH), light = headLight(up);
  // 大きな頭(後ろにふくらんだ卵形)と、細いあご
  const m = P.mask().ellipse(13, 11, 10.8, 9.6)
    .union(P.mask().poly([[4.6, 14], [23.6, 12.6], [22.4, 18.6], [18.6, 24], [14.6, 25.4], [10, 22.4]]));
  const S = new Solid(P, light).ball([12, 12], 13, 15).clip(m);
  paint(P, S, ASKIN, { sep: 'none', cut: [0.7, 0.24, -9] });
  const put = (pts: [number, number][], c: string): void => { for (const [x, y] of pts) P.px(x, y, c); };
  // 頭の骨のみぞ(後ろへ流れる)と、こけたほお
  P.line([7, 5], [5, 8], ASKIN[1]).line([11, 3], [8, 6], ASKIN[1]);
  P.line([11, 19], [13, 22], ASKIN[2]).line([10, 18], [10, 19], ASKIN[2]);
  if (face === 'ko') {
    // 目を回す(大きな×)
    P.line([13, 12], [18, 17], OUTLINE).line([18, 12], [13, 17], OUTLINE).line([14, 12], [18, 16], OUTLINE);
    P.line([21, 12], [23, 15], OUTLINE).line([23, 12], [21, 15], OUTLINE);
  } else if (face === 'hurt') {
    // ぎゅっとつぶる(太い「>」の形と、しわ)
    for (const d of [0, 1]) {
      P.line([12, 12 + d], [17, 14 + d], OUTLINE).line([17, 14 + d], [12, 16 + d], OUTLINE);
      P.line([24, 12 + d], [21, 14 + d], OUTLINE).line([21, 14 + d], [23, 16 + d], OUTLINE);
    }
    P.line([13, 10], [18, 11], ASKIN[2]);
  } else {
    // つり上がった大きな黒い目。奥は細い
    const eyes = P.mask().poly([[11, 14.6], [14.6, 11.6], [20.4, 13.6], [19.8, 17], [16, 18.6], [12.6, 17.4]])
      .union(P.mask().poly([[21.6, 14], [24, 12], [23.8, 15.6], [22, 17.4]]));
    eyes.each((x, y) => { P.px(x, y, OUTLINE); });
    // 黄緑の光
    put([[14, 14], [15, 14]], GLITCH[1]); P.px(14, 13, GLITCH[0]); put([[23, 14]], GLITCH[1]);
    if (face !== 'smirk') { put([[15, 13], [15, 15], [16, 15], [16, 14]], GLITCH[1]); put([[14, 14], [15, 14]], GLITCH[0]); P.px(23, 15, GLITCH[1]); }
    // にらむまぶたの影
    P.line([12, 12], [14, 10], ASKIN[2]).line([15, 10], [20, 12], ASKIN[2]).line([22, 12], [23, 11], ASKIN[2]);
  }
  // 口(小さい)
  if (face === 'smirk') { P.line([15, 21], [19, 21], OUTLINE); P.px(20, 20, OUTLINE); P.line([16, 22], [18, 22], ASKIN[2]); }
  else if (face === 'grin') { P.line([14, 20], [20, 20], OUTLINE); P.line([15, 21], [19, 21], GLITCH[0]); P.line([16, 22], [18, 22], OUTLINE); P.px(21, 19, OUTLINE); }
  else if (face === 'shout') { P.rect(15, 20, 5, 3, OUTLINE); P.line([16, 20], [18, 20], GLITCH[0]); P.line([16, 22], [18, 22], CAPE[1]); }
  else if (face === 'hurt') { P.rect(15, 20, 5, 3, OUTLINE); P.line([16, 20], [18, 20], GLITCH[0]); }
  else { P.line([15, 21], [18, 21], OUTLINE); P.px(16, 22, CAPE[1]); P.px(17, 22, CAPE[1]); }
  // 触角(後ろへしなる2本)と黄緑の玉。頭の上に AY ドット足した格子に、頭より奥に描く
  const A = new Painter(HW, HH + AY);
  paint(A, new Solid(A, light).tube([[11, 4 + AY, 1.1], [8, 4.6, 0.9], [6, 2.5, 0.8]]).tube([[17, 4 + AY, 1.1], [19, 4.6, 0.9], [21.6, 2.5, 0.8]]), ASKIN, { sep: 'none' });
  for (const [x, y] of [[5, 2.4], [22.4, 2.4]] as const) paint(A, new Solid(A, light).ball([x, y], 2.1, 2.1), GLOW, { sep: 'outline', cut: [0.7, 0.1, -9] });
  A.blit(P.g, 0, AY, 'outline');
  return turnHead({ g: A.g, nx: NX, ny: NY + AY }, up);
}

// ---------- 体 ----------

const BONES: Bones = { spine: 24, up: 13.5, fore: 13, thigh: 17.4, shin: 17.2, shF: [-13, 6], shB: [12, 5], hipW: 4.5, neck: -2 };

interface BossOpts {
  /** 化けた服の切れはし(大きいほど遠くへ) */
  scraps?: number;
  /** 目から出る光線の向き(度。0で右、正で下へ) */
  beam?: number;
  /** 奥の腕を胴の手前に描く(腕組み) */
  cross?: boolean;
  /** マントのなびき:[すそが左右に広がる量、すそが左へ流れる量、すそが持ち上がる量] */
  cape?: readonly [number, number, number];
}

/** 銀のそで、金の輪のついた紫の長い手袋、青緑の長い指、肩章 */
function drawArm(P: Painter, arm: BArm, far: boolean, T: (x: number, y: number) => Pt): void {
  const su = far ? farRamp(SUIT) : SUIT, cp = far ? farRamp(CAPE) : CAPE;
  const { s, e, h } = arm, up = alongLine(s, e), fo = alongLine(e, h);
  const S = new Solid(P).rod(s, e, 5.4, 4.4).rod(e, fo(0.5), 4.5, 4);
  paint(P, S, su);
  const bend = Math.sign((e[0] - s[0]) * (h[1] - e[1]) - (e[1] - s[1]) * (h[0] - e[0])) || 1;
  stroke(P, [up(0.9, -bend * 4), up(0.96, 0)], su[2], S.m);
  stroke(P, [up(0.7, -bend * 4), up(0.76, -bend)], su[2], S.m);
  drawHand(P, arm, 3.5, far ? farRamp(ASKIN) : ASKIN, [0.6, 0, -9]);
  // 口の広がった手袋の筒
  paint(P, new Solid(P).tube([[...fo(0.36), 5], [...fo(0.56), 4], [...fo(0.8), 3.2]], 1), cp, { cut: METAL });
  paint(P, new Solid(P).rod(fo(0.34, 4.6), fo(0.34, -4.6), 1), far ? farRamp(GOLD) : GOLD, { sep: 'none', cut: [0.3, -0.2, -9] });
  // 肩章:銀の丸い肩当て、金のふち、たれ下がる金の房
  const side = far ? 1 : -1, c: Pt = [s[0] + side * 1.2, s[1] - 1.6];
  const ang = Math.atan2(T(1, 0)[1] - T(0, 0)[1], T(1, 0)[0] - T(0, 0)[0]);
  const at = (x: number, y: number): Pt => [c[0] + Math.cos(ang) * x - Math.sin(ang) * y, c[1] + Math.sin(ang) * x + Math.cos(ang) * y];
  const gd = far ? farRamp(GOLD) : GOLD;
  const fringe = P.mask();
  for (let i = -7; i <= 7; i++) {
    const len = 7.4 - Math.abs(i) * 0.22 - (i % 2 ? 1 : 0);
    for (let q = 0; q <= len; q += 0.5) { const p = at(i, q); fringe.set(p[0], p[1]); }
  }
  paint(P, new Solid(P).slab(fringe, 1), gd, { sep: 'outline', cut: [-9, -9, -9] });
  for (let i = -6; i <= 7; i += 2) stroke(P, [at(i, 2), at(i, 7)], gd[1], fringe);
  const dome = P.mask().poly([at(-8.6, 2), at(-8, -2), at(-4.6, -5.2), at(0, -6), at(4.6, -5.2), at(8, -2), at(8.6, 2), at(4, 3.4), at(0, 3.8), at(-4, 3.4)]);
  paint(P, new Solid(P).slab(dome, 4.5), su, { sep: 'outline', cut: METAL, rim: far ? undefined : -0.5 });
  stroke(P, [at(-7.8, 1.6), at(-4, 2.6), at(0, 3), at(4, 2.6), at(7.8, 1.6)], gd[0]);
}

/** ももの張った銀のズボン(横に紫の線)と、金のふちの紫の長靴 */
function drawLeg(P: Painter, { j, k, a, toe }: BLeg, far: boolean): void {
  const su = far ? farRamp(SUIT) : SUIT, cp = far ? farRamp(CAPE) : CAPE, gd = far ? farRamp(GOLD) : GOLD;
  const th = alongLine(j, k), sh = alongLine(k, a);
  const S = new Solid(P).tube([[...j, 6.2], [...th(0.4), 7], [...k, 5]]).rod(k, sh(0.5), 5, 4.6);
  paint(P, S, su);
  stroke(P, [th(0.1, -2.4), th(0.45, -3.2), th(0.95, -2)], cp[1], S.m);
  stroke(P, [th(0.1, -1.4), th(0.45, -2.2), th(0.95, -1)], cp[0], S.m);
  stroke(P, [th(0.8, 5), th(0.9, 1)], su[2], S.m);
  const shoe = shoeMask(P, a, toe, 11, 4.4, 5, 3);
  const B = new Solid(P).slab(shoe, 3.4).tube([[...sh(0.42), 5.4], [...sh(0.65), 5], [...sh(0.95), 3.8]], 1);
  paint(P, B, cp, { cut: [0.8, 0.36, -0.3], rim: -0.72 });
  // はき口の金のふち(前が高い)と、すねの光
  paint(P, new Solid(P).rod(sh(0.33, 5), sh(0.46, -5), 1.2), gd, { sep: 'outline', cut: [0.4, -0.2, -9] });
  shoe.each((x, y) => { if (!shoe.has(x, y + 1)) P.px(x, y, OUTLINE); });
}

/** 目から出る黄緑の光線(暴れるコマ)。先はコマの中で細くとがらせて終える */
function eyeBeam(P: Painter, from: Pt, deg: number): void {
  const ux = Math.cos((deg * Math.PI) / 180), uy = Math.sin((deg * Math.PI) / 180);
  const L = Math.min((93 - from[0]) / Math.max(0.01, ux), (86 - from[1]) / Math.max(0.01, uy));
  const at = (t: number): Pt => [from[0] + ux * L * t, from[1] + uy * L * t];
  const layer = (r: number, c: string, end: number): void => {
    P.mask().capsule(from, at(0.55), r * 0.5, r).union(P.mask().capsule(at(0.55), at(end), r, 0.2)).each((x, y) => { P.px(x, y, c); });
  };
  layer(4.4, GLITCH[2], 1); layer(3.2, GLITCH[1], 0.96); layer(1.5, GLITCH[0], 0.88);
  // 目元のはじける光
  for (const [dx, dy] of [[-4, -4], [-5, 0], [-3, 4], [3, -5]] as const) stroke(P, [[from[0] + dx * 0.5, from[1] + dy * 0.5], [from[0] + dx, from[1] + dy]], GLITCH[1]);
}

function drawBoss(act: Act, face: Face, o: BossOpts = {}): PixelGrid {
  const P = new Painter(96, 96), pose = makePose(BONES, act), { T, hip } = pose;
  if (o.scraps) drawScraps(P, T(0, 12), o.scraps, SCRAP);
  // マント:肩から足首まで。すそはぎざぎざ
  const [open, flow, lift] = o.cape ?? [0, 0, 0];
  const hem = Math.min(90, hip[1] + 35) - lift;
  if (pose.up) {
    drawCloth(P, [T(-8, 0), T(-19, 16), T(-19, 42)], [T(8, 2), T(4, 20), T(-4, 48)], CAPE, { folds: 3, wave: 0.2 });
  } else {
    drawCloth(P,
      [T(-13, 0), [hip[0] - 20 - open * 0.5 - flow * 0.5, hip[1] - 9], [hip[0] - 24 - open - flow, hem]],
      [T(13, 0), [hip[0] + 18 + open * 0.4 - flow * 0.35, hip[1] - 8], [hip[0] + 22 + open * 0.8 - flow * 0.8, hem - 2]],
      CAPE, { folds: 5, wave: 0.16, dark: 0.3 });
  }
  if (!o.cross) drawArm(P, pose.aB, true, T);
  drawLeg(P, pose.lB, true);
  drawLeg(P, pose.lF, false);

  // 軍服のすそ(金のふち。前が開く)
  const skirt = P.mask().poly([T(-9.5, 19), T(9.5, 19), T(12, 29), T(5.6, 30), T(2.4, 24), T(0.4, 30.4), T(-12, 30)]);
  dropShadow(P, P.mask().poly([T(-11, 29), T(11, 29), T(10, 34), T(-10, 34)]), [SUIT, farRamp(SUIT)]);
  paint(P, new Solid(P).slab(skirt, 4), SUIT);
  stroke(P, [T(-12, 29), T(0, 29.4), T(2, 25)], GOLD[0], skirt);
  stroke(P, [T(3, 25), T(6, 29), T(12, 28)], GOLD[1], skirt);
  stroke(P, [T(-5, 24), T(-6.2, 28)], SUIT[2], skirt);
  stroke(P, [T(8, 24), T(8.8, 27)], SUIT[2], skirt);
  // 胴と、筋肉の形をした銀の胸当て
  const body = P.mask().poly([T(-6, -2), T(6, -2), T(13, 1), T(14, 7), T(11, 14), T(9, 22), T(-9, 22), T(-12, 14), T(-15, 7), T(-14, 1)]);
  const S = new Solid(P).slab(body, 6)
    .ball(T(-5.6, 7), 8.4, 6.6, 3).ball(T(7.4, 7), 6.4, 6.4, 3);
  for (const y of [15, 19]) S.ball(T(-2.4, y), 5, 2.4, 6.5).ball(T(5.4, y), 4, 2.4, 6.5);
  S.clip(body);
  paint(P, S, SUIT, { cut: METAL, rim: -0.42 });
  stroke(P, [T(-13, 11), T(-8, 13.4), T(-2, 13), T(1.4, 10.6), T(4, 12.8), T(9, 12.8), T(13, 10)], CAPE[2], body);
  stroke(P, [T(1.6, 3), T(1.6, 10)], SUIT[2], body);
  // 肩から胸へかかる金の飾りひも
  for (const [r, c] of [[4.5, GOLD[1]], [3, GOLD[0]]] as const) {
    const pts: Pt[] = [];
    for (let i = 0; i <= 8; i++) pts.push(T(-12 + i * 1.65, 3 + Math.sin((i / 8) * Math.PI) * r + i * 0.3));
    stroke(P, pts, c, body);
  }
  // 胸の宝石(黄緑)と金の台
  const gem = T(1.6, 6.4);
  paint(P, new Solid(P).ball(gem, 3.4, 3.4), GOLD, { sep: 'outline', cut: [0.2, -0.4, -9] });
  paint(P, new Solid(P).ball(gem, 2, 2), GLOW, { sep: 'none', cut: [0.7, 0.1, -9] });
  // ベルトと光る留め具
  const belt = new Solid(P).rod(T(-9, 22.4), T(9, 22.4), 2);
  paint(P, belt, CAPE, { cut: [0.6, 0, -0.5] });
  paint(P, new Solid(P).slab(P.mask().poly([T(-1, 19.6), T(5, 19.6), T(5, 25.4), T(-1, 25.4)]), 1.5), GOLD, { sep: 'outline', cut: [0.3, -0.3, -9] });
  const bq = T(1.6, 22);
  P.rect(bq[0], bq[1] - 1, 2, 3, GLITCH[1]).px(bq[0], bq[1] - 1, GLITCH[0]);

  if (o.cross) drawArm(P, pose.aB, false, T);
  // 首の後ろに高く立てた紫のえり
  paint(P, new Solid(P).slab(P.mask().poly([T(2, 1), T(9, -12), T(16, -12), T(14, 1), T(8, 5)]), 3), farRamp(CAPE), { sep: 'outline' });
  paint(P, new Solid(P).slab(P.mask().poly([T(-1, 3), T(-10, -13), T(-17, -12), T(-15, 1), T(-8, 5)]), 3), CAPE, { sep: 'outline' });
  drawNeckAndHead(P, pose, bossHead(face, pose.up), 2.8, ASKIN, 0);
  // えりの前(金の留め具)
  paint(P, new Solid(P).slab(P.mask().poly([T(-8, 0), T(-2, 1), T(2, 3.4), T(-3, 5), T(-9, 4)]), 2), CAPE, { sep: 'outline' });
  if (o.beam !== undefined) eyeBeam(P, [pose.head[0] + 4, pose.head[1] - 10], o.beam);
  drawArm(P, pose.aF, false, T);
  P.outline();
  return P.g;
}

/** 立ち姿:脚を開いて、胸を張る */
const STAND: Act = { hip: [48, 54], lean: -2, aF: [-10, 14], aB: [14, 24], lF: [38, 86], lB: [58, 86] };
const act = (a: Partial<Act>): Act => ({ ...STAND, ...a });

export function buildBoss3(): PixelGrid[][] {
  // 0 正体を現す:片ひざをついて力をためる → 化けた服を裂く → 伸び上がって両手を広げる → 片手をさしのべる
  const reveal = [
    drawBoss(act({ hip: [44, 70], lean: 20, sq: 0.9, head: [1, 1], aF: [36, 118], aB: [6, 122], lF: [25, 87, 60], lB: [60, 86] }), 'smirk', { scraps: 1, cape: [5, 2, 0] }),
    drawBoss(act({ hip: [48, 56], lean: -8, sq: 0.98, aF: [-70, -118, 'open'], aB: [72, 118, 'open'], lF: [34, 86], lB: [63, 86] }), 'shout', { scraps: 2, cape: [10, 0, 12] }),
    drawBoss(act({ hip: [48, 53], lean: -3, sq: 1.02, aF: [-100, -150, 'open'], aB: [102, 152, 'open'], lF: [38, 86], lB: [59, 86] }), 'shout', { scraps: 3, cape: [13, 0, 18] }),
    drawBoss(act({ aF: [-34, 52], aB: [66, 96, 'open'] }), 'grin', { scraps: 4, cape: [6, 2, 4] })
  ].map((g) => alignFeet(g));

  // 1 待機:腕を組んで、ゆっくり揺れる
  const idleAct = act({ aF: [-16, 99, 'fist', 1.8], aB: [16, -92, 'fist', 1.3] });
  const idle = [
    alignFeet(drawBoss(idleAct, 'smirk', { cross: true, cape: [6, 0, 0] })),
    alignFeet(drawBoss({ ...idleAct, sq: 0.96 }, 'smirk', { cross: true, cape: [8, 1, 1] }))
  ];

  // 2 暴れる:のけぞって両手を振り上げる → 踏みこんで両手を突き出す → 目から光線 → 腕を振り回して足を踏み鳴らす
  const rampage = [
    drawBoss(act({ hip: [48, 53], lean: -12, sq: 1.04, tilt: -1, aF: [-122, -172, 'open'], aB: [112, 166, 'open'], lF: [37, 86], lB: [59, 86] }), 'shout', { cape: [8, 0, 10] }),
    drawBoss(act({ hip: [42, 59], lean: 22, aF: [70, 88, 'open', 1.3], aB: [70, 84, 'open'], lF: [22, 86, 16], lB: [60, 86] }), 'shout', { cape: [2, 12, 12] }),
    drawBoss(act({ hip: [44, 57], lean: 12, sq: 0.96, aF: [-50, -20], aB: [50, 14], lF: [30, 86], lB: [60, 86] }), 'grin', { beam: 26, cape: [6, 6, 4] }),
    drawBoss(act({ hip: [47, 54], lean: -8, aF: [-74, -140, 'open'], aB: [78, 140, 'open'], lF: [40, 86], lB: [64, 73, 10] }), 'shout', { cape: [10, 4, 8] })
  ].map((g) => alignFeet(g));

  // 3 ラッシュを受ける:のけぞる ⇔ 体を折る
  const hit = [
    drawBoss(act({ hip: [47, 55], lean: -16, tilt: -4, aF: [-50, -20, 'open'], aB: [50, 96, 'open'], lF: [40, 86], lB: [62, 85, -14] }), 'hurt', { cape: [4, -4, 4] }),
    drawBoss(act({ hip: [44, 57], lean: 12, sq: 0.95, tilt: -2, aF: [-26, 20, 'open'], aB: [54, 70, 'open'], lF: [36, 86], lB: [59, 86] }), 'hurt', { cape: [4, 4, 4] })
  ].map((g) => alignFeet(g));

  // 4 やられる:よろける → ひざをつく → 後ろへ倒れる → あおむけでのびる
  const defeat = [
    alignFeet(drawBoss(act({ hip: [53, 55], lean: -22, tilt: -4, aF: [-76, -106, 'open'], aB: [58, 104, 'open'], lF: [45, 86], lB: [71, 80, -24] }), 'hurt', { cape: [6, -6, 8] })),
    alignFeet(drawBoss(act({ hip: [44, 70], lean: 20, sq: 0.94, head: [1, 1], aF: [8, 24, 'open'], aB: [34, 6, 'open'], lF: [57, 86], lB: [28, 87, 60] }), 'hurt', { cape: [4, 4, 0] })),
    drawBoss(act({ hip: [56, 60], lean: -62, up: true, aF: [-30, -80, 'open'], aB: [128, 150, 'open'], lF: [82, 76, -30], lB: [83, 56, -50] }), 'ko'),
    alignFeet(drawBoss(act({ hip: [54, 66], lean: -90, up: true, head: [0, 6], aF: [62, 88, 'open'], aB: [100, 84, 'open'], lF: [80, 82, -50], lB: [78, 66, -40] }), 'ko'))
  ];

  // 5 母艦に乗りこむ:天をさして呼ぶ → しゃがむ → 両手を上げて浮き上がる → ひざをかかえて吸いこまれる
  const board = [
    alignFeet(drawBoss(act({ aF: [-34, 52], aB: [140, 172, 'point'], sq: 1.02 }), 'grin', { cape: [6, 0, 2] })),
    alignFeet(drawBoss(act({ hip: [45, 69], lean: 22, sq: 0.9, aF: [-40, -60, 'open'], aB: [30, 60, 'open'], lF: [35, 86], lB: [58, 86] }), 'smirk', { cape: [5, 6, 2] })),
    alignCenter(drawBoss(act({ hip: [48, 56], lean: -4, sq: 1.05, aF: [-116, -164, 'open'], aB: [116, 160, 'open'], lF: [42, 86, 50], lB: [56, 82, 50] }), 'grin', { cape: [-2, 2, 2] })),
    alignCenter(drawBoss(act({ hip: [47, 56], lean: 10, sq: 0.94, aF: [20, 96, 'fist', 1.2], aB: [50, -40], lF: [44, 78, 40], lB: [56, 74, 40] }), 'smirk', { cape: [0, 8, 6] }))
  ];
  return [reveal, idle, rampage, hit, defeat, board];
}
