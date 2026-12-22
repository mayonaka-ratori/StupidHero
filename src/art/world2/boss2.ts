// ギャングの女ボス(正体)。96×96、足の裏は y=91、体の真ん中は x=48。
// えりと袖口とすそにふさふさの毛がついた白い毛皮のコート、体にそった紫のドレス、サングラス、赤い大きな髪、赤いハイヒール、金の首飾り。
// 体は bossKit の道具で組み立てる(人の仕組み figure.ts は使わない)。
import { OUTLINE, PixelGrid, md } from '../lib';
import { Mask, Painter, type Pt } from '../world/pix';
import {
  type Act, type BArm, type BLeg, type Bones, type HeadArt, type Ramp4, Solid,
  alignCenter, alignFeet, alongLine, drawHand, drawNeckAndHead, drawScraps, dropShadow, farRamp, headLight, makePose, paint, stroke, turnHead
} from '../world/bossKit';

// ---------- 色(15色) ----------
const SKIN: Ramp4 = [md(7, 6, 5), md(7, 5, 4), md(5, 3, 3)];
/** 赤い髪。口紅とハイヒールもこの色 */
const HAIR: Ramp4 = [md(7, 3, 2), md(6, 1, 1), md(3, 0, 1), OUTLINE];
/** 紫のドレス */
const DRESS: Ramp4 = [md(5, 2, 6), md(4, 1, 5), md(2, 0, 3), OUTLINE];
/** 白い毛皮(ふつうは青みの灰色、影は暗い紫。駐車場の白い線にまぎれないように濃いめ) */
const FUR: Ramp4 = [md(7, 7, 7), md(5, 5, 6), md(3, 2, 4), DRESS[2]];
const GOLD = [md(7, 7, 3), md(7, 5, 1)] as const;
/** 化けていた服の切れはし。表の色と影の色を交互に */
const SCRAP = [FUR[1], FUR[2], DRESS[0], DRESS[2], FUR[0], FUR[1]];

type Face = 'smirk' | 'grin' | 'shout' | 'hurt' | 'ko';

// ---------- 頭 ----------

/** 頭の格子の大きさ、首がつながる点、顔の表を置く場所 */
const HW = 36, HH = 33, NX = 20, NY = 21, FX = 15, FY = 7;

/** s 肌(玉の光で塗る)、c 影、a 明るい、o ふち色、w g 照り返し(白と灰)、r d 赤と暗い赤 */
const FACE_ROWS = [
  '..ssssssss..',
  '.ssssssssss.',
  '.ssssssssss.',
  'ooooooooooo.',
  '.ooowwooooo.',
  '.oowwoosooo.',
  '.coooccooocs',
  '.csssssscsas',
  '.ccsssssscc.',
  '..csssssss..',
  '..ccsrrrrr..',
  '...csdrrds..',
  '...ccsssss..',
  '....cccss...'
];
const FACES: Record<Face, readonly (readonly [number, string])[]> = {
  smirk: [[9, '..cssssssr..'], [10, '..ccsrrrrs..'], [11, '...cssdds...']],
  grin: [[9, '..csrssssr..'], [10, '..ccrwwwwr..'], [11, '...csrrrrs..']],
  shout: [[9, '..csrrrrrr..'], [10, '..ccrwwwwr..'], [11, '...crddddr..'], [12, '...ccrrrrs..']],
  // サングラスがずれて、ぎゅっとつぶった目がのぞく
  hurt: [
    [2, '.ssssssssss.'], [3, '.oosssssoos.'], [4, '.ssoossoosss'], [5, 'ooooooooooo.'], [6, '.oowoosoooo.'], [7, '.ooooccooos.'],
    [9, '..csrrrrrr..'], [10, '..ccrwwwwr..'], [11, '...csrrrrs..']
  ],
  // サングラスが飛んで、目を回している
  ko: [[2, '.ssssssssss.'], [3, '.sosossosos.'], [4, '.ssosssssoss'], [5, '.sosossosos.'], [6, '.csssssssscs'], [10, '..ccsrrrss..'], [11, '...csrdrs...']]
};

