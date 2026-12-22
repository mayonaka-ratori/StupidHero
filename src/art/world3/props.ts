// ステージ3の物:UFO、母艦(4コマずつ)と、ガチャガチャ、マネキン、ショーケース、噴水、エスカレーター(ふつうと壊れた)。
// 置くときの基準はどれもコマの下の真ん中。飛んでいるUFOと母艦は、コマの中の上寄りに描く。
import { md, OUTLINE, PixelGrid } from '../lib';
import { type Mask, Painter, type Pt, type Ramp, rotateGrid, sprite } from '../world/pix';
import { box, chips, dentAt, edgeLight, paint, type Ramp4, smoke, tent, warp } from '../world/propKit';
import { GLITCH } from './palette';

const METAL: Ramp = [md(7, 7, 7), md(5, 5, 6), md(3, 3, 4)];
const DARKM: Ramp = [md(3, 3, 4), md(2, 2, 3), md(1, 1, 2)];
const WHITE = md(7, 7, 7);
const LAMP_Y = md(7, 7, 3), LAMP_R = md(7, 2, 2);

/**
 * 円盤を金属らしく塗る。縦の帯が真ん中へ集まる向き(まるい面にそった向き)で、明るい帯と暗い帯を交互に置く。
 * tone は、横の位置 u(左の端 -1〜右の端 1。その段の幅で割った値)と縦の位置 y から色を決める
 */
function disc(P: Painter, m: Mask, cx: number, tone: (u: number, y: number) => string, sep: 'outline' | 'none' = 'outline'): void {
  const half = new Map<number, number>();
  m.each((x, y) => half.set(y, Math.max(half.get(y) ?? 1, Math.abs(x - cx) + 0.5)));
  paint(P, m, (x, y) => tone((x - cx) / half.get(y)!, y), sep);
}

// ---------------------------------------------------------------------
// UFO 64×32。0〜1:飛ぶ(ふちの灯りが回る)、2:吸い上げる、3:落ちた
// ---------------------------------------------------------------------
const UFOM = [METAL[0], md(6, 6, 7), METAL[1], md(4, 4, 5), METAL[2]] as const;
const DOME: Ramp = [md(6, 7, 7), md(3, 5, 6), md(2, 3, 5)];

function ufoBody(P: Painter, y0: number, lights: number, open: boolean, broken: boolean): void {
  const cx = 32;
  // 下のふくらみ(吸い上げる口のまわり)
  disc(P, P.mask().ellipse(cx, y0 + 15, 13, 4.6), cx, (u, y) => (y >= y0 + 19 ? DARKM[2] : u < -0.65 ? DARKM[1] : u < -0.3 ? DARKM[0] : u > 0.75 ? DARKM[0] : DARKM[1]));
  // 円盤の下の面(暗く、右下のふちに照り返し)
  disc(P, P.mask().ellipse(cx, y0 + 12, 29, 5), cx, (u, y) => (y > y0 + 15 ? DARKM[1] : u < -0.55 ? UFOM[3] : u > 0.82 ? UFOM[3] : u > 0.1 ? DARKM[1] : UFOM[4]));
  // 円盤の上の面:円すいの形にそった光の帯
  const top = P.mask().ellipse(cx, y0 + 12, 29, 6.2).intersect(box(P, 0, 0, 64, y0 + 12));
  disc(P, top, cx, (u, y) => {
    if (y === y0 + 11) return u < 0.3 ? UFOM[1] : UFOM[2];
    if (u < -0.88) return UFOM[2];
    if (u < -0.42) return UFOM[0];
    if (u < -0.12) return UFOM[1];
    if (u < 0.34) return UFOM[2];
    if (u < 0.62) return UFOM[3];
    return u < 0.8 ? UFOM[2] : UFOM[3];
  }, 'none');
  // 板の継ぎ目
  for (const s of [-1, 1]) P.line([cx + s * 12, y0 + 8], [cx + s * 19, y0 + 11], UFOM[3]);
  // ふちの帯と回る灯り(灯りのまわりを暗くして目立たせる)
  for (let x = 4; x <= 60; x++) P.px(x, y0 + 12, UFOM[4]);
  for (let i = 0; i < 7; i++) {
    const x = 7 + i * 8 + (lights % 2) * 4;
    if (x > 58) continue;
    const on = i % 2 === lights % 2;
    P.rect(x - 1, y0 + 12, 4, 1, DARKM[2]).rect(x, y0 + 12, 2, 1, broken ? DARKM[1] : on ? LAMP_Y : LAMP_R);
  }
  // 上のまるい窓(中に宇宙人の影)
  const dome = P.mask().ellipse(cx, y0 + 7, 9, 7).intersect(box(P, 0, 0, 64, y0 + 9));
  if (broken) {
    paint(P, dome, OUTLINE, 'outline');
    for (const sh of [[[23, y0 + 9], [24, y0 + 3], [28, y0 + 9]], [[41, y0 + 9], [40, y0 + 4], [35, y0 + 9]], [[27, y0 + 1], [33, y0], [30, y0 + 4]]] as Pt[][]) {
      const m = P.mask().poly(sh).intersect(dome);
      paint(P, m, DOME[1]);
      edgeLight(P, m, DOME[0], null, true);
    }
  } else {
    paint(P, dome, (x, y) => {
      const u = (x - cx) / 9, v = (y - y0 - 7) / 7, d = Math.hypot(u, v), k = u * 0.7 + v * 0.7;
      return d > 0.78 && k > 0.1 ? DOME[2] : k < -0.62 ? DOME[0] : DOME[1];
    }, 'outline');
    paint(P, P.mask().ellipse(cx + 1, y0 + 5, 3, 2.6).union(box(P, cx, y0 + 7, 3, 1)).union(box(P, cx - 2, y0 + 8, 7, 1)), DOME[2]);
    P.px(cx, y0 + 5, GLITCH[1]).px(cx + 2, y0 + 5, GLITCH[1]);
    P.line([cx - 6, y0 + 4], [cx - 4, y0 + 2], WHITE).px(cx - 6, y0 + 5, WHITE);
  }
  P.rect(cx - 10, y0 + 9, 21, 1, UFOM[2]).rect(cx - 10, y0 + 9, 9, 1, UFOM[0]).rect(cx - 9, y0 + 10, 19, 1, UFOM[3]);
  // 吸い上げる口
  if (open) {
    paint(P, P.mask().ellipse(cx, y0 + 18, 8, 1.9), (x) => (Math.abs(x - cx) < 4 ? WHITE : Math.abs(x - cx) < 7 ? GLITCH[0] : GLITCH[1]), 'outline');
  } else if (!broken) P.rect(cx - 5, y0 + 18, 11, 1, OUTLINE).rect(cx - 6, y0 + 17, 13, 1, DARKM[2]);
  if (broken) {
    dentAt(P, cx + 14, y0 + 11, 7, 3.4, [OUTLINE, DARKM[1], UFOM[4], UFOM[1]]);
    P.line([cx - 22, y0 + 11], [cx - 16, y0 + 13], OUTLINE).line([cx - 16, y0 + 13], [cx - 12, y0 + 16], OUTLINE);
  }
}

