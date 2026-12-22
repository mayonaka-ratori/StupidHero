// 路地裏のボス(正体)。96×96、足の裏は y=91、体の真ん中は x=48。
// はげ頭にひげの大男。はだけた赤い革のベストから胸板と腹筋、金の鎖。太い腕に水色の入れ墨、黒いズボンと赤い長靴。
// 体は bossKit の道具で組み立てる(人の仕組み figure.ts は使わない)。
import { OUTLINE, PixelGrid, md } from '../lib';
import { Mask, Painter, type Pt } from './pix';
import {
  type Act, type BArm, type BLeg, type Bones, type FacePatch, type HeadMap, type Ramp4, Solid,
  alignFeet, alongLine, drawHand, drawNeckAndHead, drawScraps, dropShadow, farRamp, makePose, paint, paintHead, shoeMask, stroke
} from './bossKit';

// ---------- 色(15色) ----------
/** 肌(市民とそろえた3色に、いちばん暗い色を足す) */
const DEEP = md(3, 1, 2);
const SKIN: Ramp4 = [md(7, 6, 5), md(7, 5, 4), md(5, 3, 3), DEEP];
/** 赤い革(ベストと長靴) */
const VEST: Ramp4 = [md(6, 1, 1), md(4, 0, 1), md(2, 0, 1), OUTLINE];
const PANTS: Ramp4 = [md(3, 3, 4), md(2, 2, 3), md(1, 1, 2), OUTLINE];
const INK = [md(1, 5, 6), md(0, 3, 5)] as const;
const GOLD = [md(7, 7, 3), md(7, 5, 1)] as const;
/** 革は、明るい所をせまく、くっきり */
const LEATHER = [0.86, 0.42, -0.3] as const;
/** 化けていた服の切れはし(黒いズボン、白いシャツ、ピンクの服)。表の色と影の色を交互に */
const SCRAP = [PANTS[0], PANTS[1], SKIN[0], SKIN[1], VEST[0], VEST[1]];

// ---------- 頭 ----------

/** s 肌、b ひげ、a c k 肌の決まった色(明るい、影、いちばん暗い)、e 耳、g 金の耳飾り、o ふち色、w 白目と歯(肌の明るい色)、r 舌 */
const HEAD: HeadMap = {
  nx: 9, ny: 18,
  rows: [
    '.....sssssss.......',
    '...sssssssssss.....',
    '..sssssssssssss....',
    '.sssssssssssssss...',
    '.sssssssssssssss...',
    'ssssssssssssssss...',
    'sssssssssssccsss...',
    'ssssssssooosssso...',
    'sssssssssoooosooo..',
    'skeesssskcwocsowk..',
    'keaeksskkcccscccss.',
    'kecckssssssscssas..',
    '.keekssssscccsssas.',
    '.ssgssssbssssscccc.',
    '..kgssbbbbbbbbbbbb.',
    '..ksbbbbbooooobbb..',
    '..kbbbbbbbcccbbbb..',
    '...bbbbbbbbbbbbb...',
    '....bbbbbbbbbbbb...',
    '......bbbbbbbb.....'
  ],
  auto: {
    s: { ramp: SKIN, ball: [8, 7, 9.5, 11.5], cut: [0.76, 0.16, -0.45] },
    b: { ramp: [VEST[1], VEST[2], OUTLINE], ball: [10, 12, 9, 8], cut: [0.5, -0.1, -9] }
  },
  fixed: { a: SKIN[0], e: SKIN[1], c: SKIN[2], k: DEEP, g: GOLD[1], o: OUTLINE, w: SKIN[0], r: VEST[0] }
};
const FACES = {
  grim: [],
  grin: [[9, 14, ['o      o', 'owwwwwwo', ' owwwwo ']]],
  shout: [[9, 13, [' ssscccc', 'oooooooo', 'owwwwwwo', 'orooooro', ' orrrro ', '  oooo  ']]],
  hurt: [
    [8, 7, ['sscssssss', 'ooosssooo', 'ssoosoosk', 'ooossscoo']],
    [10, 14, ['oooooo', 'owwwwo', 'oooooo', ' owwo ']]
  ],
  ko: [
    [8, 7, ['ssssssss ', 'osossoso ', 'sosssosss', 'osossoso ']],
    [10, 15, ['ooooo', 'orro ']]
  ]
} satisfies Record<string, FacePatch[]>;
type Face = keyof typeof FACES;

