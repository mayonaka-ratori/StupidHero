// ステージ3の人(着ぐるみのバイト、寝不足の店員、ロボットダンスの学生、買い物客のおじさん)と、親玉の化けた姿。
// 宇宙人は同じ見た目の市民とまったく同じ絵(行0〜5)で、ぎこちない動き(sortIdle)も同じ。
// 違うのは、行6の「空へ合図を送る」と、行7の「くずれ」だけ。くずれの色は黄緑(GLITCH)。
// くずれの出方は見た目ごとに2つある(logic/tells.ts)。2つ目は `${look}_bad_${名前}` の絵で、行7だけが違う。
import { md, PixelGrid } from '../lib';
import {
  type Build, HAND_R, type HairStyle, HAIR_SHORT, type Look, type Pose,
  clonePose, drawPerson, moveUpper, onTorso, shoulders
} from '../world/figure';
import { HAIR, OUTLINE, SKIN, WHITE } from '../world/palette';
import { type Mask, Painter, type Pt, type Ramp, mix, rotateGrid, sprite } from '../world/pix';
import { civRows, walkFrames, withFace } from '../world/poses';
import { disguiseRows } from '../world/bossKit';
import { GLITCH } from './palette';

const R = (p: Pt): Pt => [Math.round(p[0]), Math.round(p[1])];

/** ポーズに持たせる印 */
interface P3 extends Pose {
  /** くずれのコマ(0〜3)。ないときはふつう */
  glitch?: number;
  /** 着ぐるみの頭の傾き(ラジアン、正で時計回り) */
  spin?: number;
  /** 合図の光(1:小さい、2:大きい) */
  flash?: 1 | 2;
  /**
   * くずれの2つ目の出方(logic/tells.ts の出し分け)のコマ(0〜3)。
   * 着ぐるみ:頭が浮いて首から黄緑の光('pop')、店員:おでこに3つ目の目('eye3')、
   * 学生:肩から3本目の腕('arm3')、おじさん:おなかがぱかっと開く('hatch')
   */
  alt?: number;
  /** 着ぐるみの頭が浮く高さ(ドット) */
  lift?: number;
}
const P = (p: Pose): P3 => p as P3;
const tag = (p: Pose, extra: Partial<P3>): P3 => Object.assign(clonePose(p), extra) as P3;
/** 胴の上だけに点を打つ(首のつけ根からの場所) */
const dotOn = (Pn: Painter, pose: Pose, top: Mask) => (dx: number, dy: number, c: string): void => {
  const [x, y] = onTorso(pose)(dx, dy);
  if (top.has(x, y)) Pn.px(x, y, c);
};

// ---------------------------------------------------------------------
// 宇宙人に共通の動き
// ---------------------------------------------------------------------

/** 合図の光(黄緑の十字)。指の先に出す */
function drawFlash(Pn: Painter, pose: P3, finger: string): void {
  if (!pose.flash) return;
  const [hx, hy] = R(pose.aF.h);
  // 立てた人差し指
  Pn.px(hx, hy - 2, finger).px(hx, hy - 3, finger);
  const cx = hx, cy = hy - 6;
  const r = pose.flash === 2 ? 3 : 2;
  for (let i = -r; i <= r; i++) { Pn.px(cx + i, cy, GLITCH[1]); Pn.px(cx, cy + i, GLITCH[1]); }
  if (pose.flash === 2) for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]] as const) Pn.px(cx + dx, cy + dy, GLITCH[2]);
  Pn.px(cx, cy, GLITCH[0]).px(cx - 1, cy, GLITCH[0]).px(cx + 1, cy, GLITCH[0]).px(cx, cy - 1, GLITCH[0]).px(cx, cy + 1, GLITCH[0]);
}

/** 行6:空へ合図を送る(見上げる → 腕を上げる → 指の先が光る(当たり) → 光が消えかける) */
export function signalRow(base: Pose): P3[] {
  const n = base.neck;
  const onHip = (p: Pose): Pose => { p.aB = { e: [p.neck[0] + 14, p.neck[1] + 10], h: [p.hip[0] + 7, p.hip[1] - 3], hand: 'fist' }; return p; };
  /** 手前の腕を、頭の後ろの上へ上げる(顔を隠さない) */
  const raise = (p: P3, up: number): P3 => { p.aF = { e: [n[0] - 13, n[1] - up * 0.4], h: [n[0] - 10, Math.max(12, n[1] + 4 - up)], hand: 'fist' }; return p; };
  const f0 = raise(P(onHip(withFace(base, 'normal'))), 5);
  f0.head = [base.head[0] - 1, base.head[1] - 1];
  const f1 = raise(P(onHip(withFace(base, 'sly'))), 14);
  const f2 = raise(tag(onHip(withFace(moveUpper(base, 0, -1), 'grin')), { flash: 2 }), 16);
  f2.lB = { k: [base.hip[0] + 7, 44], a: [base.hip[0] + 7, 53], toe: 0.4 };
  const f3 = raise(tag(onHip(withFace(base, 'sly')), { flash: 1 }), 14);
  return [f0, f1, f2, f3];
}

/** 市民の6行、宇宙人の8行。alt はくずれの2つ目の出方の宇宙人(行7だけ違う) */
interface Pair { civ: PixelGrid[][]; bad: PixelGrid[][]; alt: PixelGrid[][]; civSort: Pose[]; base: Pose }

