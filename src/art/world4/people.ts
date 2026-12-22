// ステージ4の人8種類(花屋の店員、配達員、新人の会社員、清掃員、シェフ、ウェイター、ドレスの女性、手品師)と、
// 親玉の化けた姿3つ。見本(mocks/stage4_src/people.ts。消したが git の 5180bdd にある)をもとにした。
// 市民とヴィランは同じシート。もれ(紫の照明、浮いた小物)は人の周りにコードで重ねるので、人の絵には紫を使わない。
// 行0〜5は市民の形(行2は見た目のくせ)、行6は「念力で物を持ち上げる」(片手を前に出して指を広げる)。
import { md, PixelGrid } from '../lib';
import {
  type Build, HAIR_BUN, HAIR_CROP, HAIR_SHORT, type HairStyle, HAIR_SLICK, type Look, type Pose, clonePose, drawPerson, moveUpper, onTorso
} from '../world/figure';
import { GOLD, HAIR, OUTLINE, SKIN, WHITE } from '../world/palette';
import { type Mask, type Painter, type Pt, type Ramp, sprite } from '../world/pix';
import { STAND, civRows, idleFrames, walkFrames, withFace } from '../world/poses';
import { disguiseRows } from '../world/bossKit';

const R = (p: Pt): Pt => [Math.round(p[0]), Math.round(p[1])];

/** ポーズに持たせる印(見た目のくせと念力の行で使う) */
interface P4 extends Pose {
  /** 念力の行(手に持った物を描かない) */
  psy?: boolean;
  /** 花びら(花屋)の場所 */
  petal?: Pt;
  /** 書類がずれ落ちかけている(新人)。1:少し、2:大きく */
  slip?: 1 | 2;
  /** モップの先の横のずれ(清掃員) */
  mop?: number;
  /** 湯気(シェフ)。1:出はじめ、2:上へのびる */
  steam?: 1 | 2;
  /** グラスの傾き(ウェイター)。-1:左へ、1:右へ */
  tip?: -1 | 1;
  /** 羽が手でさわられて曲がる(ドレスの女性) */
  bend?: boolean;
  /** つえの向き(手品師。ラジアン、0で右上) */
  cane?: number;
}
const P = (p: Pose): P4 => p as P4;
const tag = (p: Pose, extra: Partial<P4>): P4 => Object.assign(clonePose(p), extra) as P4;

/** 手に持った物を描かないコマ(驚く、吹っ飛ぶ、のびている、念力) */
const handsFree = (pose: Pose): boolean =>
  pose.face === 'surprised' || pose.face === 'hurt' || pose.face === 'ko' || !!P(pose).psy;

/** 胴の上だけに点を打つ(首のつけ根からの場所) */
const dotOn = (Pn: Painter, pose: Pose, top: Mask) => (dx: number, dy: number, c: string): void => {
  const [x, y] = onTorso(pose)(dx, dy);
  if (top.has(x, y)) Pn.px(x, y, c);
};

const SLIM: Build = { sh: 6.4, ch: 6.1, wa: 5.2, hp: 5.6, arm: 2.4, thigh: 2.7, shin: 2.2, cuffR: 2.4, hem: 3, flare: 0.6, bust: 0.8 };
const WIDE: Build = { sh: 7, ch: 7, wa: 6.4, hp: 6.4, arm: 2.7, thigh: 3, shin: 2.6, cuffR: 2.8, hem: 1, flare: 0, bust: 1 };
const LADY: Build = { sh: 5.4, ch: 5.2, wa: 4.3, hp: 5.6, arm: 2, thigh: 2.6, shin: 2.1, hem: 1, flare: 0.2, bust: 1.6 };

/** 黒い服(ウェイターと手品師)。つぶれて1枚の板に見えないように、ふちより明るい3段にする */
const BLACK: Ramp = [md(3, 3, 5), md(2, 2, 3), md(1, 1, 2)];
const SHOE: Ramp = [SKIN[2], HAIR[1], OUTLINE];
const SHIRT: Ramp = [WHITE[0], WHITE[0], WHITE[2]];

/** 念力の行(行6):前を見る → 手を上げる → 指を広げる(当たり) → 手を突き出したまま */
function psychicRow(base: Pose): P4[] {
  const n = base.neck;
  const f0 = tag(withFace(base, 'normal'), { psy: true });
  f0.aF = { e: [n[0] - 4, n[1] + 13], h: [n[0] + 5, n[1] + 9] };
  const f1 = tag(withFace(base, 'sly'), { psy: true });
  f1.aF = { e: [n[0], n[1] + 11], h: [n[0] + 10, n[1] + 6] };
  const b2 = moveUpper(base, 1, 0);
  const f2 = tag(withFace(b2, 'grin'), { psy: true });
  f2.aF = { e: [n[0] + 4, n[1] + 9], h: [n[0] + 14, n[1] + 4], hand: 'open' };
  f2.lB = { k: [base.hip[0] + 7, 46], a: [base.hip[0] + 8, 56] };
  const f3 = tag(withFace(b2, 'sly'), { psy: true });
  f3.aF = { e: [n[0] + 4, n[1] + 9], h: [n[0] + 14, n[1] + 2], hand: 'open' };
  f3.lB = f2.lB;
  return [f0, f1, f2, f3];
}