function bossHead(face: Face, up: boolean): HeadArt {
  const P = new Painter(HW, HH), light = headLight(up);
  // 後ろの大きな髪:頭の丸みから、ふくらんだ束が肩へ落ちて、先が外へはねる
  const back = new Solid(P, light).ball([16, 10], 11.4, 9.4)
    .tube([[7, 10, 5], [4.6, 15, 4.4], [5.4, 19, 3.6], [3.6, 24, 3.6], [1.4, 28, 1]], 0)
    .tube([[11, 8, 5], [9, 14, 4.6], [10, 19, 3.6], [8, 25, 4], [10.4, 29, 2.4], [13.6, 29, 0.8]], 3)
    .tube([[25, 7, 4.6], [29.4, 12, 4], [28.6, 16, 3], [30, 20, 2.8], [33.4, 23, 0.8]], -1);
  paint(P, back, HAIR, { sep: 'none', cut: [0.8, 0.26, -0.3] });
  // 髪の流れ:明るい筋と、束の分かれ目
  stroke(P, [[9, 4], [4, 10], [2.4, 15]], HAIR[0], back.m);
  stroke(P, [[8, 9], [6.6, 14], [8, 19], [5.6, 24]], HAIR[2], back.m);
  stroke(P, [[11.6, 12], [12, 18], [10, 23], [11, 27]], HAIR[2], back.m);
  stroke(P, [[28, 6], [31.4, 10], [31, 14]], HAIR[1], back.m);
  stroke(P, [[27, 10], [28.6, 14], [27.6, 18]], HAIR[3]!, back.m);
  // 顔
  const map: Record<string, string> = { c: SKIN[2], a: SKIN[0], o: OUTLINE, w: FUR[0], g: FUR[1], r: HAIR[1], d: HAIR[2] };
  const rows = FACE_ROWS.slice();
  for (const [i, row] of FACES[face]) rows[i] = row;
  const m = P.mask(), sk = P.mask();
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') { m.set(FX + x, FY + y); if (c === 's') sk.set(FX + x, FY + y); } }));
  P.fill(m, SKIN[1], { flat: true, sep: 'outline' });
  paint(P, new Solid(P, light).ball([FX + 5, FY + 6], 9, 11).clip(sk), SKIN, { sep: 'none', cut: [0.66, 0.1, -9] });
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (map[c]) P.px(FX + x, FY + y, map[c]); }));
  // 前髪:左の分け目から、3つの束がひたいへ流れる。先はとがって、前の束は上へはねる
  const bang = new Solid(P, light)
    .tube([[13.4, 6, 3], [12.2, 12, 2.6], [12.8, 17, 1.7], [15.2, 20.4, 0.7]], 1)
    .tube([[14, 3.4, 3.2], [22, 2.6, 2.8], [27.6, 4.8, 2.5], [29.6, 9, 1.6], [32.4, 9, 0.6]], 1)
    .tube([[14, 3.8, 2.8], [21, 3.8, 2.2], [25, 5.4, 1.3], [26.4, 6.8, 0.6]], 3)
    .tube([[13.4, 4.4, 2.6], [16.6, 4.6, 2], [18, 6.2, 1.1], [18.6, 7.2, 0.5]], 5);
  paint(P, bang, HAIR, { sep: 'outline', cut: [0.72, 0.2, -0.4] });
  stroke(P, [[15, 3.6], [21, 5], [24, 8]], HAIR[2], bang.m);
  stroke(P, [[16, 1.6], [23, 3], [28, 7]], HAIR[2], bang.m);
  stroke(P, [[12, 7], [10.4, 12], [11.4, 17]], HAIR[0], bang.m);
  // 金の輪の耳飾り
  for (const [x, y] of [[14, 20], [13, 21], [13, 22], [14, 23], [15, 22], [15, 21]] as const) P.px(x, y, y < 22 ? GOLD[0] : GOLD[1]);
  return turnHead({ g: P.g, nx: NX, ny: NY }, up);
}

