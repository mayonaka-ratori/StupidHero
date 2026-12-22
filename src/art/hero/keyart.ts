// タイトルの大きな絵:ヒーローの決めポーズを、ふつうのコマの2倍の細かさで描く(128×128ドット、4コマ)。
// ゲームの中では等倍で出す(2倍に引きのばさない)ので、背景と同じ大きさのドットになる。
// 頭と手は手で打った表、体は128ドットの格子の位置で書いた図形。塗りと重ね方の道具は rig.ts と同じ。
// 顔は会話のカットイン(faces.ts)と同じ人に見えるように、髪の房、マスクの形、まゆ、目、口をそろえてある。
import { PixelGrid } from '../lib';
import { BLUE, HAIR4, HERO_KEYS, RED, SKIN, WHITE } from './palette';
import { clean, composite, limb, path, ribbon, seal, type Prof, type V } from './rig';
import { poly, type Pt } from './shapes';
import { stamp } from './sprite';

/** 頭(右向き、ふちなし。ふちは重ねるときに付ける)。文字は palette.ts の HERO_KEYS */
const KEY_HEAD: readonly string[] = [
  '............111111................',
  '.......1111111221111..............',
  '.....11111111111112222............',
  '....1111111111111112222...........',
  '...12221111113111111112222........',
  '..3331111131HHH131HH1111112222....',
  '..33H111311HHH1131HHH1131112222...',
  '..3HHH13H11HHHH113HHH1311113222...',
  '.33HHH13H223HHH1113HH131111232....',
  '.31HHH1332223HHH11131H111123332...',
  '.31HHH131oooooo1111131122123232...',
  '.31HHHooooa2222222221ooooo22232...',
  '.31HH123122aaa22222222ooooo2232...',
  '.31HH123222aaa22aaa222B22222322...',
  '.31111232LLLLLaaa22LLBBB12BN322...',
  '.3111122oooooooBB2BBoooooooN3222..',
  '.311112ooooooooBBBBBoooooooN3222..',
  '.221112BoowwowooBBBBowwowooBN32222',
  '.221112BBowwowoBBBBBowwowoBBN.3222',
  '..22122BBowwoBBBBBNNowwoBBNN...22.',
  '..22122BBBwLLLBBBNNNNwLLLNNN......',
  '..32222NBBBBBBBNNaaaaNNNNNN.......',
  '...2222NNNNNNNNaaaaaaabNNaa.......',
  '...3222bNNNNNNaaaaaaaacaaaa.......',
  '....322bbaaoooooooooooaaaa........',
  '.....22bbaaowwwwwwwwwoaaa.........',
  '......cbbbaaowwwwwwwooaa..........',
  '.......cbbbaaodRRRdoaaa...........',
  '........ccbbbaaooooaaa............',
  '..........ccbbbbaaaa..............'
];
/** 頭の左上の位置 */
const HEAD_AT = { x: 45, y: 7 };

/** 前を指さす手。上から、立てた親指、人さし指、にぎった3本の指 */
const POINT_HAND: readonly string[] = [
  '....RRRR............',
  '...RRRRRR...........',
  '..RRRRrrrRRRRRRRRR..',
  '.RRRrrrrRRRRRRRRRRR.',
  'RRRrrrrrrrrrrrrrrrr.',
  'RRrrrddddddddddddd..',
  'RrrrdRRrdRRrdRr.....',
  'rrrrdRrrdRrrdrr.....',
  'rrrrdrrrdrrrdrd.....',
  '.ddrrdrrddrddd......',
  '...ddddddddd........'
];
/** 腰に当てた手(奥の手)。手の甲と、にぎった指 */
const HIP_HAND: readonly string[] = [
  '...rrrr..',
  '..rRRrrr.',
  '.rRrrrrrd',
  'rRrrdrrdd',
  'rrrdrrddd',
  '.drrddrd.',
  '..dddd...'
];
/** 胸の星 */
const STAR: readonly string[] = [
  '....H....',
  '....1....',
  '...H12...',
  'HHHH11112',
  '.1HH1112.',
  '..H1112..',
  '..11112..',
  '.112.122.',
  '.12...22.'
];
/** マントの留め金 */
const PIN: readonly string[] = ['.11.', '1H12', '1122', '.22.'];
/** 髪ゴム */
const TIE: readonly string[] = ['.RRr.', 'RRrrd', 'Rrrrd', 'rrrdd', '.rdd.'];