/** 1人分の見た目と動き */
interface Person {
  look: Look;
  base: Pose;
  sort: Pose[];
  /** 歩くときの腕の振り(手に物を持つ人は小さくする。省くと0.2) */
  armSwing?: number;
}

const towerWalk = (p: Person): Pose[] => walkFrames(p.base, { armSwing: p.armSwing ?? 0.2 });

/** 7行(市民の6行と念力の行) */
function towerRows(person: Person): PixelGrid[][] {
  const { look, base, sort } = person;
  return [...civRows(look, base, sort, { walk: towerWalk(person) }), psychicRow(base).map((p) => drawPerson(look, p))];
}

// =====================================================================
// 1階:花屋の店員(クリーム色のシャツ、緑のエプロン、花束)
// 見た目のくせ:花束を持ち直す。花びらが1枚舞う
// =====================================================================
const APRON_G: Ramp = [md(3, 5, 3), md(2, 4, 2), md(1, 2, 1)];
/** クリーム色のシャツ(影は肌の影と同じ色にして、色を節約する) */
const CREAM: Ramp = [md(7, 7, 6), md(6, 6, 5), SKIN[2]];
const FLOWER = [md(7, 3, 4), md(7, 6, 2), WHITE[0], md(5, 4, 7)];
/** 高い所で結んで、先がはねた短いポニーテール */
const HAIR_TAIL: HairStyle = {
  top: 3, ear: true,
  rows: [
    '.hhh.........',
    'hHHhk........',
    'hHhkhhhhh....',
    'hhkhHHhhhhh..',
    'hk.hHHhhhhhh.',
    '..hHHhhhhhhhk',
    '..hHhhhhhhhhk',
    '..hhhhk..khh.',
    '..hhk......k.',
    '..hh.........',
    '..hk.........'
  ]
};

function floristLook(): Look {
  return {
    skin: SKIN, hair: HAIR, hairStyle: HAIR_TAIL,
    top: CREAM, sleeve: 'rolled', bottom: [APRON_G[1], APRON_G[2], APRON_G[2]], legs: 'pants', shoes: SHOE, sole: OUTLINE, faceShape: 'soft', folds: 'none',
    build: { ...LADY, hem: 5, flare: 1.4, cuffR: 2.2, tall: 0.97 },
    torso(Pn, pose, top) {
      const n = pose.neck, on = dotOn(Pn, pose, top), T = onTorso(pose);
      // エプロン:胸あては前だけ、腰から下はすそまで巻いてある
      top.each((x, y) => {
        const dy = y - n[1], [ox] = T(0, dy);
        if (dy < 5 || (dy < 11 && (x < ox - 2 || x > ox + 5))) return;
        Pn.px(x, y, dy === 12 || x > ox + 3 ? APRON_G[2] : x < ox - 2 || (dy > 14 && (x - ox) % 4 === 0) ? APRON_G[0] : APRON_G[1]);
      });
      // 肩ひも、えり
      for (let dy = 0; dy <= 4; dy++) { on(-2, dy, APRON_G[1]); on(5, dy, APRON_G[2]); }
      on(0, 1, WHITE[0]); on(1, 2, WHITE[0]); on(4, 1, WHITE[0]); on(3, 2, WHITE[0]);
      // エプロンのポケットから出たはさみ(銀)
      on(-3, 14, WHITE[2]); on(-3, 15, WHITE[0]); on(-2, 15, WHITE[2]);
    },
    front(Pn, pose) {
      const pt = P(pose).petal;
      if (pt) Pn.px(pt[0], pt[1], FLOWER[0]).px(pt[0] + 1, pt[1], FLOWER[0]).px(pt[0], pt[1] + 1, APRON_G[2]);
      if (handsFree(pose)) return;
      // 花束(胸の前)。茎は下へ、花は上
      const [hx, hy] = R(pose.aF.h);
      // 葉と茎はエプロンの緑を使う(色を節約する)
      sprite(Pn, hx - 1, hy - 1, ['.gg.', '.gg.', 'g..g'], { g: APRON_G[1] });
      sprite(Pn, hx - 3, hy - 8, [
        '..ppy..',
        '.pwpylw',
        'yppglly',
        'lygpwpp',
        '.lwppwg',
        '..gpgg.',
        '..ggg..'
      ], { p: FLOWER[0], y: FLOWER[1], w: FLOWER[2], l: FLOWER[3], g: APRON_G[0] });
      Pn.fill(Pn.mask().ellipse(hx, hy, 1.7, 1.7), SKIN, { sep: 'outline', hi: 0.4, lo: 0.8 });
    }
  };
}

function florist(): { look: Look; base: Pose; sort: Pose[] } {
  // 腰を少し横へ出し、両手で花束を胸の前に持つ
  const base = withFace(STAND, 'grin');
  base.hip = [31, 37]; base.lF = { k: [29, 47], a: [28, 56] }; base.lB = { k: [37, 46], a: [36, 56] };
  base.aF = { e: [23, 31], h: [35, 31] };
  base.aB = { e: [43, 31], h: [38, 34] };
  const f0 = tag(base, {});
  // 花束を下げて持ち直す。花びらが1枚、頭の横から舞い落ちる
  const f1 = tag(withFace(base, 'normal', { down: true }), { petal: [42, 12] });
  f1.aF = { e: [23, 32], h: [34, 34] }; f1.aB = { e: [43, 32], h: [38, 36] };
  const f2 = tag(moveUpper(base, 0, -1), { petal: [44, 17] });
  f2.aF = { e: [23, 30], h: [35, 29] };
  const f3 = tag(base, { petal: [43, 23] });
  return { look: floristLook(), base, sort: [f0, f1, f2, f3] };
}