function ufo(state: 0 | 1 | 2 | 3): PixelGrid {
  const P = new Painter(64, 32);
  if (state < 3) {
    ufoBody(P, state === 1 ? 3 : 2, state, state === 2, false);
    P.outline();
    return P.g;
  }
  // 落ちた:傾いて地面にめりこみ、割れた窓とへこみから煙を上げる
  ufoBody(P, 9, 0, false, true);
  const g = rotateGrid(P.g, 0.2, 32, 20, 32, 19);
  const Q = new Painter(64, 32);
  smoke(Q, [[42, 9, 3], [45, 6, 3], [49, 4, 2.4], [53, 2, 1.6]], [UFOM[3], UFOM[4], DARKM[1]]);
  Q.blit(g, 0, 0);
  // 地面の盛り上がりと破片
  sprite(Q, 40, 28, ['..aab...', '.aabbc.b', 'aabbbccc'], { a: UFOM[3], b: UFOM[4], c: DARKM[1] });
  sprite(Q, 4, 28, ['.aa', 'abb'], { a: METAL[0], b: UFOM[3] });
  sprite(Q, 15, 30, ['ab'], { a: METAL[0], b: UFOM[3] });
  Q.outline();
  return Q.g;
}

// ---------------------------------------------------------------------
// 母艦 160×64。0〜1:浮かぶ、2:光線(下の砲口が光る)、3:落ちた
// ---------------------------------------------------------------------
/** 船の板:光、明るい、ふつう、暗い、いちばん暗い(ふち色) */
const HULL = [md(5, 5, 7), md(4, 4, 6), md(3, 3, 5), md(2, 2, 3)] as const;
const TRIM: Ramp = [md(5, 2, 6), md(3, 1, 4), md(2, 0, 3)];

function mothershipBody(P: Painter, y0: number, lights: number, firing: boolean, broken: boolean): void {
  const cx = 80, rim = y0 + 20;
  const lit = (on: boolean): string => (broken ? OUTLINE : on ? GLITCH[0] : GLITCH[1]);
  // 下の面:外の輪、内の輪、砲口の台の順に、下へせまくなる段
  disc(P, P.mask().ellipse(cx, rim + 1, 76, 9.5), cx, (u) => (u < -0.72 ? HULL[2] : u > 0.9 ? HULL[2] : HULL[3]));
  const inner = P.mask().ellipse(cx, rim + 6, 46, 6.4).intersect(box(P, 0, rim + 4, 160, 20));
  disc(P, inner, cx, (u, y) => (y === rim + 4 ? OUTLINE : y === rim + 5 ? (u < 0.2 ? HULL[2] : HULL[3]) : y >= rim + 11 ? OUTLINE : u < -0.55 ? HULL[2] : u > 0.75 ? HULL[2] : HULL[3]));
  // 下の面の太いはり(真ん中へ集まる)と、並んだ小さな窓
  for (const s of [-1, 1]) {
    for (const [a, b] of [[58, 66], [44, 48]] as const) P.line([cx + s * a, rim + 3], [cx + s * (b - 22), rim + 9], OUTLINE);
    for (let i = 0; i < 6; i++) P.rect(cx + s * (22 + i * 8) - 1, rim + 3, 2, 1, broken ? OUTLINE : (i + lights) % 3 ? LAMP_Y : HULL[3]);
    // ふきだし口(黄緑の細い光)
    P.rect(cx + s * 32 - 5, rim + 8, 11, 2, OUTLINE).rect(cx + s * 32 - 4, rim + 8, 9, 1, broken ? HULL[3] : GLITCH[2]);
    if (!broken) P.rect(cx + s * 32 - 2, rim + 8, 5, 1, lights % 2 ? GLITCH[0] : GLITCH[1]);
  }
  // 上の面:円すいの形にそった光の帯
  const top = P.mask().ellipse(cx, rim, 76, 10.5).intersect(box(P, 0, 0, 160, rim));
  disc(P, top, cx, (u, y) => {
    if (y === rim - 1) return u < 0.25 ? HULL[0] : HULL[1];
    if (u < -0.9) return HULL[2];
    if (u < -0.4) return HULL[0];
    if (u < 0.12) return HULL[1];
    if (u < 0.66) return HULL[2];
    return u < 0.82 ? HULL[1] : HULL[2];
  }, 'none');
  // まるい溝(板の段)と、外へ広がる板の継ぎ目。溝の下のふちに光
  for (let x = cx - 57; x <= cx + 57; x++) {
    const y = Math.round(rim - 2 - Math.sqrt(1 - ((x - cx) / 58) ** 2) * 4.6);
    P.px(x, y, HULL[3]).px(x, y + 1, x < cx - 12 ? WHITE : x < cx + 30 ? HULL[0] : HULL[1]);
  }
  for (const s of [-1, 1]) {
    P.line([cx + s * 64, rim - 4], [cx + s * 69, rim - 2], HULL[3]).line([cx + s * 40, rim - 4], [cx + s * 44, rim - 2], HULL[3]).line([cx + s * 18, rim - 4], [cx + s * 20, rim - 2], HULL[3]);
  }
  // 小さな箱とアンテナ(大きさの目安)
  for (const [x, w] of [[37, 5], [119, 4]] as const) {
    const y = rim - 9;
    paint(P, box(P, x, y, w, 2), (_x, yy) => (yy === y ? HULL[0] : HULL[3]), 'outline');
  }
  // 塔のすそ、塔、窓、てっぺんのまるい窓
  disc(P, P.mask().ellipse(cx, y0 + 13, 34, 4.4).intersect(box(P, 0, 0, 160, y0 + 14)), cx, (u, y) => (y < y0 + 11 && u < 0.3 ? HULL[0] : u < -0.7 ? HULL[2] : u < -0.1 ? HULL[1] : u < 0.7 ? HULL[2] : HULL[3]));
  const tower = P.mask().ellipse(cx, y0 + 11, 22, 10.6).intersect(box(P, 0, 0, 160, y0 + 11));
  disc(P, tower, cx, (u, y) => (y === y0 + 10 ? HULL[3] : u < -0.86 ? HULL[2] : u < -0.45 ? HULL[0] : u < 0.15 ? HULL[1] : u < 0.72 ? HULL[2] : HULL[3]));
  P.rect(cx - 19, y0 + 5, 39, 5, OUTLINE);
  for (let i = -3; i <= 3; i++) {
    const x = cx + i * 5 - 1, on = i === (lights % 3) - 1;
    P.rect(x, y0 + 6, 4, 3, broken ? HULL[3] : GLITCH[1]).rect(x, y0 + 6, 4, 1, lit(true)).rect(x, y0 + 8, 4, 1, broken ? OUTLINE : on ? GLITCH[0] : GLITCH[2]);
  }
  disc(P, P.mask().ellipse(cx, y0 + 2, 7, 3).intersect(box(P, 0, 0, 160, y0 + 3)), cx, (u) => (broken ? HULL[3] : u < -0.5 ? DOME[1] : u < 0 ? DOME[0] : DOME[1]));
  // ふちの紫の帯(2段)と、間をあけて並ぶ灯り
  for (let x = 4; x <= 156; x++) {
    const on = Math.abs(x - cx) <= 75;
    if (!on) continue;
    P.px(x, rim, x < cx - 20 ? TRIM[0] : TRIM[1]).px(x, rim + 1, TRIM[1]).px(x, rim + 2, TRIM[2]);
  }
  for (let i = 0; i < 14; i++) {
    const x = 9 + i * 11 + (lights % 2) * 5;
    if (Math.abs(x - cx) > 73) continue;
    P.rect(x - 1, rim, 4, 2, TRIM[2]).rect(x, rim, 2, 2, broken ? OUTLINE : i % 2 === lights % 2 ? LAMP_Y : GLITCH[1]);
    if (!broken) P.px(x, rim, WHITE);
  }
  // 下の砲口:紫の輪と、中の暗い穴
  disc(P, P.mask().ellipse(cx, rim + 11, 15, 4.6).intersect(box(P, 0, rim + 8, 160, 10)), cx, (u, y) => (y === rim + 8 || u < -0.6 ? TRIM[0] : u < 0.5 ? TRIM[1] : TRIM[2]));
  const mouth = P.mask().ellipse(cx, rim + 13, 7, 2);
  if (firing && !broken) {
    paint(P, mouth, (x) => (Math.abs(x - cx) < 4 ? WHITE : GLITCH[0]), 'outline');
    P.rect(cx - 24, rim + 8, 9, 1, GLITCH[1]).rect(cx + 16, rim + 8, 9, 1, GLITCH[1]);
    // 光線の出はじめ(下へ広がる。つづきは fx で伸ばす)
    for (let y = rim + 15; y <= 63; y++) {
      const h = 5 + (y - rim - 15) * 0.2;
      for (let x = Math.round(cx - h); x <= Math.round(cx + h); x++) {
        const d = Math.abs(x - cx) / h;
        P.px(x, y, d < 0.45 ? WHITE : d < 0.78 ? GLITCH[0] : GLITCH[1]);
      }
      if (y % 6 === 0) for (const s of [-1, 1]) P.rect(cx + s * Math.round(h + 4), y, 1, 3, GLITCH[1]);
    }
  } else {
    paint(P, mouth, OUTLINE, 'outline');
    if (!broken) P.rect(cx - 3, rim + 13, 7, 1, GLITCH[2]).rect(cx - 1, rim + 13, 3, 1, GLITCH[1]);
  }
}