function pairSheets(look: Look, base: Pose, civSort: Pose[], glitch: PixelGrid[], glitch2: PixelGrid[], opts: { walk?: Pose[] } = {}): Pair {
  const civ = civRows(look, base, civSort, { walk: opts.walk });
  // 宇宙人の行0〜5は市民と同じ絵
  const signal = signalRow(base).map((p) => drawPerson(look, p));
  const bad = [...civ, signal, glitch];
  return { civ, bad, alt: [...civ, signal, glitch2], civSort, base };
}

/** 黄緑の光の柱(着ぐるみの首、おじさんのおなか)。x0〜x1、y0〜y1 を塗り、まんなかの列を明るく、ふちを濃く */
function glowRect(Pn: Painter, x0: number, x1: number, y0: number, y1: number): void {
  const cx = Math.round((x0 + x1) / 2);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    Pn.px(x, y, x === cx ? GLITCH[0] : x === x0 || x === x1 ? GLITCH[2] : GLITCH[1]);
  }
}

/** 見た目の Look に、合図の光を足す */
export function withSignal(look: Look, finger: string): Look {
  const prev = look.front;
  return { ...look, front(Pn, pose) { prev?.(Pn, pose); drawFlash(Pn, P(pose), finger); } };
}

// =====================================================================
// 着ぐるみのバイト
// =====================================================================
const FUR: Ramp = [md(7, 6, 2), md(7, 5, 1), md(5, 3, 1)];
const CREAM: Ramp = [md(7, 7, 6), md(6, 6, 4), md(5, 4, 3)];
const PINK = md(7, 4, 4);
const BOW = md(6, 1, 2);
const MASCOT_BUILD: Build = { sh: 6, ch: 7.4, wa: 8.2, hp: 7.6, arm: 3.2, thigh: 3.8, shin: 3.5, cuffR: 3.5, hem: 3, flare: -1, bust: 0.8, belly: 1.2, back: 0.6 };
/** 頭の格子の中の、頭の真ん中と首の点 */
const MH_CX = 8.5, MH_CY = 10, MH_NX = 8, MH_NY = 17;

/** 着ぐるみの頭(まるい耳、大きな黒い目、クリーム色の口もと)。antenna で触角をのぞかせる(親玉) */
function mascotHead(pose: P3, antenna: boolean): { g: PixelGrid; nx: number; ny: number } {
  const Pn = new Painter(18, 18);
  // 耳は頭より先に描き、頭の上に半分より多く出す。内側の桃色は2×2
  const ears = Pn.mask().ellipse(4, 3.2, 2.6, 2.6).union(Pn.mask().ellipse(12.8, 2.8, 2.6, 2.6));
  Pn.fill(ears, FUR, { sep: 'outline', hi: 0.4, lo: 0.75 });
  Pn.rect(4, 3, 2, 2, PINK).rect(12, 2, 2, 2, PINK);
  const head = Pn.mask().ellipse(MH_CX, MH_CY, 8.2, 6.8);
  Pn.fill(head, FUR, { sep: 'outline', hi: 0.34, lo: 0.72 });
  const muzzle = Pn.mask().ellipse(13.6, 12.2, 3.6, 2.5).intersect(head);
  Pn.fill(muzzle, CREAM, { sep: 'none', hi: 0.45, lo: 0.85 });
  // 目(奥の目は細く、手前の目は大きく)と光
  Pn.rect(12, 7, 2, 3, OUTLINE).px(12, 7, CREAM[0]);
  Pn.rect(7, 7, 1, 3, OUTLINE).px(7, 7, CREAM[0]);
  // 鼻と口とほっぺ
  Pn.rect(16, 10, 1, 2, OUTLINE).px(15, 10, OUTLINE);
  Pn.px(14, 13, OUTLINE).px(15, 14, OUTLINE).px(16, 13, OUTLINE);
  Pn.px(9, 12, PINK).px(10, 12, PINK);
  if (antenna) {
    // 耳のあいだから、黄緑の玉のついた触角が2本のぞく
    Pn.line([7, 5], [7, 3], OUTLINE).line([10, 5], [10, 3], OUTLINE);
    Pn.rect(6, 1, 2, 2, GLITCH[1]).px(6, 1, GLITCH[0]).rect(10, 1, 2, 2, GLITCH[1]).px(10, 1, GLITCH[0]);
  }
  const spin = pose.spin ?? 0;
  const lift = pose.lift ?? 0;
  if (!spin) return { g: Pn.g, nx: MH_NX, ny: MH_NY + lift };
  // 首の上で頭だけ回す(頭の真ん中は動かさない)
  const S = 26, c = 13;
  const g = rotateGrid(Pn.g, spin, MH_CX, MH_CY, c, c, S, S);
  return { g, nx: Math.round(c - (MH_CX - MH_NX)), ny: Math.round(c + (MH_NY - MH_CY)) + lift };
}