// ---------- 毛皮 ----------

/** 毛皮のふちを毛先でぎざぎざにする。len は毛先の長さ、drop は毛先が下へたれる割合 */
function shaggy(m: Mask, len: number, drop = 0.4): Mask {
  const o = m.clone();
  m.each((x, y) => {
    let nx = 0, ny = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (!m.has(x + i, y + j)) { nx += i; ny += j; }
    const edge = !m.has(x - 1, y) || !m.has(x + 1, y) || !m.has(x, y + 1) || !m.has(x, y - 1);
    if (!edge || (x + y * 2) % 5 !== 0) return;
    const L = Math.hypot(nx, ny) || 1;
    o.capsule([x, y], [x + (nx / L) * len, y + (ny / L) * len + len * drop], 1.3, 0.6);
  });
  return o;
}

/** 毛皮の面:毛の流れにそって、段の境目がぎざぎざになる。deg は毛の向き(0で下へ) */
function furPanel(P: Painter, m: Mask, ramp: Ramp4, o: { len?: number; deg?: number; bevel?: number; cut?: readonly [number, number, number] } = {}): void {
  paint(P, new Solid(P).slab(shaggy(m, o.len ?? 2), o.bevel ?? 7), ramp, { sep: 'outline', cut: o.cut ?? [0.66, 0.24, -0.3], fur: [5, 0.62, o.deg ?? 0] });
}

/** ふさふさの毛のふち飾り(えり、袖口、すそ):玉をならべた、もこもこした帯 */
function furTrim(P: Painter, pts: readonly (readonly [number, number, number])[], ramp: Ramp4): void {
  const base = new Solid(P);
  for (const [x, y, r] of pts) base.ball([x, y], r, r);
  const m = shaggy(base.m, 0.8, 0), S = new Solid(P).slab(m, 2.5, -8);
  pts.forEach(([x, y, r], i) => { S.ball([x, y], r, r, i % 2); });
  paint(P, S, ramp, { sep: 'outline', cut: [0.5, 0.02, -0.6], fur: [3, 0.4, 0] });
}

// ---------- 体 ----------

const BONES: Bones = { spine: 24, up: 13.5, fore: 13, thigh: 17.3, shin: 17.1, shF: [-10, 5], shB: [9, 4], hipW: 3.6, neck: 1 };

/** 毛皮の太いそで、ふさふさの袖口、金の腕輪、手。tucked は手の先を反対のそでの下に入れる(そでだけ描く) */
function drawArm(P: Painter, arm: BArm, far: boolean, tucked = false): void {
  const fr = far ? farRamp(FUR) : FUR;
  const { s, e, h } = arm, up = alongLine(s, e), fo = alongLine(e, h);
  // 下に入れるそでは、肩を身ごろとえりにかくして、胸元へはみ出さないようにする
  const m = tucked ? new Solid(P).rod(up(0.45, -1.5), e, 4.4, 5.2).rod(e, fo(0.5), 5.2, 4.4).m
    : new Solid(P).ball(up(0.05), 6.4, 6).rod(s, e, 6, 5.2).rod(e, fo(0.6), 5.2, 5).m;
  furPanel(P, m, fr, { len: 1.6, bevel: 5, deg: (Math.atan2(e[0] - s[0], e[1] - s[1]) * 180) / Math.PI });
  if (tucked) return;
  drawHand(P, arm, 3, far ? farRamp(SKIN) : SKIN, [0.6, 0, -9]);
  stroke(P, [fo(0.82, 2.2), fo(0.82, -2.2)], GOLD[1]);
  if (!far) { const q = fo(0.82, 0); P.px(q[0], q[1], GOLD[0]); }
  furTrim(P, [[...fo(0.58, 3), 2.8], [...fo(0.58, -3), 2.8], [...fo(0.6), 3.2]], fr);
}