// =====================================================================
// 1階:配達員(帽子、青い上着とズボン、段ボール)
// 見た目のくせ:段ボールをかかえ直す。帽子をかぶり直す
// =====================================================================
const COURIER: Ramp = [md(3, 5, 6), md(2, 3, 5), md(1, 2, 3)];
const BOX: Ramp = [md(6, 5, 3), md(5, 4, 2), md(3, 2, 1)];
/** つばが前(右)にある作業帽。c:ふつう、L:光、d:影、b:つばの下の影。まゆの上まで深くかぶる */
const CAP_ROWS = [
  '...ccccccc....',
  '..cLLLcccccc..',
  '.cLLcccccccdc.',
  '.cLcccccccccLc',
  '.ddddddddcccLL',
  '.........bbbbb'
];
function capOn(g: PixelGrid, ramp: Ramp): void {
  CAP_ROWS.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) {
      const c = { c: ramp[1], L: ramp[0], d: ramp[2], b: OUTLINE }[r[x]];
      if (c) g.px(x, y, c);
    }
  });
}

function courierLook(): Look {
  return {
    skin: SKIN, hair: HAIR, hairStyle: HAIR_CROP,
    top: COURIER, sleeve: 'short', bottom: COURIER, legs: 'pants', shoe: 'boot', shoes: SHOE, sole: OUTLINE,
    build: WIDE,
    headExtra(g) { capOn(g, COURIER); },
    torso(Pn, pose, top) {
      const on = dotOn(Pn, pose, top);
      // えり、前の合わせ、胸の白い線(反射材)、ベルト
      on(0, 1, COURIER[0]); on(1, 2, COURIER[0]); on(4, 1, COURIER[0]); on(1, 1, WHITE[0]); on(2, 1, WHITE[0]); on(3, 1, WHITE[0]); on(2, 2, WHITE[0]);
      for (let dy = 3; dy <= 17; dy++) on(2, dy, COURIER[2]);
      for (let dx = -9; dx <= 9; dx++) on(dx, 6, dx > 3 ? WHITE[2] : WHITE[0]);
      top.each((x, y) => { if (y === Math.round(pose.hip[1]) - 2) Pn.px(x, y, OUTLINE); });
    },
    front(Pn, pose) {
      if (handsFree(pose)) return;
      // 両手で持った段ボール(ガムテープは白)
      const [hx, hy] = R(pose.aF.h);
      sprite(Pn, hx - 3, hy - 9, [
        'LLLLLLLLLLL',
        'LbbbbTbbbbd',
        'bbbbbTbbbbd',
        'bbbbbbbbbbd',
        'bbbbbbbbbbd',
        'bbbbbbbbbbd',
        'bbbbbbbbbbd',
        'dddddddddd.'
      ], { L: BOX[0], b: BOX[1], d: BOX[2], T: WHITE[2] });
      Pn.rect(hx - 2, hy - 2, 2, 2, SKIN[0]);
    }
  };
}

function courier(): { look: Look; base: Pose; sort: Pose[] } {
  // 足をふんばり、段ボールを腹の前で両手でかかえる
  const base = clonePose(STAND);
  base.head = [32, 18]; base.neck = [31, 19];
  base.lF = { k: [26, 47], a: [25, 56] }; base.lB = { k: [39, 47], a: [39, 56] };
  base.aF = { e: [21, 31], h: [32, 35] };
  base.aB = { e: [44, 30], h: [42, 34] };
  const f0 = tag(base, {});
  // 段ボールをはずませてかかえ直す
  const f1 = tag(moveUpper(base, 0, 1), {});
  f1.aF = { e: [21, 31], h: [32, 33] };
  f1.aB = { e: [44, 30], h: [42, 32] };
  // 奥の手で帽子のつばをつまんで、かぶり直す
  const f2 = tag(withFace(base, 'shut'), {});
  f2.aB = { e: [46, 22], h: [42, 14] };
  const f3 = tag(withFace(base, 'grin'), {});
  f3.aB = { e: [47, 23], h: [43, 16] };
  return { look: courierLook(), base, sort: [f0, f1, f2, f3] };
}

// =====================================================================
// 18階:新人の会社員(明るい紺のスーツ、社員証、書類の束)
// 見た目のくせ:書類の束を落としかけて、あわててかかえ直す
// =====================================================================
const NAVY: Ramp = [md(3, 4, 6), md(2, 3, 5), md(1, 2, 3)];
const LANYARD = md(6, 2, 1);
const MEMO = md(7, 6, 2);

/** 背広の前:シャツのV字、えり、前の合わせ、ポケット */
function suitFront(on: (dx: number, dy: number, c: string) => void, r: Ramp): void {
  for (let dy = 0; dy <= 8; dy++) {
    const w = Math.max(0, Math.round((9 - dy) * 0.4));
    for (let dx = 2 - w; dx <= 2 + w; dx++) on(dx, dy, dx === 2 + w && w > 1 ? WHITE[2] : WHITE[0]);
    on(1 - w, dy, r[0]); on(-w, dy, r[2]); on(3 + w, dy, r[2]);
  }
  for (let dy = 9; dy <= 21; dy++) on(3, dy, r[2]);
  for (let dx = -4; dx <= -1; dx++) on(dx, 15, r[2]);
}