function mascotLook(antenna = false): Look {
  return {
    skin: FUR, hair: HAIR, hairStyle: { rows: [], top: 0 },
    top: FUR, sleeve: 'none', bottom: FUR, legs: 'pants', shoe: 'boot', shoes: CREAM, sole: CREAM[2], folds: 'none',
    build: MASCOT_BUILD, sweat: CREAM[0],
    customHead: (pose) => mascotHead(P(pose), antenna),
    torso(Pn, pose, top) {
      const n = pose.neck, p = pose.hip;
      const lean = (p[0] - n[0]) / Math.max(1, p[1] - n[1]);
      // おなかのクリーム色
      const belly = Pn.mask().ellipse(n[0] + 2.5 + lean * 11, n[1] + 11.5, 5, 6.5).intersect(top);
      Pn.fill(belly, CREAM, { sep: 'none', hi: 0.4, lo: 0.8 });
      // 首の蝶ネクタイ
      // 首の前(右)に出す。手前の腕の肩に隠れないように、首の真ん中より右
      const bx = Math.round(n[0] + 3), by = Math.round(n[1] + 1);
      Pn.rect(bx - 2, by, 2, 3, BOW).rect(bx + 1, by, 2, 3, BOW).px(bx, by + 1, OUTLINE);
      Pn.px(bx - 2, by, PINK).px(bx + 1, by, PINK);
    },
    front(Pn, pose) {
      // くずれの2つ目:頭が浮いて、首から黄緑の光の柱
      const lift = P(pose).lift ?? 0;
      if (lift > 0) {
        const [hx, hy] = R(pose.head);
        glowRect(Pn, hx - 2, hx + 2, hy - lift - 1, hy);
        return;
      }
      // くずれ:首の継ぎ目から黄緑がもれる
      const k = P(pose).glitch;
      if (k === undefined || k > 2) return;
      const [hx, hy] = R(pose.head);
      for (let i = -3 + k; i <= 3 - k; i += 2) Pn.px(hx + i, hy, GLITCH[1]);
      Pn.px(hx, hy, GLITCH[0]);
    }
  };
}

/** 着ぐるみは首が短く、脚も短い */
const MASCOT_STAND: Pose = {
  head: [33, 21], face: 'normal',
  neck: [32, 21], hip: [32, 38],
  aB: { e: [43, 31], h: [43, 36] },
  aF: { e: [20, 31], h: [21, 37] },
  lB: { k: [36, 48], a: [37, 56] },
  lF: { k: [28, 48], a: [27, 56] }
};

function mascotSheets(): Pair {
  const look = withSignal(mascotLook(), FUR[0]);
  const base = MASCOT_STAND;
  // 市民も宇宙人も:前が見えずに、両手で手さぐりしてふらつく(頭が左右に傾く)
  const grope = (p: Pose, dx: number): Pose => {
    const q = clonePose(p);
    q.aF = { e: [q.neck[0] - 4, q.neck[1] + 14], h: [q.neck[0] + 9 + dx, q.neck[1] + 9] };
    q.aB = { e: [q.neck[0] + 10, q.neck[1] + 11], h: [q.neck[0] + 17 + dx, q.neck[1] + 5] };
    return q;
  };
  const f0 = tag(grope(moveUpper(base, -2, 0), 0), { spin: -0.2 });
  const f1 = tag(grope(moveUpper(base, 0, 1), 1), {});
  f1.lF = { k: [31, 46], a: [33, 53], toe: 0.3 };
  const f2 = tag(grope(moveUpper(base, 2, 0), 0), { spin: 0.2 });
  const f3 = tag(grope(moveUpper(base, 0, 1), -1), {});
  f3.lB = { k: [38, 46], a: [39, 53], toe: 0.3 };
  const civSort = [f0, f1, f2, f3];
  // くずれ:着ぐるみの首が一回転する(90度ずつ回り、4コマ目はほぼ戻る)
  const glitch = [Math.PI / 2, Math.PI, Math.PI * 1.5, Math.PI * 1.85].map((spin, k) =>
    drawPerson(look, tag(f1, { spin, glitch: k })));
  // くずれの2つ目:着ぐるみの頭がすぽっと浮いて、首から黄緑の光がもれる
  const glitch2 = [3, 5, 5, 3].map((lift, k) => drawPerson(look, tag(f1, { lift, alt: k, spin: k === 2 ? 0.15 : 0 })));
  return pairSheets(look, base, civSort, glitch, glitch2);
}

// =====================================================================
// 寝不足の店員
// =====================================================================
const APRON: Ramp = [md(3, 4, 6), md(2, 3, 5), md(1, 2, 3)];
const SHIRT: Ramp = [WHITE[0], WHITE[0], WHITE[2]];
const TAG_BAND = md(7, 4, 1);
const CLERK_BUILD: Build = { sh: 6, ch: 6, wa: 5.4, hp: 5.8, arm: 2.3, thigh: 2.7, shin: 2.2, cuffR: 2.4, hem: 4, flare: 0.6, bust: 0.4, back: 1, tall: 1.03 };
/** 疲れた店員:肩が落ち、首が前へ出て、腕をだらりと垂らし、ひざがゆるむ */
const CLERK_STAND: Pose = {
  head: [35, 20], face: 'normal',
  neck: [32, 21], hip: [31, 38],
  aF: { e: [25, 32], h: [27, 39] },
  aB: { e: [40, 32], h: [41, 39] },
  lF: { k: [30, 47], a: [28, 56] },
  lB: { k: [38, 46], a: [36, 56] }
};
/** 寝ぐせの立った短い髪 */
const HAIR_BED: HairStyle = {
  top: 2, ear: true,
  rows: ['.....h..h....', '...hhHh.hh...', ...HAIR_SHORT.rows.slice(1)]
};

/**
 * 店員の目。ふだんは目の下にくまがある。くずれのコマでは、まぶたが左右から閉じる
 * (人のまばたきは上下なので、横の線、縦の線で見分ける)。
 * 顔は斜め前を向いているので、手前の目は3列(6〜8列)、奥の目は2列(10〜11列)にする
 */