/** 長い脚と、つま先立ちの赤いハイヒール(細いヒールが地面まで) */
function drawLeg(P: Painter, { j, k, a, toe }: BLeg, far: boolean): void {
  const sk = far ? farRamp(SKIN) : SKIN, hr = far ? farRamp(HAIR) : HAIR;
  const sh = alongLine(k, a), co = Math.cos(toe), si = Math.sin(toe);
  const at = (x: number, y: number): Pt => [a[0] + x * co - y * si, a[1] + x * si + y * co];
  // すねから、足の甲まで
  const S = new Solid(P).rod(j, k, 5.4, 4).tube([[...k, 4], [...sh(0.3, -0.8), 4.3], [...sh(0.7), 2.9], [...a, 2.1], [...at(4, 4), 1.9]]);
  paint(P, S, sk, { cut: [0.74, 0.2, -9] });
  // ひざの影
  stroke(P, [sh(0.05, -2.6), sh(0.08, 0.6)], sk[2], S.m);
  P.mask().poly([at(-3.6, 1.4), at(-0.8, 3), at(-1.8, 7.8), at(-3.2, 7.8)]).each((x, y) => { P.px(x, y, hr[2]); });
  const shoe = new Solid(P).rod(at(-1.8, 1.8), at(-0.6, 3.6), 1.9, 1.7).rod(at(-0.6, 4), at(4, 6.4), 1.2, 1.3).tube([[...at(4.4, 5.6), 2.3], [...at(7, 6.6), 1.7], [...at(8.8, 7), 0.8]], 1);
  paint(P, shoe, hr, { cut: [0.7, 0.1, -0.5] });
}

interface BossOpts {
  /** 化けた服の切れはし(大きいほど遠くへ) */
  scraps?: number;
  /** 奥の腕を胴の手前に描く(腕組み) */
  cross?: boolean;
  /** コートのなびき:[すそが左右に広がる量、すそが左へ流れる量、すそが持ち上がる量、奥の身ごろを右へ開く量(前に出した脚を見せる)] */
  coat?: readonly [number, number, number, number?];
}