function mothership(state: 0 | 1 | 2 | 3): PixelGrid {
  const P = new Painter(160, 64);
  if (state < 3) {
    mothershipBody(P, state === 1 ? 5 : 4, state, state === 2, false);
    P.outline();
    return P.g;
  }
  mothershipBody(P, 22, 0, false, true);
  // 大きな裂け目(中の骨組みが見える)と、欠けたふち、へこみ
  const rip = P.mask().poly([[44, 34], [52, 32], [58, 37], [66, 36], [62, 44], [55, 52], [46, 47], [38, 44]]);
  paint(P, rip, OUTLINE, 'outline');
  P.line([48, 36], [54, 48], HULL[3]).line([42, 41], [60, 42], HULL[3]).line([56, 36], [52, 49], HULL[2]);
  P.line([44, 34], [52, 32], HULL[0]).line([52, 32], [58, 37], HULL[0]).line([58, 37], [66, 36], WHITE);
  P.mask().poly([[136, 28], [160, 28], [160, 60], [138, 60], [142, 50], [138, 45], [145, 41], [140, 36]]).each((x, y) => P.px(x, y, null));
  dentAt(P, 112, 38, 13, 4.4, [OUTLINE, HULL[3], HULL[2], HULL[0]]);
  P.line([90, 26], [96, 31], OUTLINE).line([96, 31], [92, 34], OUTLINE);
  const g = rotateGrid(P.g, 0.12, 80, 42, 80, 38);
  const Q = new Painter(160, 64);
  smoke(Q, [[52, 25, 5.4], [59, 22, 4.6], [55, 17, 4.6], [62, 14, 3], [118, 31, 4], [123, 28, 3]], [HULL[1], HULL[2], HULL[3]]);
  Q.blit(g, 0, 0);
  // 地面に落ちた板
  sprite(Q, 14, 58, ['..aaab', '.abbbc', 'bbccc.'], { a: HULL[0], b: HULL[2], c: HULL[3] });
  sprite(Q, 34, 60, ['.ab', 'bcc'], { a: HULL[0], b: HULL[2], c: HULL[3] });
  sprite(Q, 145, 60, ['aab.', 'bbcc'], { a: TRIM[0], b: TRIM[1], c: TRIM[2] });
  Q.outline();
  return Q.g;
}

// ---------------------------------------------------------------------
// ガチャガチャ 24×32
// ---------------------------------------------------------------------
const GRED: Ramp4 = [md(7, 4, 3), md(6, 1, 1), md(4, 0, 1), md(3, 0, 1)];
const GLASS: Ramp = [md(6, 7, 7), md(4, 5, 6), md(3, 3, 5)];
const CAPS = [md(7, 6, 1), md(3, 5, 7), md(7, 3, 5)];

/** まるいカプセル(上が色、下が白)。3×3 */
function capsule(P: Painter, x: number, y: number, i: number): void {
  P.rect(x, y, 3, 2, CAPS[i % 3]).px(x, y, WHITE).rect(x, y + 2, 3, 1, WHITE).px(x + 2, y + 2, METAL[1]);
}