function newbieLook(): Look {
  return {
    skin: SKIN, hair: HAIR, hairStyle: HAIR_SHORT,
    top: NAVY, sleeve: 'long', bottom: NAVY, legs: 'pants', shoes: SHOE, sole: OUTLINE,
    build: { ...SLIM, tall: 1.04 }, cuff: WHITE[0], faceShape: 'soft', folds: 'crisp',
    torso(Pn, pose, top) {
      const on = dotOn(Pn, pose, top);
      suitFront(on, NAVY);
      // 首から下げた社員証
      for (let dy = 1; dy <= 8; dy++) on(dy < 5 ? 0 : 1, dy, LANYARD);
      for (let dy = 9; dy <= 12; dy++) for (let dx = 0; dx <= 2; dx++) on(dx, dy, dy === 10 && dx === 1 ? NAVY[1] : WHITE[0]);
    },
    front(Pn, pose) {
      if (handsFree(pose)) return;
      // 胸にかかえた書類の束(手前の手でおさえる)。ずれると上の紙が前へすべる
      const [hx, hy] = R(pose.aF.h);
      const slip = P(pose).slip ?? 0;
      const rows = ['wwwwwww', 'wgggggw', 'wwwwwww', 'ywwwwwW', 'wwwwwwW'];
      sprite(Pn, hx - 3, hy - 5, rows, { w: WHITE[0], W: WHITE[2], g: WHITE[2], y: MEMO });
      if (slip) {
        // すべり出た紙(前へ飛び出して、下へたれる)
        const sx = hx + 3 + slip, sy = hy - 5 + slip * 2;
        sprite(Pn, sx, sy, slip === 2 ? ['wwww', 'wggw', '.www'] : ['wwww', 'wggw'], { w: WHITE[0], g: WHITE[2] });
      }
      Pn.rect(hx - 1, hy + 1, 2, 2, SKIN[0]);
    }
  };
}

function newbie(): { look: Look; base: Pose; sort: Pose[] } {
  // かちこちに固まって、足をそろえ、肩を上げて書類を両手でかかえる
  const base = withFace(STAND, 'worried');
  base.head = [33, 19];
  base.lF = { k: [30, 47], a: [29, 56] }; base.lB = { k: [35, 47], a: [36, 56] };
  base.aF = { e: [23, 31], h: [35, 32] };
  base.aB = { e: [43, 31], h: [40, 34] };
  const f0 = tag(base, {});
  // 束がずれて前へすべり出す → 大きくずれて、あわてる → 胸に押しつけて、ほっとする
  const f1 = tag(moveUpper(base, 1, 0), { slip: 1 });
  f1.aF = { e: [24, 32], h: [36, 34] };
  const f2 = tag(withFace(moveUpper(base, 1, 1), 'worried', { sweat: true }), { slip: 2 });
  f2.aF = { e: [24, 33], h: [37, 35] };
  const f3 = tag(withFace(base, 'shut'), {});
  f3.aF = { e: [22, 30], h: [34, 30] };
  return { look: newbieLook(), base, sort: [f0, f1, f2, f3] };
}

// =====================================================================
// 18階:清掃員(水色のつなぎ、帽子、モップ)
// 見た目のくせ:モップを左右にかける
// =====================================================================
const JANI: Ramp = [md(4, 6, 6), md(3, 5, 5), md(2, 3, 4)];
const MOP_HEAD: Ramp = [md(7, 7, 6), md(6, 6, 5), md(4, 4, 4)];
const STICK = md(5, 3, 1);

function janitorLook(): Look {
  return {
    skin: SKIN, hair: HAIR, hairStyle: HAIR_SHORT,
    top: JANI, sleeve: 'long', bottom: JANI, legs: 'pants', shoe: 'boot', shoes: [HAIR[0], HAIR[1], OUTLINE], sole: OUTLINE, faceShape: 'old',
    build: { ...WIDE, back: 1.2, tall: 0.97 },
    headExtra(g) { capOn(g, JANI); },
    torso(Pn, pose, top) {
      const on = dotOn(Pn, pose, top);
      // えり、前のファスナー、胸のポケット、腰の切りかえ
      on(0, 0, JANI[0]); on(1, 1, JANI[0]); on(4, 1, JANI[0]);
      for (let dy = 2; dy <= 18; dy++) on(2, dy, JANI[2]);
      for (let dx = 4; dx <= 6; dx++) on(dx, 6, OUTLINE);
      for (let dx = -4; dx <= -1; dx++) on(dx, 6, JANI[2]);
      top.each((x, y) => { if (y === Math.round(pose.hip[1]) - 5) Pn.px(x, y, JANI[2]); });
    },
    front(Pn, pose) {
      if (handsFree(pose)) return;
      // モップ(手前の手でにぎり、体の前で床に当てる)。mop で先を左右にずらす
      const [hx, hy] = R(pose.aF.h);
      const mx = hx + 7 + (P(pose).mop ?? 0);
      const foot = Math.round(Math.max(pose.lF.a[1], pose.lB.a[1]));
      // 柄の上のはしは、あごより下(顔にかからないように)
      const [bx, by] = R(pose.aB.h);
      Pn.line([bx + 1, by - 4], [bx, by], STICK).line([bx, by], [hx + 1, hy], STICK).line([hx + 1, hy], [mx, foot - 2], STICK);
      sprite(Pn, mx - 4, foot - 1, ['.mmmmmmmm.', 'mMmMmMmMmM'], { m: MOP_HEAD[0], M: MOP_HEAD[2] });
      // 柄をにぎる両手
      Pn.fill(Pn.mask().ellipse(bx, by, 1.7, 1.7), [SKIN[1], SKIN[1], SKIN[2]], { sep: 'outline', hi: 0.4, lo: 0.8 });
      Pn.fill(Pn.mask().ellipse(hx + 1, hy, 1.8, 1.8), SKIN, { sep: 'outline', hi: 0.4, lo: 0.8 });
    }
  };
}