function drawBoss(act: Act, face: Face, o: BossOpts = {}): PixelGrid {
  const P = new Painter(96, 96), pose = makePose(BONES, act), { T, hip } = pose;
  if (o.scraps) drawScraps(P, T(0, 13), o.scraps, SCRAP);
  const [open, flow, lift, part = 0] = o.coat ?? [0, 0, 0];
  const hem = Math.min(86, hip[1] + 29) - lift;
  // コートの角。L は手前(左)、R は奥(右)。倒れたら体の下に広がる
  const lay = pose.up;
  const L1: Pt = lay ? T(-15, 16) : [hip[0] - 15 - open * 0.4 - flow * 0.4, hip[1] - 8];
  const L2: Pt = lay ? T(-17, 48) : [hip[0] - 19 - open - flow, hem];
  const L3: Pt = lay ? T(-3, 48) : [hip[0] - 8 - open * 0.8 - flow * 0.8, hem + 1];
  const R1: Pt = lay ? T(13, 14) : [hip[0] + 13 + open * 0.4 - flow * 0.3 + part * 0.4, hip[1] - 8];
  const R2: Pt = lay ? T(10, 44) : [hip[0] + 17 + open - flow * 0.7 + part * 0.6, hem - 2];
  const R3: Pt = lay ? T(6, 46) : [hip[0] + 10 + open * 0.8 - flow * 0.6 + part, hem - 1];
  // コートの裏(紫)
  const lining = P.mask().poly([T(-9, 1), T(9, 1), R1, R2, L2, L1]);
  lining.each((x, y) => { P.px(x, y, DRESS[2]); });
  stroke(P, [T(4, 24), [(L3[0] + R3[0]) / 2 + 3, (L3[1] + R3[1]) / 2 - 1]], OUTLINE, lining);
  if (!o.cross) drawArm(P, pose.aB, true);
  // 腕組みの立ち姿では、奥の脚を前に出しているので、明るく塗る
  drawLeg(P, pose.lB, !o.cross);
  drawLeg(P, pose.lF, false);

  // 体にそったドレス:胸、細いウエスト、張った腰。すそは、ももの途中
  const tF = alongLine(pose.lF.j, pose.lF.k), tB = alongLine(pose.lB.j, pose.lB.k);
  // もも1本ぶんのすそ(まっすぐ切る)
  const hemCut = (at: (t: number, s?: number) => Pt, t: number): Mask => P.mask().poly([at(-0.6, 16), at(-0.6, -16), at(t, -16), at(t, 16)]);
  const below = (at: (t: number, s?: number) => Pt, t: number): Mask => P.mask().poly([at(t, 6), at(t, -6), at(t + 0.14, -6), at(t + 0.14, 6)]);
  dropShadow(P, below(tF, 0.84).union(below(tB, 0.8)), [SKIN]);
  const back = new Solid(P).rod(tB(0), tB(1), 6.4, 5).clip(hemCut(tB, 0.8));
  paint(P, back, [DRESS[1], DRESS[2], DRESS[2], OUTLINE], { cut: [0.7, 0.1, -0.5] });
  const S = new Solid(P)
    .tube([[...T(0, 3), 7], [...T(0, 9), 8], [...T(0, 16), 6.2], [...T(0, 21), 7.6], [...T(0, 25), 8.8]])
    .rod(tF(0), tF(1), 6.8, 5.2)
    .ball(T(-3.4, 8.4), 5.4, 5, 5).ball(T(5.6, 8.2), 4.4, 4.8, 5)
    .clip(hemCut(tF, 0.84).union(P.mask().poly([T(-20, -10), T(20, -10), T(20, 24), T(-20, 24)])));
  paint(P, S, DRESS, { cut: [0.74, 0.16, -0.45] });
  // ウエストから斜めに寄るしわと、もものわきの切れこみ
  stroke(P, [T(-6, 19), T(0, 20.6)], DRESS[2], S.m);
  stroke(P, [T(8, 21), T(3, 23.4)], DRESS[2], S.m);
  stroke(P, [T(-5, 13.6), T(1.4, 13), T(6, 13)], DRESS[2], S.m);
  const slit = P.mask().poly([tF(0.24, 2.4), tF(0.9, 5.6), tF(0.9, 0.6)]).intersect(S.m);
  slit.each((x, y) => { P.px(x, y, slit.has(x - 1, y) ? SKIN[1] : SKIN[2]); });
  // 胸元と、金の首飾り
  const neckline = P.mask().poly([T(-5, -2), T(6, -2), T(6, 4), T(2, 9), T(-3, 4)]).intersect(S.m);
  paint(P, new Solid(P).slab(neckline, 3), SKIN, { sep: 'none', cut: [0.5, 0, -9] });
  stroke(P, [T(1.6, 6), T(1.6, 8)], SKIN[2]);
  stroke(P, [T(-4, 0), T(-1.6, 3.4), T(1.6, 4.6), T(4.6, 3.2), T(6, 0)], GOLD[1]);
  P.px(...T(-1.6, 3.4), GOLD[0]).px(...T(4.6, 3.2), GOLD[0]);
  const pd = T(1.6, 5.6);
  P.rect(pd[0], pd[1], 2, 2, GOLD[0]);
  // 金のベルト
  stroke(P, [T(-6.4, 16), T(0, 17), T(6.6, 15.6)], GOLD[1], S.m);
  stroke(P, [T(0, 17), T(3, 16.6)], GOLD[0], S.m);

  // コートの身ごろ(奥は細く、手前は広い)と、すその毛
  const panelR = P.mask().poly([T(7, -1), T(12, 2), R1, R2, R3, T(9.4 + part * 0.3, 22), T(9.6, 10)]);
  const panelL = P.mask().poly([T(-5, -1), T(-13, 2), L1, L2, L3, T(-7.4, 22), T(-7, 9)]);
  furPanel(P, panelR, farRamp(FUR), { deg: -6 });
  furPanel(P, panelL, FUR, { deg: 8, cut: [0.8, 0.3, -0.35] });
  const bead = (a: Pt, b: Pt, r: number, n: number): [number, number, number][] =>
    Array.from({ length: n }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / (n - 1), a[1] + ((b[1] - a[1]) * i) / (n - 1), r]);
  furTrim(P, bead(R2, R3, 3.2, 3), farRamp(FUR));
  furTrim(P, bead(L2, L3, 3.8, 4), FUR);
  if (o.cross) drawArm(P, pose.aB, false, true);
  // 首から胸へ回る、大きな毛皮のえり
  furTrim(P, [[...T(12, 1), 4.4], [...T(9, -3), 4.6], [...T(10, 6), 4], [...T(8.6, 10.6), 3]], farRamp(FUR));
  furTrim(P, [[...T(-1, -4), 4.4], [...T(-12, 1), 5], [...T(-7, -3), 5.4], [...T(-9, 6), 4.8], [...T(-6.4, 11), 3.6]], FUR);
  drawNeckAndHead(P, pose, bossHead(face, pose.up), 2.6, SKIN, 0);
  drawArm(P, pose.aF, false);
  P.outline();
  return P.g;
}