function gacha(broken: boolean): PixelGrid {
  const P = new Painter(24, 32);
  // 赤い台:左のふちに光、右の面は影。下に黒いゴム足
  paint(P, P.mask().poly([[4, 15], [21, 15], [22, 30], [3, 30]]), (x, y) => (y < 17 ? (x < 14 ? GRED[0] : GRED[1]) : x < 5 ? GRED[0] : x > 18 ? GRED[2] : GRED[1]));
  P.rect(3, 29, 18, 1, GRED[3]).rect(4, 30, 3, 1, OUTLINE).rect(17, 30, 3, 1, OUTLINE);
  // 銀の口金(ガラスとの境目)
  paint(P, box(P, 4, 13, 16, 2), (x, y) => (y === 13 ? (x < 13 ? WHITE : METAL[1]) : METAL[2]), 'outline');
  // 銀の板と、まわすつまみ
  paint(P, P.mask().ellipse(12, 20.5, 3.4, 3.2), (x, y) => (x + y < 31 ? WHITE : x + y > 34 ? METAL[2] : METAL[1]), 'outline');
  P.rect(10, 20, 5, 2, METAL[2]).rect(10, 20, 4, 1, WHITE);
  // カプセルの出口
  paint(P, box(P, 8, 26, 8, 3), OUTLINE, 'outline');
  P.rect(7, 25, 10, 1, GRED[0]);
  if (!broken) {
    // ガラスの玉。中はカプセルでいっぱいで、上はあいている。左上にまるい光
    const glass = P.mask().ellipse(11.5, 7, 8.4, 7.4).intersect(box(P, 0, 0, 24, 13));
    paint(P, glass, (x, y) => (Math.hypot((x - 11.5) / 8.4, (y - 7) / 7.4) > 0.84 && x + y > 16 ? GLASS[2] : GLASS[1]), 'outline');
    const caps: [number, number, number][] = [[5, 7, 1], [9, 6, 0], [13, 7, 2], [16, 6, 1], [4, 10, 2], [7, 10, 0], [11, 10, 1], [14, 10, 0], [17, 9, 2]];
    const inside = (x: number, y: number): boolean => glass.has(x, y) && glass.has(x, y + 1) && glass.has(x + 1, y) && glass.has(x - 1, y);
    const C = new Painter(24, 32);
    for (const [x, y, i] of caps) capsule(C, x, y, i);
    for (let y = 0; y < 13; y++) for (let x = 0; x < 24; x++) { const c = C.g.get(x, y); if (c && inside(x, y)) P.px(x, y, c); }
    P.rect(7, 2, 3, 1, WHITE).rect(6, 3, 2, 1, WHITE).rect(5, 4, 1, 2, WHITE).px(17, 4, GLASS[0]).px(18, 5, GLASS[0]);
    P.rect(10, 0, 4, 1, GRED[1]);
    capsule(P, 10, 26, 2);
    P.outline();
    return P.g;
  }
  // 玉が割れて、ふちにとげが残る。台はなぐられてへこみ、カプセルが床にあふれる
  for (const sh of [[[3, 13], [3, 5], [5, 7], [6, 10], [9, 13]], [[21, 13], [20, 10], [15, 13]]] as Pt[][]) {
    const m = P.mask().poly(sh);
    paint(P, m, GLASS[1], 'outline');
    edgeLight(P, m, WHITE, GLASS[2]);
  }
  P.rect(4, 13, 16, 1, METAL[1]);
  capsule(P, 9, 11, 0); capsule(P, 13, 10, 2);
  dentAt(P, 18, 21, 3, 4, [GRED[3], GRED[2], GRED[1], GRED[0]]);
  P.line([7, 24], [3, 28], GRED[3]);
  P.outline();
  const drop = (x: number, y: number, i: number): void => { paint(P, box(P, x, y, 3, 3), OUTLINE, 'outline'); capsule(P, x, y, i); };
  drop(0, 28, 1); drop(8, 26, 0); drop(12, 28, 2); drop(5, 29, 2); drop(20, 28, 0); drop(16, 29, 1);
  P.outline();
  return P.g;
}

// ---------------------------------------------------------------------
// マネキン 24×56(服を着た、顔のないマネキン)
// ---------------------------------------------------------------------
/** つるつるした白い肌(つやの光、ふつう、影) */
const MANNE: Ramp = [md(7, 7, 7), md(6, 6, 6), md(4, 4, 5)];
const DRESS: Ramp4 = [md(4, 5, 7), md(3, 3, 6), md(2, 2, 4), md(1, 1, 3)];

/** ワンピースのスカート */
function manneSkirt(P: Painter): void {
  // すそへ広がるスカート。ひだの影が3本
  paint(P, P.mask().poly([[8, 21], [16, 21], [20, 37], [4, 37]]), (x, y) => {
    const u = (x - 12) / (4 + (y - 21) * 0.25);
    if (y >= 36) return DRESS[3];
    if (u > 0.75) return DRESS[2];
    const f = ((u + 1) * 3.5) % 1;
    return y > 24 && f < 0.24 ? DRESS[2] : u < -0.35 && f < 0.6 ? DRESS[0] : DRESS[1];
  }, 'outline');
}