function clerkEyes(g: PixelGrid, pose: P3, top: number): void {
  const d = pose.down ? 1 : 0;
  const y = (r: number) => top + r + d;
  // 目の下のくま(それぞれの目の下)
  if (pose.face !== 'ko' && pose.face !== 'surprised') g.px(7, y(6), SKIN[1]).px(8, y(6), SKIN[1]).px(11, y(6), SKIN[1]);
  if (pose.alt !== undefined) { thirdEye(g, pose.alt, y); return; }
  const k = pose.glitch;
  if (k === undefined) return;
  // ふつうの目とまゆを消す(髪は残す)
  const skin = new Set<string>(SKIN);
  for (let r = 2; r <= 6; r++) for (let x = 6; x <= 11; x++) {
    const c = g.get(x, y(r));
    if (c && (skin.has(c) || c === OUTLINE || c === HAIR[2])) {
      if (r === 2 && x <= 7) continue;
      g.px(x, y(r), SKIN[0]);
    }
  }
  const W = WHITE[0], O = OUTLINE, L = SKIN[2], S1 = SKIN[1], G = GLITCH[1];
  // 手前の目(6〜8列)と奥の目(10〜11列)の、左から右への色。上から3段(3〜5行)
  const near: string[][] = [
    [W, O, W], // 0:大きく開いた目。ひとみは縦の細い線
    [L, O, L], // 1:まぶたが左右から閉じてくる
    [S1, O, S1], // 2:縦の線になって閉じる
    [L, G, L] // 3:開きかけて、ひとみが黄緑に光る
  ];
  const far: string[][] = [[W, O], [L, O], [S1, O], [L, G]];
  for (let r = 3; r <= 5; r++) {
    near[k].forEach((c, i) => g.px(6 + i, y(r), c));
    far[k].forEach((c, i) => g.px(10 + i, y(r), c));
  }
  // 目の上のふち(まぶたのきわ)。閉じたコマは縦の線だけを見せる
  if (k !== 2) for (const x of [6, 7, 8, 10, 11]) g.px(x, y(2), O);
}

/**
 * くずれの2つ目:前髪の上(おでこ)に、縦に3つ目の目が開く。k=0 細い線、1 半分、2 いちばん大きく黄緑のひとみ、3 閉じかけ
 */
function thirdEye(g: PixelGrid, k: number, y: (r: number) => number): void {
  const O = OUTLINE, W = WHITE[0], G = GLITCH[1], L = GLITCH[0], S = SKIN[1];
  const rows: (string | null)[][] = [
    [[S, O, S], [S, O, S], [S, O, S]],
    [[S, O, S], [O, G, O], [S, O, S]],
    [[O, W, O], [W, L, W], [O, G, O]],
    [[S, O, S], [O, G, O], [S, O, S]]
  ][k];
  // 前髪の上の2列ぶん、まわりを肌の色でふさいで、目だけが浮かないようにする
  for (let r = 0; r <= 2; r++) for (let x = 7; x <= 11; x++) g.px(x, y(r - 1), SKIN[0]);
  rows.forEach((row, j) => row.forEach((c, i) => { if (c) g.px(8 + i, y(j - 1), c); }));
}

/** 名札(白い札に店の色の帯)。flip で逆さ(親玉) */
function nameTag(Pn: Painter, pose: Pose, flip: boolean): void {
  const n = pose.neck;
  const lean = (pose.hip[0] - n[0]) / Math.max(1, pose.hip[1] - n[1]);
  const x = Math.round(n[0] + 2 + lean * 5), y = Math.round(n[1] + 6);
  // ふつうは上に帯、左上に顔写真、右下に名前の線。逆さはこれを180度回した形
  const rows = flip ? ['ggww', 'wwwo', 'bbbb'] : ['bbbb', 'owww', 'wwgg'];
  sprite(Pn, x, y, rows, { b: TAG_BAND, w: WHITE[0], g: WHITE[2], o: OUTLINE });
}

function clerkLook(flipTag = false): Look {
  return {
    skin: SKIN, hair: HAIR, hairStyle: HAIR_BED,
    top: SHIRT, sleeve: 'rolled', bottom: [APRON[2], APRON[2], md(1, 1, 2)], legs: 'pants', shoes: [SKIN[2], HAIR[1], OUTLINE], sole: OUTLINE, folds: 'none',
    build: CLERK_BUILD,
    headExtra(g, pose) { clerkEyes(g, P(pose), HAIR_BED.top); },
    torso(Pn, pose, top) {
      const on = dotOn(Pn, pose, top), T = onTorso(pose), n = pose.neck;
      // エプロン:胸あては前だけ、腰から下は巻いてある
      const bib = (x: number, y: number): boolean => { const dy = y - n[1], [ox] = T(0, dy); return dy >= 4 && (dy >= 11 ? true : x >= ox - 3 && x <= ox + 6); };
      top.each((x, y) => {
        if (!bib(x, y)) return;
        const c = Pn.g.get(x, y), [ox] = T(0, y - n[1]);
        Pn.px(x, y, y === n[1] + 11 || x > ox + 4 ? APRON[2] : c === WHITE[0] && x < ox + 1 && y < n[1] + 9 ? APRON[0] : x < ox - 3 ? APRON[0] : APRON[1]);
      });
      // えりと、エプロンのひも
      on(0, 0, WHITE[0]); on(0, 1, WHITE[0]); on(4, 1, WHITE[0]); on(1, 2, WHITE[2]); on(3, 2, WHITE[2]);
      for (let dy = 1; dy <= 3; dy++) { on(-2, dy, APRON[1]); on(5, dy, APRON[2]); }
      // 前のポケット
      for (let dx = -1; dx <= 4; dx++) on(dx, 14, APRON[2]);
      on(-1, 15, APRON[2]); on(-1, 16, APRON[2]);
      nameTag(Pn, pose, flipTag);
    }
  };
}