// ---------- 体 ----------

const BONES: Bones = { spine: 27, up: 15, fore: 14, thigh: 17.4, shin: 17.4, shF: [-16, 6], shB: [14, 5], hipW: 5.5, neck: 0 };
const FIST = 5;

/** 腕の入れ墨(水色のやじり模様)。肌の上だけに描き、影のところは暗い水色 */
function tattoo(P: Painter, at: (t: number, s?: number) => Pt, t: number, half: number, slant: number, only: Mask): void {
  for (let s = -half; s <= half; s += 0.5) {
    for (const d of [0, 0.05]) {
      const [x, y] = at(t + d - Math.abs(s) * slant, s), px = Math.round(x), py = Math.round(y);
      const c = P.g.get(px, py);
      if (!only.has(px, py) || c === null) continue;
      P.px(px, py, c === SKIN[0] || c === SKIN[1] ? INK[0] : INK[1]);
    }
  }
}

/** 太い腕:丸い肩、力こぶ、前腕のふくらみ、大きなこぶし */
function drawArm(P: Painter, arm: BArm, far: boolean): void {
  const sk = far ? farRamp(SKIN) : SKIN;
  const { s, e, h } = arm, up = alongLine(s, e), fo = alongLine(e, h);
  // 力こぶは、ひじを曲げる側
  const bend = -(Math.sign((e[0] - s[0]) * (h[1] - e[1]) - (e[1] - s[1]) * (h[0] - e[0])) || 1);
  const ang = Math.atan2(e[1] - s[1], e[0] - s[0]);
  const S = new Solid(P)
    .ball(up(0.06), 8, 7.6, 1).rod(s, e, 6, 4.8)
    .ball(up(0.58, bend * 1.8), 6, 4.8, 1.5, ang)
    .tube([[...e, 4.8], [...fo(0.3, -bend * 0.6), 5.6], [...fo(0.82), 3.9]], 0.5);
  paint(P, S, sk);
  // 肩と力こぶの境目、ひじの内側
  stroke(P, [up(0.42, -bend * 5), up(0.36, -bend * 1.5)], sk[2], S.m);
  stroke(P, [fo(0.02, bend * 4), fo(0.06, bend * 1)], sk[3] ?? sk[2], S.m);
  tattoo(P, up, 0.46, 4, 0.05, S.m);
  tattoo(P, up, 0.72, 3.5, 0.05, S.m);
  tattoo(P, fo, 0.56, 3.5, 0.05, S.m);
  drawHand(P, arm, FIST, sk);
}

/** 黒いズボンと、ベルトのついた赤い長靴 */
function drawLeg(P: Painter, { j, k, a, toe }: BLeg, far: boolean): void {
  const pr = far ? farRamp(PANTS) : PANTS, br = far ? farRamp(VEST) : VEST;
  const th = alongLine(j, k), sh = alongLine(k, a);
  const S = new Solid(P).rod(j, k, 7.8, 6.2).ball(k, 6.4, 6.2, 0.6).rod(k, sh(0.7), 6, 5.6);
  paint(P, S, pr, { cut: [0.8, 0.3, -0.35] });
  // もものしわ、ひざのしわ
  stroke(P, [th(0.3, -7), th(0.44, -2.5)], pr[2], S.m);
  stroke(P, [th(0.84, -6), th(0.9, -1)], pr[2], S.m);
  stroke(P, [sh(0.2, -6), sh(0.16, -1.5), sh(0.2, 1.5)], pr[2], S.m);
  // 長靴:筒、つま先、底
  const shoe = shoeMask(P, a, toe, 12, 5, 5, 4);
  const B = new Solid(P).slab(shoe, 4).rod(sh(0.62), sh(0.98), 6, 5, 1).ball(alongTo(a, toe, 8, 1.6), 4.4, 3.2, 2, toe);
  paint(P, B, br, { cut: LEATHER, rim: -0.75 });
  // はき口の折り返しと、足首のベルト(金の留め具)
  const cuff = new Solid(P).rod(sh(0.6, 5), sh(0.6, -5), 1.6);
  paint(P, cuff, br, { cut: [0.5, 0, -9] });
  stroke(P, [sh(0.93, 5.5), sh(0.93, -5.5)], br[3] ?? br[2], B.m);
  if (!far) { const q = sh(0.93, 1); P.rect(q[0] - 1, q[1] - 1, 3, 3, GOLD[1]).px(q[0], q[1], OUTLINE).px(q[0] - 1, q[1] - 1, GOLD[0]); }
  shoe.each((x, y) => { if (!shoe.has(x, y + 1)) P.px(x, y, OUTLINE); });
}