function mannequin(broken: boolean): PixelGrid {
  const P = new Painter(24, 56);
  // 台(まるい鉄の板)
  paint(P, P.mask().ellipse(12, 53, 9, 2), (x, y) => (y < 53 ? (x < 11 ? METAL[2] : DARKM[1]) : DARKM[2]), 'outline');
  // 脚(ひざと足首にくびれ。右脚は少し奥で暗い)
  const leg = (x: number, back: boolean): void => {
    const m = P.mask().capsule([x, 36], [x, 43], 2, 1.5).union(P.mask().capsule([x, 43], [x + 0.2, 51], 1.6, 0.8)).union(box(P, x - 1, 51, 4, 2));
    paint(P, m, (px) => (back ? (px < x ? MANNE[1] : MANNE[2]) : px < x ? MANNE[0] : px === x ? MANNE[1] : MANNE[2]), 'outline');
    P.rect(x - 1, 43, 3, 1, MANNE[2]);
  };
  leg(14, true); leg(9, false);
  if (!broken) {
    manneSkirt(P);
    // 奥の腕は腰に当てる
    P.fill(P.mask().capsule([17, 14], [20, 20], 1.4, 1.2).union(P.mask().capsule([20, 20], [16.5, 23], 1.2, 1)), [MANNE[1], MANNE[1], MANNE[2]], { sep: 'outline', hi: 0.2, lo: 0.6 });
    // 胸から腰(くびれ)
    paint(P, P.mask().poly([[7, 12], [18, 12], [17, 17], [15.5, 21], [9, 21], [7, 16]]), (x, y) => (y < 14 && x > 9 && x < 15 ? MANNE[1] : x + y * 0.4 > 21.5 ? DRESS[2] : x + y * 0.3 < 13 ? DRESS[0] : DRESS[1]), 'outline');
    P.rect(9, 20, 7, 2, WHITE).rect(13, 20, 3, 2, MANNE[2]);
    // 手前の腕はまっすぐ下ろす(ひじの継ぎ目)
    P.fill(P.mask().capsule([6.5, 14], [5, 22], 1.6, 1.3).union(P.mask().capsule([5, 23], [5.4, 30], 1.3, 0.9)), MANNE, { sep: 'outline', hi: 0.42, lo: 0.7 });
    P.rect(4, 22, 3, 1, MANNE[2]);
    // 首と頭(顔のない卵の形。左上につやの光)
    paint(P, box(P, 11, 9, 3, 4), (x) => (x === 11 ? MANNE[1] : MANNE[2]), 'outline');
    paint(P, P.mask().ellipse(12, 5, 3.8, 4.6), (x, y) => { const k = (x - 12) * 0.8 + (y - 5) * 0.6; return k < -1 ? MANNE[0] : k > 1.8 ? MANNE[2] : MANNE[1]; }, 'outline');
    P.px(10, 3, WHITE).px(14, 5, MANNE[2]).px(14, 6, MANNE[2]);
    P.outline();
    return P.g;
  }
  // 腰で折れて、上半身が左へさかさまに垂れる。頭と片腕は床に落ちた
  paint(P, P.mask().poly([[8, 28], [16, 26], [20, 39], [5, 39]]), (x, y) => (y > 37 ? DRESS[3] : (x + (y >> 2)) % 5 === 0 ? DRESS[2] : x < 9 ? DRESS[0] : x > 16 ? DRESS[2] : DRESS[1]), 'outline');
  // 折れた断面(白いぎざぎざ)
  sprite(P, 10, 23, ['.w..w', 'wwgwg', 'wggwg'], { w: WHITE, g: MANNE[2] });
  const torso = P.mask().poly([[8, 25], [12, 29], [8, 38], [2, 43], [0, 38], [3, 30]]);
  paint(P, torso, (x, y) => (x + y * 0.2 < 9 ? DRESS[0] : x + y * 0.2 > 14 ? DRESS[2] : DRESS[1]), 'outline');
  P.line([5, 28], [10, 32], WHITE);
  P.fill(P.mask().capsule([8, 39], [9, 47], 1.4, 1), MANNE, { sep: 'outline', hi: 0.4, lo: 0.7 });
  paint(P, box(P, 1, 43, 3, 2), MANNE[2], 'outline');
  paint(P, P.mask().ellipse(4, 51, 4, 3.6), (x, y) => { const k = (x - 4) * 0.6 + (y - 51) * 0.8; return k < -0.8 ? MANNE[0] : k > 1.6 ? MANNE[2] : MANNE[1]; }, 'outline');
  P.line([5, 48], [4, 51], MANNE[2]).line([4, 51], [6, 53], MANNE[2]);
  P.fill(P.mask().capsule([15, 53.5], [22, 52], 1.3, 1), MANNE, { sep: 'outline', hi: 0.4, lo: 0.7 });
  P.outline();
  return P.g;
}

// ---------------------------------------------------------------------
// ショーケース 32×32(ガラスの箱に、金の腕時計と指輪)
// ---------------------------------------------------------------------
const WOOD: Ramp4 = [md(6, 4, 2), md(4, 2, 1), md(3, 1, 1), md(2, 1, 1)];
const GOLDR: Ramp = [md(7, 7, 3), md(7, 5, 1), md(5, 3, 0)];
const VELVET = DRESS[2], VELVET_D = DRESS[3];

function showcase(broken: boolean): PixelGrid {
  const P = new Painter(32, 32);
  // 木の台:天板に光、へこんだ板が2枚(左上のふちは影、右下のふちは光)、金の線
  paint(P, box(P, 2, 18, 28, 13), (x, y) => (y === 18 ? WOOD[0] : x === 2 ? WOOD[0] : x > 27 ? WOOD[2] : y > 28 ? WOOD[3] : WOOD[1]));
  P.rect(2, 19, 28, 1, WOOD[3]);
  for (const px of [5, 17]) {
    P.rect(px, 21, 10, 6, WOOD[2]).rect(px + 1, 22, 9, 5, WOOD[1]).rect(px, 27, 11, 1, WOOD[0]).rect(px + 10, 21, 1, 7, WOOD[0]);
    P.rect(px + 2, 23, 5, 1, WOOD[0]).rect(px + 4, 25, 4, 1, WOOD[2]);
  }
  P.rect(15, 23, 2, 1, GOLDR[1]).px(15, 24, GOLDR[2]);
  // 金のわくと、中の紺のビロード
  P.rect(2, 16, 28, 2, GOLDR[1]).rect(2, 16, 16, 1, GOLDR[0]).rect(2, 17, 28, 1, GOLDR[2]);
  if (!broken) {
    // ガラスの箱:上の面が明るく見え、奥は紺のかげ、左にななめの映りこみ
    paint(P, box(P, 3, 3, 26, 13), (x, y) => (y < 6 ? GLASS[0] : y === 6 ? GLASS[1] : y > 12 ? VELVET : x === 3 || x === 28 ? GLASS[0] : VELVET_D), 'outline');
    P.rect(3, 13, 26, 1, GLASS[2]).rect(4, 4, 24, 1, WHITE).rect(16, 4, 10, 1, GLASS[1]);
    // 腕時計(白い枕にのせて)、首かざりの台、指輪
    sprite(P, 13, 9, ['.ggg.', 'gwwwg', 'gwowg', '.ggg.', 'pdddp'], { g: GOLDR[1], w: WHITE, o: OUTLINE, d: GOLDR[2], p: GLASS[0] });
    sprite(P, 21, 9, ['..r..', '.grg.', 'g...g', '.ggg.'], { g: GOLDR[0], r: CAPS[2] });
    sprite(P, 6, 11, ['pgp', 'ppp'], { p: GLASS[0], g: GOLDR[0] });
    for (let i = 0; i < 6; i++) P.px(11 - i, 7 + i, GLASS[1]).px(12 - i, 7 + i, GLASS[1]);
    P.px(10, 7, WHITE).px(9, 8, WHITE).px(27, 8, GLASS[0]).px(26, 9, GLASS[1]).px(27, 9, GLASS[1]);
  } else {
    // ガラスがこなごなに割れ、わくのふちにとげだけ残る。宝石は外へこぼれ、台は割れて傾く
    P.rect(3, 13, 26, 3, VELVET).rect(3, 13, 26, 1, VELVET_D);
    for (const sh of [[[3, 15], [3, 3], [5, 6], [6, 11], [11, 15]], [[29, 15], [29, 10], [27, 13], [22, 15]], [[13, 15], [16, 12], [18, 15]]] as Pt[][]) {
      const m = P.mask().poly(sh);
      paint(P, m, GLASS[1], 'outline');
      edgeLight(P, m, WHITE, GLASS[2]);
    }
    paint(P, P.mask().poly([[17, 20], [24, 19], [21, 23], [25, 26], [19, 31], [14, 31], [18, 26], [14, 23]]), OUTLINE);
    P.line([14, 23], [18, 26], WOOD[0]).line([24, 20], [21, 23], WOOD[0]).line([25, 26], [20, 30], WOOD[0]);
    P.line([5, 20], [10, 26], WOOD[3]).line([10, 26], [8, 30], WOOD[3]);
    sprite(P, 20, 27, ['.ggg..', 'ggwwgg', '.gdd..'], { g: GOLDR[1], w: WHITE, d: GOLDR[2] });
    sprite(P, 9, 28, ['.r.', 'g.g', '.g.'], { g: GOLDR[0], r: CAPS[2] });
    chips(P, [[0, 30], [4, 29], [28, 30], [15, 30]], WHITE, GLASS[1]);
  }
  P.outline();
  return P.g;
}