function clerkSheets(): Pair {
  const look = withSignal(clerkLook(), SKIN[0]);
  const base = CLERK_STAND;
  // 市民も宇宙人も:かくっと船をこぐ(まぶたが重い → 首が落ちる → さらに落ちる → はっと起きる)
  const f0 = withFace(base, 'shut', { down: true });
  const f1 = withFace(moveUpper(base, 1, 1), 'shut', { down: true });
  f1.head = [37, 22];
  const f2 = withFace(moveUpper(base, 1, 2), 'shut', { down: true });
  f2.head = [39, 24]; f2.neck = [34, 22];
  f2.aF = { e: [28, 34], h: [31, 41] };
  const f3 = withFace(moveUpper(base, 0, -1), 'surprised');
  const civSort = [f0, f1, f2, f3];
  // くずれ:まばたきが横に閉じる。体はまぶたの重いコマのまま
  const glitch = [0, 1, 2, 3].map((k) => drawPerson(look, tag(withFace(base, 'normal'), { glitch: k })));
  // くずれの2つ目:おでこに3つ目の目が開く
  const glitch2 = [0, 1, 2, 3].map((k) => drawPerson(look, tag(withFace(base, 'normal'), { alt: k })));
  return pairSheets(look, base, civSort, glitch, glitch2);
}

// =====================================================================
// ロボットダンスの学生
// =====================================================================
const JACKET: Ramp = [md(7, 3, 2), md(6, 1, 1), md(4, 0, 1)];
const TRACK: Ramp = [md(2, 2, 3), md(1, 1, 2), md(1, 1, 2)];
const KICKS: Ramp = [WHITE[0], WHITE[0], WHITE[2]];
const DANCER_BUILD: Build = { sh: 6.2, ch: 6, wa: 5.2, hp: 5.6, arm: 2.5, thigh: 2.9, shin: 2.4, cuffR: 2.6, hem: 0, flare: 0.6, bust: 0.6, tall: 0.98 };
/** 踊る前の学生:足を広く開いてひざをゆるめ、ひじを曲げて構える */
export const DANCER_STAND: Pose = {
  head: [34, 19], face: 'normal',
  neck: [32, 20], hip: [32, 38],
  aF: { e: [19, 30], h: [25, 35], hand: 'fist' },
  aB: { e: [46, 31], h: [46, 24], hand: 'fist' },
  lF: { k: [25, 46], a: [26, 56] },
  lB: { k: [40, 46], a: [39, 56] }
};

/** 後ろ向きにかぶった帽子(つばが後ろ) */
function backwardsCap(g: PixelGrid): void {
  const rows = [
    '....cccccc...',
    '..cLLccccccc.',
    '.cLLcccccccd.',
    'bbbcccccccdd.'
  ];
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) {
      const ch = r[x];
      const c = ch === 'c' ? JACKET[1] : ch === 'L' ? JACKET[0] : ch === 'd' ? JACKET[2] : ch === 'b' ? JACKET[2] : null;
      if (c) g.px(x, y, c);
    }
  });
}

/** 腕のつけねの黄緑の継ぎ目(腕がのびるくずれ) */
function armSeam(Pn: Painter, pose: Pose): void {
  const { sF } = shoulders(pose, DANCER_BUILD);
  const e = pose.aF.e;
  const m = mix(sF, e, 0.4);
  const dx = e[0] - sF[0], dy = e[1] - sF[1], L = Math.hypot(dx, dy) || 1;
  const px = -dy / L, py = dx / L;
  for (let k = -2; k <= 2; k++) Pn.px(Math.round(m[0] + px * k), Math.round(m[1] + py * k), k === 0 ? GLITCH[0] : GLITCH[1]);
  const m2 = mix(sF, e, 0.75);
  for (let k = -1; k <= 1; k++) Pn.px(Math.round(m2[0] + px * k), Math.round(m2[1] + py * k), GLITCH[2]);
}

/**
 * くずれの2つ目:胸から3本目の細い黄緑の腕が生えて動く(つけねに明るい継ぎ目)。
 * k=0 生えはじめ、1 上へのびる、2 前へのびる、3 引っこみかけ
 */
function thirdArm(Pn: Painter, pose: Pose, k: number): void {
  const n = pose.neck;
  const root: Pt = [n[0] + 2, n[1] + 6];
  const tips: Pt[] = [[root[0] + 3, root[1] - 2], [root[0] + 5, root[1] - 8], [root[0] + 10, root[1] - 4], [root[0] + 4, root[1] - 3]];
  const tip = tips[k];
  const arm = Pn.mask().capsule(root, tip, 1.2);
  // 正体の腕なので黄緑(くずれの色)
  Pn.fill(arm, [GLITCH[0], GLITCH[1], GLITCH[2]], { sep: 'outline', hi: 0.4, lo: 0.7 });
  if (k === 1 || k === 2) Pn.fill(Pn.mask().ellipse(tip[0], tip[1], 1.6, 1.6), [GLITCH[0], GLITCH[1], GLITCH[2]], { sep: 'outline' });
  // つけねの継ぎ目
  for (const [dx, dy] of [[-1, -1], [0, 0], [-1, 1], [0, -1], [1, 1]] as const) Pn.px(root[0] + dx, root[1] + dy, dx === 0 && dy === 0 ? GLITCH[0] : GLITCH[1]);
}

/**
 * 手前の袖の白い線(ジャージの線)。上着も袖も赤なので、腕が胴にとけこまないように、
 * 肩から袖口まで、腕の真ん中に1本通す。袖の赤の上だけを塗る(手と袖口は塗らない)
 */