function janitor(): { look: Look; base: Pose; sort: Pose[] } {
  // 腰をかがめ、両手でモップの柄をにぎる
  const base = withFace(STAND, 'shut');
  base.head = [35, 20]; base.neck = [33, 21]; base.hip = [30, 38];
  base.lF = { k: [27, 47], a: [25, 56] }; base.lB = { k: [36, 46], a: [36, 56] };
  base.aF = { e: [24, 33], h: [37, 35], hand: 'fist' };
  base.aB = { e: [44, 33], h: [42, 27], hand: 'fist' };
  // 手を左右に動かして、モップの先を床の上ですべらせる
  const sweep = (dx: number, mop: number, face: Pose['face']): P4 => {
    const p = tag(withFace(moveUpper(base, dx > 0 ? 1 : 0, 0), face), { mop });
    p.aF = { e: [24 + dx, 33], h: [37 + dx, 35], hand: 'fist' };
    p.aB = { e: [44 + dx, 33], h: [Math.round(42 + dx - mop * 0.3), 27], hand: 'fist' };
    return p;
  };
  return { look: janitorLook(), base, sort: [sweep(0, 0, 'shut'), sweep(2, 5, 'normal'), sweep(-1, -1, 'shut'), sweep(-2, -5, 'normal')] };
}

// =====================================================================
// 35階:シェフ(白いコック服、高いコック帽、赤いスカーフ、おたま)
// 見た目のくせ:おたまで味見をする。湯気が上がる
// =====================================================================
const CHEF: Ramp = [WHITE[0], md(6, 6, 7), md(5, 5, 6)];
const SCARF = md(6, 1, 1);
const PANTS: Ramp = [md(3, 3, 3), md(2, 2, 2), md(1, 1, 1)];
const LADLE = md(3, 3, 4);

function chefLook(): Look {
  return {
    skin: SKIN, hair: HAIR, hairStyle: HAIR_SHORT,
    top: CHEF, sleeve: 'long', bottom: PANTS, legs: 'pants', shoes: SHOE, sole: OUTLINE,
    build: { ...WIDE, hem: 3, belly: 1.6, wa: 6.8, tall: 0.98 }, cuff: CHEF[2], faceShape: 'round', folds: 'none',
    torso(Pn, pose, top) {
      const on = dotOn(Pn, pose, top);
      // 首のスカーフと、2列のボタン、前の合わせ
      for (let dx = -2; dx <= 5; dx++) { on(dx, 0, SCARF); on(dx, 1, SCARF); }
      for (const [dx, dy] of [[2, 2], [3, 2], [1, 3], [4, 3], [4, 4]] as const) on(dx, dy, SCARF);
      for (let dy = 4; dy <= 20; dy++) on(6, dy, CHEF[2]);
      for (const dy of [6, 10, 14]) { on(0, dy, PANTS[0]); on(4, dy, PANTS[0]); }
      for (let dx = -5; dx <= 0; dx++) on(dx, 17, CHEF[2]);
    },
    front(Pn, pose) {
      // コック帽(頭の上)。頭が下を向いても、かぶったまま
      const [hx, hy] = R(pose.head);
      sprite(Pn, hx - 4, hy - 16 + (pose.down ? 1 : 0), [
        '.wwwWWw..',
        'wwwwwwwW.',
        'wwwwwwwWw',
        'wwwwwwwWW',
        '.wwwwwwW.',
        '.wwwwwwW.',
        '.ssssssS.',
        '.ssssssS.'
      ], { w: CHEF[0], W: CHEF[2], s: CHEF[1], S: CHEF[2] });
      if (handsFree(pose)) return;
      // おたま(手前の手)。柄は手から右上へ、お皿は柄の先。白い服にとけないように暗い銀にする
      const [ax, ay] = R(pose.aF.h);
      Pn.line([ax, ay - 1], [ax + 1, ay - 6], LADLE);
      sprite(Pn, ax - 1, ay - 9, ['.sss.', 'sWWWs', '.sss.'], { s: LADLE, W: WHITE[0] });
      // 湯気(白いくねった線)
      const st = P(pose).steam;
      if (st) {
        const sx = ax + 1, sy = ay - 11;
        const pts: Pt[] = st === 1 ? [[0, 0], [1, -1], [0, -2]] : [[1, -1], [0, -2], [1, -3], [2, -4], [1, -5]];
        for (const [dx, dy] of pts) Pn.px(sx + dx, sy + dy, WHITE[0]);
      }
    }
  };
}