// ---------------------------------------------------------------------
// 噴水 64×40(まるい水盤と、まん中の柱から上がる水)
// ---------------------------------------------------------------------
const STONE: Ramp4 = [md(7, 7, 7), md(6, 6, 6), md(4, 4, 5), md(3, 3, 4)];
const STONE_M = md(5, 5, 5);
/** 水:しぶき、明るい、ふつう、深い */
const WATER: Ramp4 = [md(7, 7, 7), md(5, 7, 7), md(3, 5, 7), md(2, 3, 6)];

/** 石の丸い台や柱の、横の丸みにそった色。u は左の端 -1〜右の端 1 */
const stone = (u: number): string => (u < -0.8 ? STONE_M : u < -0.35 ? STONE[1] : u < 0.25 ? STONE_M : u < 0.75 ? STONE[2] : STONE[3]);

function fountain(broken: boolean): PixelGrid {
  const P = new Painter(64, 40);
  const cx = 32;
  // 水盤の外の面(手前の丸い壁)。石の継ぎ目と、下の台
  const wall = P.mask().ellipse(cx, 32, 30, 7).intersect(box(P, 0, 30, 64, 10)).union(box(P, 2, 28, 61, 4));
  disc(P, wall, cx, (u, y) => (y > 36 ? STONE[3] : stone(u)), 'none');
  for (const x of [8, 17, 27, 38, 48, 56]) {
    const u = (x - cx) / 30;
    P.line([x, 32], [x + u * 2 * -1, Math.min(38, 31 + Math.sqrt(1 - u * u) * 7)], STONE[3]);
  }
  // 水盤のふち(上の面)と、中の水
  disc(P, P.mask().ellipse(cx, 27.5, 31, 6), cx, (u, y) => (y > 31 ? (u < 0.3 ? STONE[1] : STONE_M) : u < 0.1 ? STONE[0] : u < 0.6 ? STONE[1] : STONE_M));
  const pool = P.mask().ellipse(cx, 27.5, 26.5, 4.2);
  if (!broken) {
    paint(P, pool, (x, y) => (y < 25 ? WATER[3] : (x - cx) * 0.12 + y > 30.5 ? WATER[3] : WATER[2]), 'outline');
    // 波紋(水の落ちる所を中心にした輪)と光
    for (const [x, y, w] of [[10, 28, 6], [15, 30, 8], [24, 29, 5], [40, 30, 9], [48, 28, 6], [37, 28, 4], [28, 31, 8]] as const) P.rect(x, y, w, 1, WATER[1]);
    // 柱(くびれのある石)と、上の皿
    disc(P, P.mask().poly([[27, 28], [29, 24], [29.5, 17], [28, 14], [37, 14], [35.5, 17], [35.5, 24], [38, 28]]), cx, stone);
    P.rect(29, 24, 7, 1, STONE[3]).rect(28, 25, 9, 1, STONE[1]);
    disc(P, P.mask().ellipse(cx, 11.5, 11, 3.4).intersect(box(P, 0, 11, 64, 8)), cx, stone);
    paint(P, P.mask().ellipse(cx, 11, 11, 1.6), (x, y) => (y < 11 ? STONE[0] : x < 28 ? STONE[0] : WATER[1]), 'outline');
    P.rect(23, 11, 19, 1, WATER[1]).rect(28, 11, 9, 1, WATER[0]);
    // 皿のふちから落ちる水のまく
    for (const s of [-1, 1]) for (const [d, y0, y1] of [[11, 12, 26], [12, 13, 27], [9, 14, 27], [13, 15, 24]] as const) {
      const x = cx + s * d;
      for (let y = y0; y <= y1; y++) if ((y * 3 + d * 5) % 7 > 1) P.px(x + (y > 19 ? s : 0), y, d === 11 ? WATER[1] : d === 12 ? WATER[2] : (y + d) % 3 ? WATER[2] : WATER[0]);
    }
    // 上がる水の柱と、左右へ開いて落ちる水すじ
    for (let y = 2; y <= 10; y++) P.rect(31, y, 3, 1, WATER[1]).px(32, y, WATER[0]).px(33, y, WATER[2]);
    P.rect(30, 9, 5, 2, WATER[0]).rect(31, 0, 3, 2, WATER[0]).px(30, 1, WATER[1]).px(34, 1, WATER[2]);
    for (const s of [-1, 1]) for (let i = 1; i <= 26; i++) {
      const t = i / 26, x = cx + s * (1 + t * 19), y = 1 + t * t * 25 - Math.sin(t * Math.PI) * 1.5;
      P.px(x, y, i % 5 === 0 ? WATER[0] : WATER[1]).px(x, y + 1, i % 5 === 0 ? WATER[1] : WATER[2]);
    }
    // 落ちた所の白い泡
    for (const s of [-1, 1]) for (const [d, y] of [[11, 27], [13, 28], [20, 26], [21, 27], [18, 27]] as const) P.rect(cx + s * d - 1, y, 3, 1, WATER[0]);
    P.outline();
    return P.g;
  }
  // 水がぬけて底が見え、残った水たまりだけになる
  paint(P, pool, (_x, y) => (y < 25 ? OUTLINE : STONE[3]), 'outline');
  paint(P, P.mask().ellipse(23, 29, 13, 1.8), WATER[2]);
  P.rect(14, 29, 8, 1, WATER[1]);
  // 折れて残った柱の根元から、水が勢いよくふき出す
  for (const s of [-1, 1]) for (let i = 0; i <= 18; i++) {
    const t = i / 18, x = 27 + s * t * 11, y = 6 + t * t * 20 - Math.sin(t * Math.PI) * 2;
    P.px(x, y, i % 4 ? WATER[1] : WATER[0]).px(x, y + 1, WATER[2]);
  }
  for (let y = 4; y < 19; y++) P.rect(26, y, 3, 1, y % 4 ? WATER[1] : WATER[0]).px(28, y, WATER[2]);
  P.rect(25, 3, 5, 2, WATER[0]).px(27, 1, WATER[1]).px(23, 5, WATER[0]).px(31, 4, WATER[1]).px(33, 8, WATER[0]);
  disc(P, P.mask().poly([[22, 28], [24, 24], [24, 19], [26, 21], [28, 18], [30, 21], [31, 24], [33, 28]]), 27, stone);
  // 倒れた柱と皿(水盤のふちに引っかかる)
  paint(P, P.mask().poly([[36, 26], [34, 21], [46, 15], [49, 20]]), (x, y) => { const k = y - 21 + (x - 36) * 0.52; return k < 1 ? STONE[0] : k < 3 ? STONE[1] : k < 5 ? STONE_M : STONE[2]; }, 'outline');
  paint(P, P.mask().ellipse(51, 19, 4, 10), (x, y) => (x < 49 ? STONE[0] : y > 24 ? STONE[2] : x < 51 ? STONE[1] : STONE_M), 'outline');
  paint(P, P.mask().ellipse(52, 19, 2, 7), (x) => (x < 52 ? STONE[3] : STONE[2]));
  // 割れた水盤:V字に欠けた手前の壁から水が流れ出す
  const gap = P.mask().poly([[12, 28], [22, 29], [20, 34], [21, 39], [12, 39], [14, 34]]);
  paint(P, gap, (x) => (x < 14 ? WATER[1] : x < 16 ? WATER[0] : x < 19 ? WATER[2] : WATER[3]), 'outline');
  P.line([42, 31], [45, 34], STONE[3]).line([45, 34], [42, 38], STONE[3]).line([45, 34], [50, 36], STONE[3]);
  paint(P, P.mask().ellipse(13, 38, 13, 1.6), (x, y) => (y < 38 ? WATER[1] : x % 7 < 2 ? WATER[0] : WATER[2]));
  sprite(P, 55, 35, ['.ab.', 'abbc', 'bbcc'], { a: STONE[0], b: STONE_M, c: STONE[2] });
  sprite(P, 34, 37, ['ab.', 'bbc'], { a: STONE[0], b: STONE_M, c: STONE[2] });
  P.outline();
  return P.g;
}