/** 立ち姿:片足に体重をかけて、胸を張る */
const STAND: Act = { hip: [47, 49], lean: -3, aF: [-14, 10], aB: [16, 24], lF: [41, 83], lB: [56, 83] };
const act = (a: Partial<Act>): Act => ({ ...STAND, ...a });

export function buildBoss2(): PixelGrid[][] {
  // 0 正体を現す:しゃがんで変装をつかむ → 脱ぎすてて両腕を広げる → 髪をかき上げる → 腰に手を当てて指さす
  const reveal = [
    drawBoss(act({ hip: [45, 63], lean: 22, sq: 0.92, head: [1, 1], aF: [34, 128], aB: [10, 124], lF: [34, 83], lB: [58, 83] }), 'smirk', { scraps: 1, coat: [3, 2, 0] }),
    drawBoss(act({ hip: [47, 52], lean: -10, aF: [-72, -112, 'open'], aB: [74, 112, 'open'], lF: [35, 83], lB: [61, 83] }), 'shout', { scraps: 2, coat: [12, 0, 10] }),
    drawBoss(act({ hip: [47, 50], lean: -6, sq: 1.02, tilt: -1, aF: [-46, 62, 'fist'], aB: [118, -158, 'open'], lF: [42, 83], lB: [56, 83] }), 'grin', { scraps: 3, coat: [8, 0, 8] }),
    drawBoss(act({ aF: [-46, 62, 'fist'], aB: [80, 96, 'point'] }), 'smirk', { scraps: 4, coat: [3, 1, 2] })
  ].map((g) => alignFeet(g));

  // 1 待機:腕を組んで見下ろす
  const idleAct = act({ hip: [45, 49], lean: -5, aF: [-16, 99, 'fist', 1.6], aB: [18, -92, 'fist', 1], lF: [42, 83], lB: [59, 82] });
  const idle = [
    alignFeet(drawBoss(idleAct, 'smirk', { cross: true, coat: [4, 0, 0, 7] })),
    alignFeet(drawBoss({ ...idleAct, sq: 0.96 }, 'smirk', { cross: true, coat: [6, 0, 1, 7] }))
  ];

  // 2 暴れる:腕を大きく引く → 踏みこんで投げる → 前をさして手下をけしかける → ヒールで踏み鳴らす
  const rampage = [
    drawBoss(act({ hip: [48, 53], lean: -16, sq: 0.98, aF: [-108, -160, 'open'], aB: [54, 96, 'open'], lF: [38, 83], lB: [62, 83] }), 'shout', { coat: [6, -4, 4] }),
    drawBoss(act({ hip: [42, 55], lean: 24, aF: [72, 82, 'open', 1.2], aB: [30, -10], lF: [23, 82, 20], lB: [59, 83] }), 'shout', { coat: [4, 12, 8] }),
    drawBoss(act({ hip: [46, 50], lean: 6, aF: [-46, 62, 'fist'], aB: [90, 104, 'point'], lF: [36, 83], lB: [59, 83] }), 'shout', { coat: [4, 6, 4] }),
    drawBoss(act({ hip: [46, 50], lean: -8, aF: [-60, -20], aB: [62, 128], lF: [41, 83], lB: [61, 70, 10] }), 'grin', { coat: [8, 2, 6] })
  ].map((g) => alignFeet(g));

  // 3 ラッシュを受ける:のけぞる ⇔ 体を折る
  const hit = [
    drawBoss(act({ hip: [47, 51], lean: -16, tilt: -4, aF: [-50, -20, 'open'], aB: [50, 96, 'open'], lF: [40, 83], lB: [61, 82, -12] }), 'hurt', { coat: [4, -4, 4] }),
    drawBoss(act({ hip: [44, 53], lean: 12, sq: 0.95, tilt: -2, aF: [-26, 20, 'open'], aB: [54, 70, 'open'], lF: [36, 83], lB: [58, 83] }), 'hurt', { coat: [4, 4, 4] })
  ].map((g) => alignFeet(g));

  // 4 やられる:よろける → ひざをつく → 後ろへ倒れる → あおむけでのびる
  const defeat = [
    alignFeet(drawBoss(act({ hip: [51, 51], lean: -22, tilt: -4, aF: [-80, -110, 'open'], aB: [58, 104, 'open'], lF: [44, 83], lB: [68, 77, -24] }), 'hurt', { coat: [6, -6, 6] })),
    alignFeet(drawBoss(act({ hip: [44, 68], lean: 20, sq: 0.94, head: [1, 1], aF: [8, 24, 'open'], aB: [34, 6, 'open'], lF: [57, 83], lB: [27, 85, 60] }), 'hurt', { coat: [3, 2, 0] })),
    drawBoss(act({ hip: [55, 60], lean: -62, up: true, aF: [-30, -80, 'open'], aB: [128, 150, 'open'], lF: [82, 74, -40], lB: [83, 54, -60] }), 'ko'),
    alignFeet(drawBoss(act({ hip: [50, 66], lean: -90, up: true, head: [0, 7], aF: [60, 86, 'open'], aB: [100, 84, 'open'], lF: [78, 78, -50], lB: [76, 66, -40] }), 'ko'))
  ];

  // 5 車に飛び乗る:しゃがむ → 伸び上がって跳ぶ → 空中で脚をたたむ → 屋根に着地
  const jump = [
    alignFeet(drawBoss(act({ hip: [44, 65], lean: 24, sq: 0.9, aF: [-50, -70, 'open'], aB: [20, 50, 'open'], lF: [34, 83], lB: [57, 83] }), 'smirk', { coat: [3, 4, 0] })),
    alignCenter(drawBoss(act({ hip: [47, 54], lean: 4, aF: [-112, -160, 'open'], aB: [112, 156, 'open'], lF: [39, 84, 36], lB: [51, 82, 36] }), 'grin', { coat: [-3, 3, -2] })),
    alignCenter(drawBoss(act({ hip: [47, 54], lean: 12, sq: 0.95, aF: [-84, -126, 'open'], aB: [84, 118, 'open'], lF: [42, 74, 30], lB: [54, 71, 30] }), 'grin', { coat: [6, 6, 8] })),
    alignFeet(drawBoss(act({ hip: [46, 60], lean: 10, sq: 0.94, aF: [-46, 62, 'fist'], aB: [74, 122, 'open'], lF: [34, 83], lB: [60, 83] }), 'smirk', { coat: [10, 0, 8] }))
  ];
  return [reveal, idle, rampage, hit, defeat, jump];
}