function chef(): { look: Look; base: Pose; sort: Pose[] } {
  // おなかを突き出して胸を張り、奥の手を腰に当てる
  const base = withFace(STAND, 'grin');
  base.head = [32, 18]; base.neck = [31, 19];
  base.lF = { k: [27, 47], a: [26, 56] }; base.lB = { k: [38, 47], a: [38, 56] };
  base.aF = { e: [22, 32], h: [35, 31], hand: 'fist' };
  base.aB = { e: [46, 30], h: [40, 35], hand: 'fist' };
  const f0 = tag(base, { steam: 1 });
  // おたまを口もとへ上げて味見 → うなずく(目を閉じる)。湯気が上へのびる
  const f1 = tag(withFace(base, 'normal'), { steam: 2 });
  f1.aF = { e: [24, 31], h: [37, 27], hand: 'fist' };
  const f2 = tag(withFace(base, 'shut'), {});
  f2.aF = { e: [24, 30], h: [36, 25], hand: 'fist' };
  const f3 = tag(withFace(base, 'grin'), { steam: 2 });
  f3.aF = { e: [23, 31], h: [37, 29], hand: 'fist' };
  return { look: chefLook(), base, sort: [f0, f1, f2, f3] };
}

// =====================================================================
// 35階:ウェイター(黒いベスト、白いシャツ、蝶ネクタイ、グラスをのせたお盆)
// 見た目のくせ:お盆のグラスのかたむきを直す
// =====================================================================
const GLASS = md(6, 7, 7);
const WINE_Y = md(7, 6, 2);
const BOWTIE_RED = md(4, 0, 1);

function waiterLook(goldTie = false): Look {
  return {
    skin: SKIN, hair: HAIR, hairStyle: HAIR_SLICK,
    top: SHIRT, sleeve: 'long', bottom: BLACK, legs: 'pants', shoes: SHOE, sole: OUTLINE,
    build: { ...SLIM, hem: -1, flare: 0, tall: 1.03 }, folds: 'none',
    torso(Pn, pose, top) {
      const on = dotOn(Pn, pose, top), n = pose.neck, T = onTorso(pose);
      // ベスト(前はV字に開き、下のはしは左右にとがる)
      top.each((x, y) => {
        const dy = y - n[1], [cx] = T(2, dy), open = 4 - dy * 0.42, d = x - cx;
        if (Math.abs(d) <= open || dy < 1) return;
        Pn.px(x, y, d < 0 && d >= -open - 1.2 && dy < 10 ? BLACK[0] : d > 3 || Math.abs(d) <= open + 1 ? BLACK[2] : d < -3 && dy < 8 ? BLACK[0] : BLACK[1]);
      });
      for (let dy = 10; dy <= 17; dy++) on(2, dy, BLACK[2]);
      for (const dy of [11, 14]) on(3, dy, WHITE[2]);
      on(-3, 12, BLACK[2]); on(-2, 12, BLACK[2]); on(-4, 12, BLACK[2]);
    },
    mid(Pn, pose) {
      // 蝶ネクタイ(親玉は金色で、ひとまわり大きい)。あごの影に隠れないように、首の付け根の下に置く
      const [bx, by] = R([pose.neck[0] + 2, pose.neck[1] + 4]);
      if (goldTie) sprite(Pn, bx - 3, by - 1, ['gg...gg', 'gGgogGg', 'GGgogGG', 'gg...gg'], { g: GOLD[1], G: GOLD[0], o: GOLD[2] });
      else sprite(Pn, bx - 2, by, ['rr.rr', 'rrdrr', 'r...r'], { r: BOWTIE_RED, d: OUTLINE });
    },
    front(Pn, pose) {
      if (pose.face === 'surprised' || pose.face === 'hurt' || pose.face === 'ko') return;
      // 上げた奥の手のお盆とグラス(顔の右上)。念力の行でも、奥の手のお盆はそのまま
      const [hx, hy] = R(pose.aB.h);
      sprite(Pn, hx - 6, hy - 2, ['ssssssssssss', '.dddddddddd.'], { s: WHITE[0], d: WHITE[2] });
      const tip = P(pose).tip ?? 0;
      [hx - 4, hx, hx + 4].forEach((gx, i) => {
        // まん中のグラスだけが傾く
        const rows = i === 1 && tip ? (tip > 0 ? ['.gg', 'yy.', '.g.', '.g.'] : ['gg.', '.yy', '.g.', '.g.']) : ['gg', 'yy', '.g', '.g'];
        sprite(Pn, gx - (i === 1 && tip ? 1 : 0), hy - 7, rows, { g: GLASS, y: WINE_Y });
      });
    }
  };
}

function waiter(): { look: Look; base: Pose; sort: Pose[] } {
  // 背筋をまっすぐのばし、かかとをそろえ、手前の腕を腰の前に折る
  const base = clonePose(STAND);
  base.head = [32, 18];
  base.lF = { k: [30, 47], a: [29, 56] }; base.lB = { k: [35, 47], a: [36, 56] };
  base.aF = { e: [21, 30], h: [30, 33], hand: 'fist' };
  base.aB = { e: [44, 28], h: [46, 19] };
  const f0 = tag(base, {});
  // まん中のグラスが傾く → 手前の手を奥の腕に添えて、お盆の傾きを直す → 手をはなして、すまし顔
  const f1 = tag(withFace(base, 'worried'), { tip: 1 });
  const f2 = tag(withFace(base, 'normal'), { tip: -1 });
  f2.aF = { e: [26, 35], h: [38, 29] };
  const f3 = tag(withFace(base, 'sly'), {});
  f3.aF = { e: [24, 34], h: [34, 33] };
  return { look: waiterLook(), base, sort: [f0, f1, f2, f3] };
}