// ---------------------------------------------------------------------
// エスカレーター 96×64(左下から右上へ上がる。横から見た形)
// ---------------------------------------------------------------------
/** 黒いゴムの手すり、銀の板、段 */
const RUBBER: Ramp = [md(3, 3, 4), md(2, 2, 3), md(1, 1, 2)];
const SIDE = [md(7, 7, 7), md(6, 6, 7), md(4, 4, 5), md(3, 3, 4)] as const;
const EGLASS: Ramp4 = [md(6, 7, 7), md(4, 6, 7), md(3, 5, 6), md(2, 3, 5)];
const COMB = md(7, 6, 1);

/** 段の線の高さ。下と上は平らで、あいだはななめ */
const stepY = (x: number): number => Math.round(57 - (x < 20 ? 0 : x > 77 ? 38 : (x - 20) * (38 / 57)));

function escalatorArt(): PixelGrid {
  const P = new Painter(96, 64);
  // 横の板(銀)。下の線は、ななめの所だけ厚みがある
  const side = P.mask();
  for (let x = 0; x < 96; x++) for (let y = stepY(x); y <= Math.min(62, stepY(Math.max(0, x - 6)) + 13); y++) side.set(x, y);
  const depth = (x: number, y: number): number => y - stepY(x);
  paint(P, side, (x, y) => {
    const d = depth(x, y);
    if (d <= 2) return d === 1 ? SIDE[0] : SIDE[1];
    if (d === 3) return SIDE[3];
    if (!side.has(x, y + 1) || !side.has(x, y + 2)) return SIDE[3];
    // みがいた鉄板:ななめの光の帯
    const k = (x * 0.8 + y) % 46;
    return k > 8 && k < 15 ? SIDE[1] : k > 17 && k < 19 ? SIDE[1] : d < 9 ? SIDE[2] : SIDE[2];
  });
  // 板の継ぎ目(右に光)
  for (const x of [16, 34, 52, 70, 86]) for (let y = stepY(x) + 4; side.has(x, y + 1); y++) P.px(x, y, SIDE[3]).px(x + 1, y, SIDE[1]);
  // ガラスの向こうに見える段(ぎざぎざ。角に黄色い線)
  const H = 15;
  const glass = P.mask();
  for (let x = 5; x <= 91; x++) for (let y = stepY(x) - H; y < stepY(x); y++) glass.set(x, y);
  paint(P, glass, (x, y) => (depth(x, y) > -4 ? EGLASS[3] : EGLASS[2]), 'outline');
  for (let x = 18; x < 80; x += 6) {
    const y = stepY(x + 3) - 3;
    P.rect(x, y, 6, 4, RUBBER[1]).rect(x, y, 6, 1, SIDE[2]).rect(x, y, 1, 4, RUBBER[2]).px(x, y, COMB).px(x + 1, y, COMB);
  }
  for (let x = 5; x <= 91; x++) P.px(x, stepY(x), SIDE[0]);
  // ガラスの継ぎ目と金具、ななめの映りこみ
  for (const x of [20, 38, 56, 74]) {
    for (let y = stepY(x) - H; y < stepY(x); y++) P.px(x, y, EGLASS[3]).px(x + 1, y, EGLASS[1]);
    P.rect(x - 1, stepY(x) - 2, 4, 2, SIDE[1]).rect(x - 1, stepY(x) - 1, 4, 1, SIDE[3]);
  }
  glass.each((x, y) => {
    const k = (x + (y - stepY(x)) * 0.55 + 200) % 18, d = depth(x, y);
    if (d < -4 && P.g.get(x, y) === EGLASS[2]) {
      if (k > 3 && k < 7) P.px(x, y, EGLASS[1]);
      else if (k >= 8 && k < 9.2) P.px(x, y, EGLASS[1]);
      if (k > 3 && k < 4.6 && d < -9) P.px(x, y, EGLASS[0]);
    }
  });
  return P.g;
}