function sleeveStripe(Pn: Painter, pose: Pose): void {
  const { sF } = shoulders(pose, DANCER_BUILD);
  const a = pose.aF;
  const dx = a.h[0] - a.e[0], dy = a.h[1] - a.e[1], L = Math.hypot(dx, dy) || 1;
  const wrist: Pt = [a.h[0] - (dx / L) * 3, a.h[1] - (dy / L) * 3];
  const red = new Set<string>(JACKET);
  const seen = new Set<string>();
  const seg = (p: Pt, q: Pt, t0: number) => {
    const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * 2));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      if (t < t0) continue;
      const x = Math.round(p[0] + (q[0] - p[0]) * t), y = Math.round(p[1] + (q[1] - p[1]) * t);
      const k = `${x},${y}`;
      if (seen.has(k)) continue;
      seen.add(k);
      const c = Pn.g.get(x, y);
      if (c && red.has(c)) Pn.px(x, y, WHITE[0]);
    }
  };
  seg(sF, a.e, 0.25);
  seg(a.e, wrist, 0);
}

export function dancerLook(thinArm = false): Look {
  return {
    skin: SKIN, hair: HAIR, hairStyle: HAIR_SHORT,
    top: JACKET, sleeve: 'long', bottom: TRACK, legs: 'pants', faceShape: 'soft', shoe: 'sneaker', shoes: KICKS, sole: JACKET[2],
    build: thinArm ? { ...DANCER_BUILD, arm: 1.6 } : DANCER_BUILD, cuff: WHITE[0],
    headExtra(g) { backwardsCap(g); },
    torso(Pn, pose, top) {
      const on = dotOn(Pn, pose, top);
      // 立てた白いえりと、前のファスナー
      for (const dx of [-1, 0, 1, 3, 4]) on(dx, 0, WHITE[0]);
      on(1, 1, WHITE[0]); on(3, 1, WHITE[0]);
      for (let dy = 1; dy <= 18; dy++) on(2, dy, JACKET[2]);
      on(2, 3, WHITE[0]);
      // すそのゴム
      top.each((x, y) => { if (y >= pose.hip[1] - 1) Pn.px(x, y, JACKET[2]); });
    },
    front(Pn, pose) {
      sleeveStripe(Pn, pose);
      // ジャージの脚の白い線
      const hipL: Pt = [pose.hip[0] - 4, pose.hip[1] + 2], { k, a } = pose.lF;
      Pn.line(R(hipL), R([k[0] - 0.6, k[1]]), WHITE[0]).line(R([k[0] - 0.6, k[1]]), R([a[0] - 0.6, a[1] - 2]), WHITE[0]);
      if (P(pose).glitch !== undefined) armSeam(Pn, pose);
      const a3 = P(pose).alt;
      if (a3 !== undefined) thirdArm(Pn, pose, a3);
    }
  };
}

function dancerSheets(): Pair {
  const look = withSignal(dancerLook(), SKIN[0]);
  const base = DANCER_STAND;
  const n = base.neck;
  // 市民も宇宙人も:カクカク踊る(ひじを直角に曲げたロボットの形を、1コマずつ切りかえる)
  const f0 = withFace(base, 'normal');
  // 両ひじを横に張り、ひじから先を上か下へ直角に曲げる(顔を隠さない)
  f0.aF = { e: [n[0] - 13, n[1] + 7], h: [n[0] - 12, n[1] + 15], hand: 'fist' };
  f0.aB = { e: [n[0] + 14, n[1] + 6], h: [n[0] + 14, n[1] - 3], hand: 'fist' };
  const f1 = withFace(moveUpper(base, 1, 0), 'shut');
  f1.aF = { e: [n[0] - 13, n[1] + 6], h: [n[0] - 12, n[1] - 3], hand: 'fist' };
  f1.aB = { e: [n[0] + 14, n[1] + 7], h: [n[0] + 14, n[1] + 15], hand: 'fist' };
  const f2 = withFace(base, 'normal');
  f2.aF = { e: [n[0] - 11, n[1] + 11], h: [n[0] - 1, n[1] + 12], hand: 'fist' };
  f2.aB = { e: [n[0] + 11, n[1] + 11], h: [n[0] + 19, n[1] + 9], hand: 'fist' };
  f2.lF = { k: [27, 45], a: [28, 53], toe: 0.7 };
  const f3 = withFace(moveUpper(base, 0, 1), 'grin');
  f3.aF = { e: [n[0] - 13, n[1] + 8], h: [n[0] - 12, n[1] + 16], hand: 'fist' };
  f3.aB = { e: [n[0] + 14, n[1] + 8], h: [n[0] + 14, n[1] - 1], hand: 'fist' };
  const civSort = [f0, f1, f2, f3];
  // くずれ:手前の腕がのびて戻る(つけねに黄緑の継ぎ目。のびた腕は細くなる)
  const thin = withSignal(dancerLook(true), SKIN[0]);
  const reach = (e: Pt, h: Pt, k: number) => { const q = tag(f1, { glitch: k }); q.aF = { e, h, loose: k === 1 || k === 2 }; return q; };
  const glitch = [
    drawPerson(thin, reach([n[0] + 8, n[1] + 3], [n[0] + 17, n[1] + 3], 0)),
    drawPerson(thin, reach([n[0] + 14, n[1] + 3], [n[0] + 29, n[1] + 3], 1)),
    drawPerson(thin, reach([n[0] + 13, n[1] + 4], [n[0] + 28, n[1] + 1], 2)),
    drawPerson(thin, reach([n[0] + 9, n[1] + 3], [n[0] + 19, n[1] + 3], 3))
  ];
  // くずれの2つ目:胸の横から3本目の腕が生える
  const glitch2 = [0, 1, 2, 3].map((k) => drawPerson(look, tag(withFace(base, k === 2 ? 'grin' : 'normal'), { alt: k })));
  return pairSheets(look, base, civSort, glitch, glitch2);
}