// =====================================================================
// 最上階:ドレスの女性(ワイン色のドレス、羽の髪飾り、金のバッグ)
// 見た目のくせ:髪飾りの羽をさわる
// =====================================================================
const WINE: Ramp = [md(6, 2, 3), md(4, 1, 2), md(3, 0, 1)];

function ladyLook(goldFeather = false): Look {
  const F = goldFeather ? [GOLD[0], GOLD[1], GOLD[2]] : [WHITE[0], WHITE[2], GOLD[1]];
  return {
    skin: SKIN, hair: HAIR, hairStyle: HAIR_BUN,
    top: WINE, sleeve: 'none', bottom: WINE, legs: 'skirt', skirt: { hem: 2, flare: 4.5, pleats: 3 }, shoe: 'pump', shoes: [GOLD[1], GOLD[2], GOLD[2]], sole: GOLD[2], faceShape: 'soft', folds: 'none',
    build: { ...LADY, hem: -3, wa: 3.9, tall: 0.97 },
    headExtra(g, pose) {
      // 髪飾りの羽(頭の後ろ上に2本)。さわると先が下へ曲がる
      if (P(pose).bend) g.px(0, 2, F[0]).px(0, 3, F[0]).px(1, 2, F[1]).px(2, 1, F[1]).px(1, 3, F[1]).px(3, 2, F[2]).px(2, 3, F[2]);
      else g.px(1, 0, F[0]).px(0, 1, F[0]).px(1, 1, F[1]).px(2, 1, F[1]).px(1, 2, F[1]).px(3, 2, F[2]).px(2, 3, F[2]);
    },
    torso(Pn, pose, top) {
      const on = dotOn(Pn, pose, top);
      // 肩を出したドレスの胸もと(えりぐりは少し曲がる)
      top.each((x, y) => {
        const dy = y - pose.neck[1], [ox] = onTorso(pose)(0, dy);
        const line = 4 + Math.abs(x - ox - 2) * 0.35 - (x < ox - 3 ? 2 : 0);
        if (dy < line) Pn.px(x, y, dy < 1 || x > ox + 3 ? SKIN[1] : SKIN[0]);
        else if (dy < line + 1) Pn.px(x, y, WINE[2]);
      });
      // 首かざりと、腰の金の帯
      on(0, 1, GOLD[1]); on(1, 2, GOLD[0]); on(2, 3, GOLD[0]); on(3, 2, GOLD[0]); on(4, 1, GOLD[1]);
    },
    front(Pn, pose) {
      if (handsFree(pose)) return;
      // 小さな金のバッグ(手前の手が下にあるときだけ)
      const [hx, hy] = R(pose.aF.h);
      if (hy < 30) return;
      sprite(Pn, hx - 2, hy, ['.o.', 'ggg', 'gGg'], { o: GOLD[2], g: GOLD[1], G: GOLD[2] });
    }
  };
}

function lady(): { look: Look; base: Pose; sort: Pose[] } {
  // 腰を横へ出して片足に体重をかけ、奥の手を腰に当てる
  const base = withFace(STAND, 'sly');
  base.head = [33, 18]; base.hip = [31, 37];
  base.lF = { k: [30, 47], a: [29, 56] }; base.lB = { k: [36, 46], a: [36, 56] };
  base.aF = { e: [22, 29], h: [23, 36] };
  base.aB = { e: [45, 27], h: [38, 33] };
  const f0 = tag(base, {});
  // 手前の手を頭の後ろ(左上)へ上げて、羽の先をつまむ(奥の手だと顔にかかるので)
  const f1 = tag(withFace(base, 'normal'), {});
  f1.aF = { e: [18, 19], h: [27, 12] };
  const f2 = tag(withFace(base, 'shut'), { bend: true });
  f2.aF = { e: [18, 18], h: [27, 10] };
  const f3 = tag(withFace(base, 'grin'), {});
  f3.aF = { e: [18, 21], h: [26, 15] };
  return { look: ladyLook(), base, sort: [f0, f1, f2, f3] };
}

// =====================================================================
// 最上階:手品師(えんび服、シルクハット、つえ)
// 見た目のくせ:つえをくるりと回す。糸で吊った机の小物(最上階ではグラス)は、紛らわしい市民のときにコードで重ねる
// =====================================================================
const HAT_BAND = md(6, 1, 1);
const CANE = WHITE[2];
/** 親玉のつえの先のビルの灰色 */
const TOWER = md(3, 3, 4);
/** つえの長さ */
const CANE_LEN = 12;

/** つえの先の点(64×64のコマの中) */
function caneTip(pose: Pose): Pt {
  const [ax, ay] = R(pose.aF.h);
  const ang = P(pose).cane ?? -0.7;
  return [Math.round(ax + Math.cos(ang) * CANE_LEN), Math.round(ay + Math.sin(ang) * CANE_LEN)];
}