/** 黒いゴムの手すり(厚さ3。上に光)。x0 から x1 まで */
function handrail(P: Painter, x0: number, x1: number, y: (x: number) => number): void {
  const m = P.mask();
  for (let x = x0; x <= x1; x++) for (let k = 0; k < 3; k++) m.set(x, y(x) + k);
  paint(P, m, (x, yy) => RUBBER[yy - Math.round(y(x))] ?? RUBBER[2], 'outline');
}

function escalator(broken: boolean): PixelGrid {
  const P = new Painter(96, 64);
  const railY = (x: number): number => stepY(x) - 18;
  /** 乗り口の、まるく折り返す手すりの先 */
  const loop = (x: number, y: number, s: number): void => {
    const m = P.mask().ellipse(x, y + 5, 4, 6).subtract(P.mask().ellipse(x + s, y + 5, 2, 3.4)).subtract(box(P, s > 0 ? x + 2 : x - 6, y - 2, 5, 16));
    paint(P, m, (px, py) => (py < y + 2 ? RUBBER[0] : px < x - 2 ? RUBBER[1] : RUBBER[2]), 'outline');
  };
  /** 乗り口と降り口の床の板(すべり止めの線) */
  const plate = (x: number, y: number): void => {
    paint(P, box(P, x, y, 14, 4), (px, py) => (py === y ? SIDE[0] : py === y + 1 ? (px % 2 ? SIDE[1] : SIDE[2]) : py === y + 2 ? SIDE[2] : SIDE[3]), 'outline');
  };
  if (!broken) {
    P.blit(escalatorArt(), 0, 0);
    handrail(P, 5, 90, railY);
    loop(5, railY(5), 1); loop(90, railY(90), -1);
    plate(0, 58); plate(82, 20);
    P.outline();
    return P.g;
  }
  // 真ん中が折れて下へたわみ、ガラスは両はしだけ残り、手すりが切れてはね上がる
  const sag = (x: number): number => Math.round(15 * tent(x, 50, 26));
  const art = escalatorArt();
  const g = warp(art, (x, y) => [x, y - sag(x)]);
  for (let x = 0; x < 96; x++) for (let y = 0; y < 64; y++) {
    const c = g.get(x, y), d = y - sag(x) - stepY(x);
    if (!c || y > 62) continue;
    // 残るガラス:左の端と右の端。割れ口はぎざぎざ
    const jag = [0, 2, 4, 6, 4, 2, 1, 3, 5, 3, 1][(d + 33) % 11];
    if (d < -3 && x > 21 + jag && x < 80 - jag) continue;
    // 割れた所には段の金具だけが残る。いくつかは抜け落ちた
    if (d < 0 && d >= -3 && x > 27 && x < 74 && ((x >= 30 && x < 36) || (x >= 54 && x < 60) || (c !== RUBBER[1] && c !== RUBBER[2] && c !== SIDE[2] && c !== COMB))) continue;
    P.px(x, y, c);
  }
  // 割れ口に白い光
  for (let y = 0; y < 64; y++) for (let x = 20; x < 82; x++) {
    const c = P.g.get(x, y);
    if (c !== EGLASS[1] && c !== EGLASS[2]) continue;
    if (!P.g.get(x + 1, y) || !P.g.get(x - 1, y)) P.px(x, y, WHITE);
  }
  // 折れた所の裂け目(中の黒い機械と歯車)
  const cy = stepY(50) + 15;
  paint(P, P.mask().poly([[44, cy - 1], [50, cy + 3], [56, cy - 5], [54, cy + 4], [58, cy + 8], [47, cy + 9], [48, cy + 5]]), OUTLINE, 'outline');
  P.rect(50, cy + 4, 3, 3, SIDE[3]).px(51, cy + 5, COMB).line([45, cy], [49, cy + 5], SIDE[1]);
  // 切れた手すり:左は前へ垂れ、右はくるりとはね上がる
  handrail(P, 5, 34, (x) => railY(x) + (x > 24 ? Math.round((x - 24) ** 2 * 0.12) : 0));
  handrail(P, 66, 90, (x) => railY(x) - (x < 74 ? Math.round((74 - x) * 0.6) : 0) + (x < 69 ? Math.round((69 - x) * 1.4) : 0));
  loop(5, railY(5), 1); loop(90, railY(90), -1);
  plate(0, 58); plate(82, 20);
  // 床に落ちた段とガラス
  sprite(P, 24, 59, ['.yyaaaa', '.bbbbbc', 'bbbbbcc'], { y: COMB, a: SIDE[2], b: RUBBER[1], c: RUBBER[2] });
  sprite(P, 66, 57, ['yaab.', 'bbbcc', '.bbcc'], { y: COMB, a: SIDE[2], b: RUBBER[1], c: RUBBER[2] });
  sprite(P, 76, 60, ['..w.', '.wgg', 'wggd'], { w: WHITE, g: EGLASS[1], d: EGLASS[2] });
  chips(P, [[38, 62], [60, 62], [84, 62], [88, 61]], WHITE, EGLASS[1]);
  P.outline();
  return P.g;
}

export function buildProps3(): Record<string, PixelGrid[][]> {
  const four = (f: (s: 0 | 1 | 2 | 3) => PixelGrid): PixelGrid[][] => [[f(0), f(1), f(2), f(3)]];
  return {
    prop_ufo: four(ufo),
    prop_mothership: four(mothership),
    prop_gacha: [[gacha(false), gacha(true)]],
    prop_mannequin: [[mannequin(false), mannequin(true)]],
    prop_showcase: [[showcase(false), showcase(true)]],
    prop_fountain: [[fountain(false), fountain(true)]],
    prop_escalator: [[escalator(false), escalator(true)]]
  };
}