const [L, B, N] = BLUE;
const [R, r, d] = RED;

/** なめらかな閉じた形の点を作る(与えた点を通る曲線) */
function curve(pts: readonly Pt[]): Pt[] {
  const out: Pt[] = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [pts[(i + n - 1) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]];
    for (let k = 0; k < 6; k++) {
      const t = k / 6;
      const at = (a: number, b: number, c: number, e: number): number =>
        0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t * t * t);
      out.push([at(p0[0], p1[0], p2[0], p3[0]), at(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  return out;
}

/** すでに塗った所の上だけに、形 pts を色 c で塗る(光や影、布のしわ) */
function tint(g: PixelGrid, pts: readonly Pt[], c: string): void {
  const m = new PixelGrid(g.w, g.h);
  poly(m, pts, c);
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (m.cells[y][x] && g.cells[y][x]) g.cells[y][x] = c;
}

/** 金の色。s は光の当たり方(-1〜1) */
const gold = (s: number): string => HAIR4[s > 0.45 ? 0 : s > -0.15 ? 1 : s > -0.65 ? 2 : 3];

/** マント:左後ろへ大きくなびく。ひだの山は明るく、谷は裏地のように暗い */
function drawCape(g: PixelGrid, ph: number): void {
  const n = 170;
  const angle = (t: number): number => -48 - 5 * t + (4 + 14 * t) * Math.sin(t * 4.4 - ph);
  ribbon(g, n, path({ x: 51, y: 44 }, n, 44 / n, angle), (t) => 5 + 13.5 * t ** 0.7, (t, u) => {
    const h = u * 6.2 + 1.2 * Math.sin(u * 2.1 + 0.8) + 0.5 * Math.sin(ph + t * 2);
    if (t > 0.94 + 0.055 * Math.cos(h + 0.6)) return null;
    const deep = Math.min(1, t * 2.6);
    const slope = Math.sin(h) * deep + 0.22 * Math.sin(h * 2.6 + 1.4) * deep;
    if (u > 0.84 || slope < -0.5) return d;
    // ひだの山のいちばん高い所は、すそへ向かって細くなる光
    return slope > 0.62 - 0.12 * Math.sin(t * 5 - ph) ? R : r;
  });
}

/** ポニーテール:髪ゴムで細く、まん中がふくらみ、先は2つに分かれてはねる */
function drawTail(g: PixelGrid, ph: number): void {
  const base: V = { x: 47.5, y: 14.5 };
  const lock = (len: number, w: number, turn: number, under: boolean): void => {
    const n = Math.ceil(len / 0.35);
    const angle = (t: number): number => -106 + turn * t + (3 + 13 * t) * Math.sin(t * 4.6 - ph + 0.6);
    const half = (t: number): number => w * (t < 0.36 ? 0.42 + 0.58 * Math.sin((t / 0.36) * Math.PI / 2) : Math.max(0.05, 1 - ((t - 0.36) / 0.64) ** 1.7));
    ribbon(g, n, path(base, n, len / n, angle), half, (t, u) => {
      // u は下側が+。上側に光、下側に影
      if (under) return HAIR4[3];
      if (u > 0.72) return HAIR4[3];
      if (Math.abs(u - 0.3 - 0.12 * Math.sin(t * 9)) < 0.1 && t > 0.2) return HAIR4[2];
      if (Math.abs(u + 0.18 - 0.1 * Math.sin(t * 7 + 1)) < 0.08 && t > 0.42) return HAIR4[2];
      if (u > 0.42) return HAIR4[2];
      if (u > -0.72 && u < 0.1 && t > 0.1 && t < 0.5 - 0.18 * Math.abs(u + 0.3)) return HAIR4[0];
      return HAIR4[1];
    });
  };
  lock(31, 6.2, 92, true);
  lock(39, 7.2, 66, false);
}

// 太さの表は [骨の上の位置、後ろ側、前側](rig.ts の limb と同じ)
const UPPER: Prof = [[-0.32, 1.5, 1.5], [-0.23, 3.2, 3.2], [-0.08, 4.4, 4.5], [0.12, 4.7, 4.8], [0.4, 4.1, 4.4], [0.75, 3.4, 3.8], [1, 3.3, 3.3], [1.12, 2.5, 2.3]];
const FORE: Prof = [[-0.12, 2.3, 2.3], [0, 3.3, 3.3], [0.3, 4.0, 3.7], [0.7, 3.4, 3.2], [1, 3.0, 3.0]];
const CUFF: Prof = [[0.62, 5.0, 4.8], [0.98, 3.8, 3.8]];
const THIGH: Prof = [[-0.1, 6.2, 6.4], [0.1, 6.7, 6.9], [0.45, 6.0, 6.5], [0.8, 4.6, 5.2], [1, 4.4, 5.0], [1.06, 4.0, 4.6]];
const BOOT: Prof = [[-0.03, 5.4, 5.4], [0.12, 5.9, 5.4], [0.32, 6.7, 5.2], [0.55, 6.1, 4.7], [0.8, 4.6, 4.2], [1, 4.6, 4.5], [1.16, 4.8, 4.8]];
const FOLD: Prof = [[-0.2, 6.6, 6.6], [0.14, 6.4, 6.4]];

const sleeve = (hi: number, lo: number) => (_t: number, _v: number, s: number): string => (s > hi ? L : s < lo ? N : B);

/** 奥の腕:ひじを前へ張り、手は腰。hand は胴に重ねる手だけを描く */
const FAR = { sh: { x: 75.5, y: 45.5 }, el: { x: 91, y: 54 }, wr: { x: 79.5, y: 62.5 } };
function drawFarArm(g: PixelGrid): void {
  limb(g, FAR.sh, FAR.el, UPPER, sleeve(0.62, -0.3));
  limb(g, FAR.el, FAR.wr, FORE, (_t, v) => (v < -0.1 ? N : B));
  // ひじの内側のしわ
  tint(g, [[84, 54], [88, 52], [89, 54], [86, 57]], N);
}

/** 脚。near は手前(左の脚、足先は左)、そうでなければ奥(右の脚、足先は右) */
function drawLeg(g: PixelGrid, near: boolean): void {
  const hip = near ? { x: 57.5, y: 71 } : { x: 70.5, y: 71 };
  const knee = near ? { x: 48.5, y: 88.5 } : { x: 80.5, y: 88.5 };
  const ankle = near ? { x: 42.5, y: 109 } : { x: 88, y: 109 };
  const flip = near ? 1 : -1;
  limb(g, hip, knee, THIGH, (t, v, s) => {
    if (near) {
      // ももの光は、付け根からひざへ細くなる
      if (s > 0.3 + 0.35 * Math.abs(t - 0.4)) return L;
      return s < -0.42 + 0.2 * (1 - t) ? N : B;
    }
    return v > 0.1 + 0.25 * (1 - t) ? N : B;
  });
  // 筒と足先
  const foot: Pt[] = near
    ? [[38.5, 107], [35, 111], [29, 113], [25.5, 115], [25, 118], [48, 118], [48.5, 113], [47, 107]]
    : [[83.5, 107], [82, 113], [82.5, 118], [105, 118], [104.5, 115], [101, 113], [95.5, 111], [92, 107]];
  poly(g, foot, r);
  limb(g, knee, ankle, BOOT, (t, _v, s) => {
    if (near) return s > 0.26 + 0.5 * Math.abs(t - 0.36) ? R : s < -0.35 + 0.25 * Math.abs(t - 0.4) ? d : r;
    return s < -0.18 ? d : s > 0.62 && t < 0.75 ? R : r;
  });
  if (near) {
    tint(g, [[38, 109], [30, 113], [26, 115], [26, 116], [33, 115], [40, 112]], R); // 甲の光
    tint(g, [[44, 112], [48, 109], [49, 116], [45, 116]], d); // かかと
    tint(g, [[39, 110], [46, 108], [46, 109.2], [40, 111.2]], d); // 足首のしわ
    tint(g, [[41, 106], [47, 104.5], [47, 105.5], [42, 107]], d);
  } else {
    tint(g, [[91, 109], [97, 112], [103, 114], [103, 115.2], [96, 114], [90, 111.5]], R);
    tint(g, [[89, 107], [92, 107], [93, 109.5], [88, 111]], d);
    tint(g, [[84, 110.5], [90, 109], [90, 110], [85, 111.8]], d);
    tint(g, [[84, 106], [89, 104.5], [89, 105.5], [85, 107.2]], d);
  }
  // 靴底。土ふまずは少し浮かせる
  for (let x = 0; x < g.w; x++) {
    if (g.cells[117][x]) g.cells[117][x] = d;
    if (g.cells[116][x]) g.cells[116][x] = d;
  }
  const arch = near ? 41 : 88;
  for (let x = arch; x < arch + 3; x++) g.cells[117][x] = null;
  // 筒のつや(白)
  if (near) for (const [x, y] of [[42, 98], [42, 99], [42, 100], [41, 101], [41, 102], [40, 104]]) g.px(x, y, WHITE);
  else for (const [x, y] of [[80, 98], [81, 99], [81, 100]]) g.px(x, y, R);
  // 折り返しの落ち影と、金の折り返し(前が高い)
  limb(g, knee, ankle, [[0.1, 6, 6], [0.24, 6, 6]], (_t, _v, s, x, y) => (g.cells[y]?.[x] ? (s > 0.35 && near ? r : d) : null));
  limb(g, knee, ankle, FOLD, (t, v, s) => {
    const q = t + 0.09 * v * flip * -1;
    if (q < -0.12 || q > 0.11) return null;
    if (q > 0.05) return HAIR4[s > 0.3 && near ? 2 : 3];
    return near ? gold(s) : gold(s - 0.35);
  });
}

function drawTorso(g: PixelGrid): void {
  poly(g, curve([[58, 38], [51, 40.5], [49.5, 45], [51.5, 51], [55.5, 57], [56, 63], [73, 63], [73.5, 57], [77.5, 51], [78.5, 46], [77.5, 41.5], [70, 38]]), B);
  // 左上の光
  tint(g, [[50, 49], [57, 49], [57, 54], [58, 63], [54, 63], [52, 53]], L);
  // 胸の下と右の横腹の影
  tint(g, curve([[79, 45], [76, 51], [71, 56], [67, 57], [69, 59], [70, 64], [76, 64], [80, 52]]), N);
  // あごと、前にのばした腕の落ち影
  tint(g, [[56, 37], [80, 37], [80, 44], [54, 44]], N);
  tint(g, [[52, 46], [78, 45], [78, 50], [66, 51.5], [54, 51]], N);
}

/** スカートのひだの境目。[ベルトの所の x、すその x、すその y] */
const PLEATS: readonly (readonly [number, number, number])[] = [
  [54.5, 45.5, 73], [58.7, 54, 76], [63, 62.5, 74.5], [67, 70.5, 76], [71, 78.5, 74], [74.5, 84.5, 71.5]
];
function drawSkirt(g: PixelGrid): void {
  // 裏側(ひだのすき間にのぞく暗い所)
  poly(g, [[54, 62], [75, 62], [83.5, 71], [79, 73], [52, 73.5], [46.5, 72]], d);
  for (let i = 0; i < PLEATS.length - 1; i++) {
    const [x0, h0, y0] = PLEATS[i], [x1, h1, y1] = PLEATS[i + 1];
    const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
    /** ひだの中の横の位置 p(0〜1)から、ベルトの点とすその点 */
    const edge = (p: number): [Pt, Pt] => [[mix(x0, x1, p), 62], [mix(h0, h1, p), mix(y0, y1, p) - (p > 0.85 ? 1.6 : 0)]];
    const band = (p: number, q: number, c: string): void => { const [a, b] = edge(p), [e, f] = edge(q); poly(g, [a, e, f, b], c); };
    band(0, 1, r);
    if (i < 3) band(0.06, 0.44, R);
    else if (i === 3) band(0.08, 0.3, R);
    band(i < 3 ? 0.8 : 0.62, 1, d);
    if (i === 4) band(0.3, 1, d);
  }
  // ベルトのすぐ下の落ち影
  tint(g, [[53, 62], [76, 62], [76, 65], [53, 65]], d);
  // ベルト。まん中に丸いバックル
  poly(g, [[55, 59.5], [74, 59.5], [74.7, 63.5], [54, 63.5]], HAIR4[1]);
  tint(g, [[53, 59], [60, 59], [60, 61], [53, 61]], HAIR4[0]);
  tint(g, [[70, 59], [76, 59], [76, 64], [70, 64]], HAIR4[2]);
  tint(g, [[53, 63], [76, 63], [76, 64], [53, 64]], HAIR4[3]);
  stamp(g, ['.1HH1.', '1HH112', '1H1122', '111223', '.1223.'], HERO_KEYS, 62, 59);
}

/** 手前の腕:肩から前へまっすぐのばして、指をさす */
const NEAR = { sh: { x: 53, y: 45.5 }, el: { x: 67.5, y: 46 }, wr: { x: 81, y: 43 } };
function drawNearArm(g: PixelGrid): void {
  limb(g, NEAR.sh, NEAR.el, UPPER, (_t, _v, s) => (s > 0.15 ? L : s < -0.45 ? N : B));
  limb(g, NEAR.el, NEAR.wr, FORE, (t, _v, s) => (s > 0.15 + 0.3 * t ? L : s < -0.45 ? N : B));
  // ひじの下にたまる袖のしわ
  tint(g, [[66, 45.5], [67.2, 45.5], [69.5, 49.5], [67.5, 50]], N);
  limb(g, NEAR.el, NEAR.wr, CUFF, (t, _v, s) => (t > 0.88 ? HAIR4[s > 0 ? 1 : 3] : gold(s)));
  stamp(g, POINT_HAND, HERO_KEYS, 80, 36);
}

/** 肩にかけたマント。手前の肩の上から首の下へ回す */
function drawMantle(g: PixelGrid): void {
  poly(g, curve([[45.5, 45], [47, 40.5], [52, 37.5], [58, 37], [60.5, 39.5], [56, 41], [51, 42.5], [48.5, 46]]), r);
  tint(g, [[46, 43], [52, 37], [58, 36], [55, 39.5], [49, 42.5]], R);
}
function drawFarMantle(g: PixelGrid): void {
  poly(g, curve([[69, 38], [74, 37.5], [79.5, 39.5], [82, 44], [79.5, 46], [76, 42.5], [71, 41.5]]), r);
  tint(g, [[70, 42], [76, 41], [80, 45], [84, 45], [80, 48], [70, 44]], d);
}

/** 足の裏のふちのすぐ下の行(置くときは、ここを地面の高さに合わせる) */
export const KEY_FEET_Y = 119;

/** 1コマ。ph はマントとポニーテールの揺れの位相 */
function drawKey(ph: number): PixelGrid {
  const out = new PixelGrid(128, 128);
  const put = (draw: (g: PixelGrid) => void, after?: (g: PixelGrid) => void): void => {
    const g = new PixelGrid(128, 128);
    draw(g);
    clean(g);
    after?.(g);
    composite(out, g);
  };
  put((g) => drawCape(g, ph));
  put((g) => drawFarArm(g));
  put((g) => drawLeg(g, false));
  put((g) => drawLeg(g, true));
  put((g) => drawTail(g, ph));
  put((g) => drawTorso(g), (g) => stamp(g, STAR, HERO_KEYS, 61, 50));
  put((g) => drawSkirt(g));
  put((g) => limb(g, FAR.el, FAR.wr, [[0.58, 5.0, 5.0], [0.94, 4.2, 4.2]], (_t, v) => (v > 0.3 ? HAIR4[1] : v > -0.4 ? HAIR4[2] : HAIR4[3])),
    (g) => stamp(g, HIP_HAND, HERO_KEYS, 72, 60));
  // 首。あごの影になる
  put((g) => poly(g, [[57.5, 32], [67, 32], [68, 38], [64, 42.5], [57, 38]], SKIN[2]), (g) => tint(g, [[56, 37], [61, 37.5], [63, 41], [59, 40]], SKIN[1]));
  put((g) => drawFarMantle(g), (g) => stamp(g, PIN, HERO_KEYS, 70, 38));
  put(() => undefined, (g) => stamp(g, KEY_HEAD, HERO_KEYS, HEAD_AT.x, HEAD_AT.y));
  put(() => undefined, (g) => stamp(g, TIE, HERO_KEYS, 44, 12));
  put((g) => drawNearArm(g));
  put((g) => drawMantle(g), (g) => stamp(g, PIN, HERO_KEYS, 57, 37));
  seal(out, (x, y) => x >= HEAD_AT.x && x < HEAD_AT.x + 32 && y < HEAD_AT.y + 30);
  return out;
}

/** タイトルの大きな絵の4コマ */
export function buildKeyArt(): PixelGrid[] {
  return [0, 1, 2, 3].map((i) => drawKey((i * Math.PI) / 2));
}