function magicianLook(tower = false): Look {
  return {
    skin: SKIN, hair: HAIR, hairStyle: HAIR_SLICK,
    top: BLACK, sleeve: 'long', bottom: BLACK, legs: 'pants', shoes: SHOE, sole: OUTLINE,
    build: { ...SLIM, tall: 0.95 }, cuff: WHITE[0], folds: 'crisp',
    behind(Pn, pose) {
      // えんび服のすそ(後ろにのびる)
      const p = pose.hip;
      const m = Pn.mask().poly([[p[0] - 6, p[1] - 4], [p[0] + 1, p[1] - 4], [p[0] - 2, p[1] + 12], [p[0] - 8, p[1] + 14], [p[0] - 9, p[1] + 6]]);
      Pn.fill(m, [BLACK[0], BLACK[1], BLACK[2]], { sep: 'line', hi: 0.25, lo: 0.6, clean: true });
    },
    torso(Pn, pose, top) {
      const on = dotOn(Pn, pose, top);
      suitFront(on, BLACK);
      // 蝶ネクタイ、胸の赤いハンカチ、シャツのボタン
      for (const [dx, dy] of [[0, 1], [1, 1], [3, 1], [4, 1], [0, 2], [4, 2], [2, 1]] as const) on(dx, dy, OUTLINE);
      on(6, 7, HAT_BAND); on(7, 6, HAT_BAND); on(6, 6, HAT_BAND);
      on(2, 4, WHITE[2]); on(2, 6, WHITE[2]);
    },
    front(Pn, pose) {
      // シルクハット(頭が下を向いても、かぶったまま)
      const [hx, hy] = R(pose.head);
      sprite(Pn, hx - 5, hy - 16 + (pose.down ? 1 : 0), [
        '..hhhhhhh...',
        '..hHhhhhh...',
        '..hHhhhhh...',
        '..rrrrrrr...',
        'bbbbbbbbbbbb'
      ], { h: BLACK[1], H: BLACK[0], r: HAT_BAND, b: OUTLINE });
      if (handsFree(pose)) return;
      // つえ(黒い棒、白い先)。親玉は先がビルの形
      const [ax, ay] = R(pose.aF.h);
      const ang = P(pose).cane ?? -0.7;
      const tip = caneTip(pose);
      const butt: Pt = [Math.round(ax - Math.cos(ang) * 3), Math.round(ay - Math.sin(ang) * 3)];
      // 黒い服にとけないように、棒は銀、両はしは白
      Pn.line(butt, tip, CANE);
      if (tower) {
        // ビルの形(灰色の細長い四角、とがった屋根、黄色い窓)。先の点の上に立てる
        sprite(Pn, tip[0] - 1, tip[1] - 6, ['.t.', 'www', 'wyw', 'www', 'wyw', 'www'], { t: TOWER, w: TOWER, y: GOLD[0] });
      } else {
        Pn.px(tip[0], tip[1], WHITE[0]).px(butt[0], butt[1], WHITE[0]);
      }
      // にぎった手を、つえの上に
      Pn.rect(ax - 1, ay - 1, 2, 2, SKIN[0]);
    }
  };
}

function magician(): { look: Look; base: Pose; sort: Pose[] } {
  // 胸を張って片足を前へ出し、奥の手のひらを広げて見せる
  const base = withFace(STAND, 'sly');
  base.head = [32, 18]; base.neck = [31, 19];
  base.lF = { k: [28, 47], a: [27, 56] }; base.lB = { k: [40, 46], a: [40, 56], toe: 0 };
  base.aF = { e: [21, 31], h: [32, 32], hand: 'fist' };
  base.aB = { e: [44, 29], h: [50, 25], hand: 'open' };
  // つえをくるりと回す(右上 → 右下 → 左下 → 左。角度は右回りに増える。顔にはかからない)
  const spin = (cane: number, face: Pose['face']): P4 => tag(withFace(base, face), { cane });
  return { look: magicianLook(), base, sort: [spin(-0.7, 'sly'), spin(0.6, 'grin'), spin(1.9, 'grin'), spin(3.3, 'sly')] };
}

/**
 * tw_magician の待機(行0)と仕分けの動き(行2)の、つえの先の点(右向きのコマの中のドット)。
 * 紛らわしい市民の「手品の糸」を、コードでここから引くときに使う
 */
export function magicianCaneTips(): { idle: Pt[]; sortIdle: Pt[] } {
  const { base, sort } = magician();
  return { idle: idleFrames(base).map(caneTip), sortIdle: sort.map(caneTip) };
}

// =====================================================================
// 親玉の化けた姿:市民の絵を少し大きくして、1か所だけおかしくする(もれは出さない)
// =====================================================================

export function buildPeople4(skip: Set<string>): Record<string, PixelGrid[][]> {
  const out: Record<string, PixelGrid[][]> = {};
  const makers: [string, () => Person][] = [
    ['tw_florist', florist], ['tw_courier', courier], ['tw_newbie', newbie], ['tw_janitor', janitor],
    ['tw_chef', chef], ['tw_waiter', waiter], ['tw_lady', lady], ['tw_magician', magician]
  ];
  for (const [key, make] of makers) {
    if (skip.has(key)) continue;
    out[key] = towerRows(make());
  }
  const dis = (key: string, make: () => Person, look: Look) => {
    if (skip.has(key)) return;
    const s = make();
    out[key] = disguiseRows(look, s.base, s.sort, { sx: 1.05, sy: 1.05, walk: towerWalk(s) });
  };
  dis('tw_boss_lady', lady, ladyLook(true));
  dis('tw_boss_magician', magician, magicianLook(true));
  dis('tw_boss_waiter', waiter, waiterLook(true));
  return out;
}