/** 足首 a から、つま先の向きへ f、下へ d 進んだ点 */
const alongTo = (a: Pt, toe: number, f: number, d: number): Pt =>
  [a[0] + Math.cos(toe) * f - Math.sin(toe) * d, a[1] + Math.sin(toe) * f + Math.cos(toe) * d];

/** scraps は化けた服の切れはし(大きいほど遠くへ)。over は奥の腕を胴の手前に描く */
function drawBoss(act: Act, face: Face, scraps = 0, o: { over?: boolean } = {}): PixelGrid {
  const P = new Painter(96, 96), pose = makePose(BONES, act), { T } = pose;
  if (scraps) drawScraps(P, T(0, 12), scraps, SCRAP);
  const o0 = T(0, 0), o1 = T(1, 0), tilt = Math.atan2(o1[1] - o0[1], o1[0] - o0[0]);
  if (!o.over) drawArm(P, pose.aB, true);
  drawLeg(P, pose.lB, true);
  drawLeg(P, pose.lF, false);
  // 腰まわり
  const pel = new Solid(P).rod(T(-6, 26), T(6, 26), 6.5).rod(T(-4, 29), T(4, 29), 6.4);
  paint(P, pel, PANTS, { sep: 'none', cut: [0.8, 0.3, -0.35] });
  stroke(P, [T(1.5, 29), T(1, 35.5)], PANTS[3]!, pel.m);
  stroke(P, [T(-2, 31), T(-7, 29)], PANTS[2], pel.m);
  stroke(P, [T(4, 31), T(8, 29)], PANTS[2], pel.m);

  // はだかの胴:首から肩へ盛り上がる筋肉、胸板、6つに割れた腹
  const S = new Solid(P)
    .ball(T(-1, 11), 15.5, 13, 0, tilt).ball(T(0, 21), 11.5, 10, 0, tilt)
    .rod(T(0, -4), T(-13, 3), 5, 5, 1).rod(T(0, -4), T(11, 3), 5, 4.6, 1)
    .ball(T(-5.6, 8.6), 8.4, 6.4, 7.6, tilt).ball(T(8, 8.4), 6.6, 6.2, 7.6, tilt);
  for (const [y, r] of [[17.2, 2.6], [21.6, 2.5], [25.6, 2.3]] as const) {
    S.ball(T(-2, y), 4, r, 11.5, tilt).ball(T(5.6, y), 3.4, r, 11.5, tilt);
  }
  S.clip(P.mask().poly([T(-20, -12), T(20, -12), T(18, 14), T(12, 26), T(-12, 26), T(-18, 14)]));
  paint(P, S, SKIN, { cut: [0.8, 0.36, -0.16] });
  // 胸の下と胸の間のくぼみ
  stroke(P, [T(-12, 13), T(-8, 15), T(-2, 14.6), T(1.4, 12), T(4, 14), T(9, 14.4), T(12, 12)], DEEP, S.m);
  stroke(P, [T(1.6, 4), T(1.6, 11)], SKIN[2], S.m);
  stroke(P, [T(1.8, 15), T(1.8, 26)], SKIN[2], S.m);
  P.px(...T(-7.4, 11.6), DEEP); P.px(...T(9.6, 11.4), DEEP);

  // 革のベスト(前を大きくはだける)
  const vL = P.mask().poly([T(-5, -5), T(-9, -5), T(-15, -1), T(-18, 6), T(-15.5, 16), T(-12, 27), T(-5, 27), T(-6.4, 18), T(-8.6, 9), T(-7, 1)]);
  const vR = P.mask().poly([T(6, -5), T(10, -4), T(14, 0), T(16, 6), T(14.5, 16), T(11.5, 27), T(8, 27), T(10.4, 17), T(12.8, 8), T(10, 2)]);
  dropShadow(P, shift(P, vL, 2, 1), [SKIN]);
  paint(P, new Solid(P).slab(vL, 4), VEST, { cut: [0.8, 0.3, -0.3], sep: 'outline' });
  paint(P, new Solid(P).slab(vR, 4), farRamp(VEST), { cut: [0.8, 0.3, -0.3], sep: 'outline' });
  // ベストのふちのぬい目(金のびょう)
  for (const [x, y] of [[-9, 5], [-10.2, 10], [-9.4, 15], [-8.2, 20], [-7, 24.6]] as const) P.px(...T(x, y), GOLD[1]);
  // ベルトと金のバックル
  const belt = new Solid(P).rod(T(-11, 26.4), T(11, 26.4), 1.9);
  belt.m.each((x, y) => { P.px(x, y, OUTLINE); });
  stroke(P, [T(-10, 25.8), T(-4, 25.8)], PANTS[1]);
  const bk = P.mask().poly([T(-1, 23.6), T(6, 23.6), T(6, 29), T(-1, 29)]);
  paint(P, new Solid(P).slab(bk, 1.6), [GOLD[0], GOLD[1], GOLD[1], VEST[1]], { cut: [0.7, 0, -0.1], sep: 'outline' });
  stroke(P, [T(1.6, 26.2), T(3.6, 26.2)], OUTLINE);

  drawNeckAndHead(P, pose, paintHead(HEAD, FACES[face], pose.up), 6.4, SKIN, 0);
  // 首にかけた太い金の鎖と、四角い飾り
  for (let i = 0; i <= 12; i++) {
    const q = T(-6.5 + i * 1.3, 0.5 + Math.sin((i / 12) * Math.PI) * 7.5);
    P.px(q[0], q[1], i % 3 === 1 ? GOLD[0] : GOLD[1]).px(q[0], q[1] + 1, i % 3 === 1 ? GOLD[1] : VEST[1]);
  }
  const med = T(1.4, 10);
  const mm = P.mask().rect(Math.round(med[0]) - 2, Math.round(med[1]) - 2, 4, 5);
  paint(P, new Solid(P).slab(mm, 1.4), [GOLD[0], GOLD[1], GOLD[1], VEST[1]], { cut: [0.62, 0, -0.1], sep: 'outline' });
  // ベストの立てたえり
  const col = P.mask().poly([T(-5, 0), T(-8, -10), T(-14, -8), T(-15.5, 0), T(-10, 4), T(-6.6, 9)]);
  paint(P, new Solid(P).slab(col, 3), VEST, { cut: [0.7, 0.2, -0.3], sep: 'outline' });
  if (o.over) drawArm(P, pose.aB, true);
  drawArm(P, pose.aF, false);
  P.outline();
  return P.g;
}