// =====================================================================
// 買い物客のおじさん
// =====================================================================
const CARDI: Ramp = [md(6, 5, 2), md(5, 4, 1), md(3, 2, 1)];
const SLACKS: Ramp = [md(4, 4, 4), md(3, 3, 4), md(2, 2, 3)];
const LEATHER: Ramp = [SKIN[2], HAIR[1], OUTLINE];
const UNCLE_BUILD: Build = { sh: 6.4, ch: 6.8, wa: 7, hp: 6.8, arm: 2.6, thigh: 3, shin: 2.4, cuffR: 2.6, hem: 1, flare: 0, bust: 1.4, belly: 2.6, tall: 0.97 };
/** 太ったおじさん:おなかの重さで後ろへ反り、つま先を開いて立つ */
const UNCLE_STAND: Pose = {
  head: [32, 18], face: 'normal',
  neck: [31, 19], hip: [32, 37],
  aF: { e: [20, 29], h: [22, 36] },
  aB: { e: [44, 28], h: [44, 34] },
  lF: { k: [28, 47], a: [27, 56] },
  lB: { k: [37, 47], a: [37, 56] }
};
/** 頭のてっぺんがうすい髪(横と後ろだけ) */
const HAIR_THIN: HairStyle = {
  top: 0, ear: true,
  rows: ['.............', '.............', '..h..........', '.hh..........', '.hhh.........', '.hhh.........', '.hh..........', '.h...........']
};

function uncleLook(pointyEar = false): Look {
  return {
    skin: SKIN, hair: HAIR, hairStyle: HAIR_THIN,
    top: CARDI, sleeve: 'long', bottom: SLACKS, legs: 'pants', faceShape: 'round', shoes: LEATHER, folds: 'none',
    build: UNCLE_BUILD,
    headExtra(g, pose) {
      const d = pose.down ? 1 : 0;
      // 口ひげ
      if (pose.face !== 'surprised') g.px(9, 7 + d, HAIR[1]).px(10, 7 + d, HAIR[1]).px(11, 7 + d, HAIR[1]);
      // 頭のつや(左上に2ドット)
      g.px(5, 1, WHITE[0]).px(6, 1, WHITE[0]);
      if (pointyEar) {
        // 親玉:耳の先が後ろの上へとがり、頭の形からはみ出す(ふちの線で髪と分ける)
        const ear = [
          '.......',
          's......',
          'ssoo...',
          'osmmo..',
          '.osmmd.',
          '.hosmd.',
          '.hhomd.'
        ];
        const c: Record<string, string> = { o: OUTLINE, s: SKIN[0], m: SKIN[1], d: SKIN[2], h: HAIR[1] };
        ear.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (c[r[x]]) g.px(x, y, c[r[x]]); });
      }
    },
    torso(Pn, pose, top) {
      const n = pose.neck, on = dotOn(Pn, pose, top);
      const X = (dx: number, dy: number): number => onTorso(pose)(dx, dy)[0];
      /** 前の合わせの線。おなかのふくらみに沿って右へ曲がる */
      const front = (dy: number): number => 2 + Math.round(Math.sin(Math.min(1, dy / 18) * Math.PI) * 2.2);
      // ポロシャツの白いえりと、カーディガンの前の合わせとボタン
      for (let dy = 0; dy <= 4; dy++) for (let dx = 2 - Math.round((5 - dy) * 0.5); dx <= 2 + Math.round((5 - dy) * 0.5); dx++) on(dx, dy, WHITE[0]);
      on(2, 1, SLACKS[0]); on(2, 2, SLACKS[0]);
      for (let dy = 5; dy <= 18; dy++) on(front(dy), dy, CARDI[2]);
      for (const dy of [6, 10, 14]) on(front(dy) + 1, dy, WHITE[0]);
      // すそのゴム
      top.each((x, y) => { if (y >= pose.hip[1]) Pn.px(x, y, CARDI[2]); });
      // くずれの2つ目:おなかの前の合わせが、ぱかっと開いて黄緑に光る
      const k = P(pose).alt;
      if (k !== undefined) {
        const half = [0, 1, 2, 0][k];
        const [y0, y1] = k === 3 ? [7, 13] : [5, 15];
        const cx = X(4, 10);
        for (let dy = y0 - 1; dy <= y1 + 1; dy++) { Pn.px(cx - half - 1, n[1] + dy, OUTLINE).px(cx + half + 1, n[1] + dy, OUTLINE); }
        glowRect(Pn, cx - half, cx + half, n[1] + y0, n[1] + y1);
      }
    },
    mid(Pn, pose) {
      // 奥の手に下げた白いレジ袋
      const [hx, hy] = R(pose.aB.h);
      if (hy > 44) return;
      const m = Pn.mask().ellipse(hx + 1, hy + 7, 4, 5).union(Pn.mask().rect(hx - 2, hy + 2, 6, 4));
      Pn.fill(m, [WHITE[0], WHITE[0], SLACKS[0]], { sep: 'outline', hi: 0.5, lo: 0.7 });
      Pn.px(hx - 1, hy + 1, OUTLINE).px(hx + 2, hy + 1, OUTLINE);
      Pn.px(hx + 1, hy + 6, SLACKS[0]).px(hx + 2, hy + 7, SLACKS[0]);
      Pn.fill(Pn.mask().ellipse(hx, hy, HAND_R, HAND_R), [SKIN[1], SKIN[1], SKIN[2]], { sep: 'outline', hi: 0.4, lo: 0.8 });
    }
  };
}