/** 形をずらす */
function shift(P: Painter, m: Mask, dx: number, dy: number): Mask {
  const o = P.mask();
  m.each((x, y) => { o.set(x + dx, y + dy); });
  return o;
}

/** 立ち姿:脚を開き、両のこぶしを握って肩をいからせる */
const STAND: Act = { hip: [47, 53], lean: 5, aF: [-24, 30], aB: [30, 4], lF: [37, 86], lB: [59, 86], head: [2, 0] };
const act = (a: Partial<Act>): Act => ({ ...STAND, ...a });

export function buildBoss(): PixelGrid[][] {
  // 0 正体を現す:体を丸めて力をためる → 服を裂いて胸を張る → 両腕を上げて力こぶ → こぶしを手のひらに打ちつける
  const reveal = [
    drawBoss(act({ hip: [45, 68], lean: 26, sq: 0.88, aF: [30, 126], aB: [26, 130], lF: [28, 86], lB: [62, 86] }), 'grim', 1),
    drawBoss(act({ hip: [47, 57], lean: -8, sq: 1, tilt: -1, aF: [-74, -20], aB: [74, 24], lF: [32, 86], lB: [64, 86] }), 'shout', 2),
    drawBoss(act({ hip: [47, 52], lean: -2, sq: 1.04, aF: [-92, 172], aB: [92, -172], lF: [35, 86], lB: [61, 86] }), 'shout', 3),
    drawBoss(act({ aF: [-26, 100, 'fist', 1.35], aB: [26, -104, 'open', 1.1] }), 'grin', 4, { over: true })
  ].map((g) => alignFeet(g));

  // 1 待機:こぶしを握って、肩で息をする
  const idle = [
    alignFeet(drawBoss(STAND, 'grim')),
    alignFeet(drawBoss(act({ sq: 0.955, aF: [-30, 28], aB: [36, 4] }), 'grim'))
  ];

  // 2 暴れる:両こぶしを振り上げて伸び上がる → 体を沈めてたたきつける → なぎ払う → 足を踏み鳴らす
  const rampage = [
    drawBoss(act({ hip: [48, 53], lean: -10, sq: 1.03, tilt: -2, aF: [-122, 176], aB: [112, -178], lF: [36, 86], lB: [58, 86] }), 'shout'),
    drawBoss(act({ hip: [35, 62], lean: 36, sq: 0.94, head: [3, 1], aF: [66, 44], aB: [60, 40], lF: [20, 86], lB: [52, 86] }), 'shout'),
    drawBoss(act({ hip: [38, 57], lean: 12, aF: [-46, 10], aB: [84, 92], lF: [23, 86], lB: [55, 86] }), 'grin'),
    drawBoss(act({ hip: [49, 53], lean: -8, aF: [-78, -164], aB: [76, 154], lF: [42, 86], lB: [66, 72, 10] }), 'shout')
  ].map((g) => alignFeet(g));

  // 3 ラッシュを受ける:のけぞる ⇔ 体を折る
  const hit = [
    drawBoss(act({ hip: [47, 55], lean: -16, tilt: -4, aF: [-48, -10], aB: [56, 100], lF: [39, 86], lB: [62, 85, -12] }), 'hurt'),
    drawBoss(act({ hip: [44, 57], lean: 14, sq: 0.94, tilt: -2, aF: [-30, 30], aB: [58, 70], lF: [34, 86], lB: [59, 86] }), 'hurt')
  ].map((g) => alignFeet(g));

  // 4 やられる:よろける → ひざをつく → 後ろへ倒れる → あおむけでのびる
  const defeat = [
    alignFeet(drawBoss(act({ hip: [54, 55], lean: -22, tilt: -4, aF: [-46, -74], aB: [64, 118], lF: [46, 86], lB: [72, 80, -22] }), 'hurt')),
    alignFeet(drawBoss(act({ hip: [42, 70], lean: 24, sq: 0.92, aF: [6, 22], aB: [36, 10], lF: [57, 86], lB: [27, 87, 60] }), 'hurt')),
    drawBoss(act({ hip: [53, 56], lean: -62, up: true, head: [0, 2], aF: [-20, -56, 'open'], aB: [124, 152, 'open'], lF: [81, 72, -30], lB: [81, 52, -50] }), 'ko'),
    alignFeet(drawBoss(act({ hip: [61, 62], lean: -90, up: true, head: [0, 7], aF: [62, 88, 'open'], aB: [104, 82, 'open'], lF: [82, 78, -50], lB: [84, 62, -40] }), 'ko'))
  ];
  return [reveal, idle, rampage, hit, defeat];
}