/** 色 → 黄緑の段 */
function toGlitch(ramps: Ramp[]): Map<string, string> {
  const m = new Map<string, string>();
  for (const r of ramps) r.forEach((c, i) => { if (!m.has(c)) m.set(c, GLITCH[i]); });
  return m;
}

/**
 * くずれ:一瞬、体の色がちらつく。k=0 横じま、1 全身、2 胴が横にずれる、3 名残りの細いしま。
 * 絵を描いたあとで色を置きかえる
 */
function flicker(g: PixelGrid, k: number): PixelGrid {
  const clothes = toGlitch([CARDI, SLACKS]);
  const all = toGlitch([CARDI, SLACKS, SKIN, [WHITE[0], WHITE[0], WHITE[0]]]);
  const o = new PixelGrid(g.w, g.h);
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    // 2コマ目は胴の高さの帯を右へ3ドットずらす
    const sx = k === 2 && y >= 24 && y <= 31 ? x - 3 : x;
    const c = g.get(sx, y);
    if (!c) continue;
    let out = c;
    if (k === 0 && (y >> 1) % 3 === 0) out = clothes.get(c) ?? c;
    else if (k === 1) out = all.get(c) ?? c;
    else if (k === 2 && (y >> 1) % 2 === 0) out = clothes.get(c) ?? c;
    else if (k === 3 && y % 5 === 0) out = clothes.get(c) ?? c;
    o.px(x, y, out);
  }
  return o;
}

function uncleSheets(): Pair {
  const look = withSignal(uncleLook(), SKIN[0]);
  const withBag = (p: Pose): Pose => { const q = clonePose(p); q.aB = { e: [q.neck[0] + 7, q.neck[1] + 9], h: [q.neck[0] + 13, q.neck[1] + 14] }; return q; };
  const base = withBag(UNCLE_STAND);
  // 市民も宇宙人も:腰をさする(少し前かがみで、手前の手を腰の後ろで上下させる)
  const rub = (p: Pose, up: number): Pose => {
    const q = clonePose(p);
    q.aF = { e: [q.neck[0] - 14, q.neck[1] + 8], h: [q.hip[0] - 7, q.hip[1] - 3 - up] };
    return q;
  };
  const civSort = [
    rub(withFace(moveUpper(base, 1, 1), 'shut'), 0),
    rub(withFace(moveUpper(base, 1, 1), 'hurt'), 3),
    rub(withFace(moveUpper(base, 1, 2), 'shut'), 1),
    rub(withFace(moveUpper(base, 0, 1), 'normal'), 4)
  ];
  const glitch = [0, 1, 2, 3].map((k) => flicker(drawPerson(look, civSort[0]), k));
  // くずれの2つ目:おなかがぱかっと開いて黄緑に光る
  const glitch2 = [0, 1, 2, 3].map((k) => drawPerson(look, tag(civSort[0], { alt: k })));
  return pairSheets(look, base, civSort, glitch, glitch2, { walk: walkFrames(base).map(withBag) });
}

// =====================================================================
// 親玉の化けた姿:市民の絵を伸ばして、どこか1か所だけおかしくする(くずれは出ない)
// =====================================================================

const disguise = (look: Look, base: Pose, sort: Pose[], sy?: number, walk?: Pose[]): PixelGrid[][] =>
  disguiseRows(look, base, sort, { sx: 1.05, sy, walk });

// ---------------------------------------------------------------------

export function buildPeople3(skip: Set<string>): Record<string, PixelGrid[][]> {
  const out: Record<string, PixelGrid[][]> = {};
  const need = (...k: string[]) => k.some((x) => !skip.has(x));
  if (need('mascot_civ', 'mascot_bad', 'boss3_disguise_mascot')) {
    const s = mascotSheets();
    out.mascot_civ = s.civ; out.mascot_bad = s.bad; out.mascot_bad_pop = s.alt;
    out.boss3_disguise_mascot = disguise(mascotLook(true), s.base, s.civSort, 1.02);
  }
  if (need('clerk_civ', 'clerk_bad', 'boss3_disguise_clerk')) {
    const s = clerkSheets();
    out.clerk_civ = s.civ; out.clerk_bad = s.bad; out.clerk_bad_eye3 = s.alt;
    out.boss3_disguise_clerk = disguise(clerkLook(true), s.base, s.civSort);
  }
  if (need('dancer_civ', 'dancer_bad')) {
    const s = dancerSheets();
    out.dancer_civ = s.civ; out.dancer_bad = s.bad; out.dancer_bad_arm3 = s.alt;
  }
  if (need('uncle_civ', 'uncle_bad', 'boss3_disguise_uncle')) {
    const s = uncleSheets();
    out.uncle_civ = s.civ; out.uncle_bad = s.bad; out.uncle_bad_hatch = s.alt;
    const withBag = (p: Pose): Pose => { const q = clonePose(p); q.aB = { e: [q.neck[0] + 7, q.neck[1] + 9], h: [q.neck[0] + 13, q.neck[1] + 14] }; return q; };
    out.boss3_disguise_uncle = disguise(uncleLook(true), s.base, s.civSort, 1.1, walkFrames(s.base).map(withBag));
  }
  return out;
}
