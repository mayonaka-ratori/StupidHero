// 人の形を、関節の位置(Pose)と見た目(Look)から描く仕組み。
// 64×64 のコマの中の座標で描く。右ななめ前向き。足の裏は y=59(コマの下から4ドット上の線の上)。
//
// 描き方の決まり:
// - 手前の肩は胴の左の端、奥の肩は右の端。胸と腹は腕のあいだに見える(服の前の合わせは胴の真ん中より少し右)
// - 胴は、首、肩、胸、腰のくびれ、腰まわり、すその幅を段ごとに決めて形を作る(Build)
// - ひじとひざは、手と足の位置から長さを一定にして決める(solve)。ポーズに書いたひじとひざは、曲がる向きの目安
// - 影は形に沿って3段。光は左上。手足は棒の断面、胴は胸と腰のふくらみで段の境目を決める
import { OUTLINE, PixelGrid } from '../lib';
import { Mask, Painter, type Pt, type Ramp, type Tone, add, mix, paintTones, sepLine } from './pix';
import { WHITE } from './palette';

export interface Arm {
  /** ひじ(曲がる向きの目安。長さは描くときにそろえる) */
  e: Pt;
  /** 手の真ん中 */
  h: Pt;
  /** 手を描かない(物で隠れるとき) */
  noHand?: boolean;
  /** 手の形。fist:にぎる、open:指を開く。省くと力を抜いた手 */
  hand?: 'fist' | 'open';
  /** 腕を長さ通りにしない(のびる腕のくずれ) */
  loose?: boolean;
}
export interface Leg {
  /** ひざ(曲がる向きの目安) */
  k: Pt;
  /** 足首 */
  a: Pt;
  /** つま先の向き(ラジアン。0で右、正で下へ) */
  toe?: number;
}
export type Face = 'normal' | 'worried' | 'surprised' | 'hurt' | 'ko' | 'angry' | 'grin' | 'sly' | 'shut';

export interface Pose {
  /** あごの下の、首がつながるところ */
  head: Pt;
  face: Face;
  /** -1 で後ろ(左)を向く */
  look?: 1 | -1;
  /** 下を向く(目を1ドット下げる) */
  down?: boolean;
  /** 胴の上の真ん中(首のつけ根) */
  neck: Pt;
  /** 腰の真ん中(脚のつけ根の高さ) */
  hip: Pt;
  aB: Arm;
  aF: Arm;
  lB: Leg;
  lF: Leg;
  /** 汗を描く */
  sweat?: boolean;
  /** 縦に伸ばした倍率(stretchPose が入れる。手足の長さに使う) */
  grow?: number;
}

export interface Build {
  /** 肩の半分の幅(腕は入れない) */
  sh: number;
  /** 胸の半分の幅 */
  ch: number;
  /** 腰のくびれの半分の幅 */
  wa: number;
  /** 腰まわりの半分の幅 */
  hp: number;
  /** 腕、太もも、すねの太さ(半径) */
  arm: number;
  thigh: number;
  shin: number;
  /** ズボンのすその太さ(半径。省くとすねと同じ) */
  cuffR?: number;
  /** 上着のすその位置(腰からの差。+で下) */
  hem: number;
  /** すその広がり */
  flare?: number;
  /** 胸の出っぱり(前=右へ) */
  bust?: number;
  /** おなかの出っぱり(前=右へ) */
  belly?: number;
  /** 背中の丸み(後ろ=左へ) */
  back?: number;
  /** 身長の倍率(足の裏から上を伸ばす。頭の大きさは変えない。省くと1)。見た目ごとに背の高さを変える */
  tall?: number;
}

export type ShoeKind = 'leather' | 'sneaker' | 'boot' | 'pump';

export interface Look {
  skin: Ramp;
  hair: Ramp;
  hairStyle: HairStyle;
  /** 顔の形(省くと大人の男)。soft:女の人と若い人、round:太った人、old:年寄り */
  faceShape?: FaceShape;
  /** 目の白い所の色(省くと白。null で入れない) */
  eyeWhite?: string | null;
  top: Ramp;
  sleeve: 'long' | 'short' | 'none' | 'rolled';
  /** 手前の腕だけ袖をまくるとき、肩からひじまでのどこまでを袖にするか(1でひじ。先は肌)。奥の腕は sleeve のまま */
  nearSleeveTo?: number;
  /** 袖だけ色が違うとき(ベストの下のシャツなど) */
  sleeveRamp?: Ramp;
  bottom: Ramp;
  /** skirt のときは、スカートの下に素足の脚を描く */
  legs: 'pants' | 'skirt';
  /** スカートの形。hem はすその高さ(足首から上へ何ドット)、flare はすその広がり、pleats はひだの数 */
  skirt?: { hem: number; flare: number; pleats: number };
  shoes: Ramp;
  shoe?: ShoeKind;
  /** 靴の底の色 */
  sole?: string;
  build: Build;
  /** 服のしわ。soft:やわらかい布、crisp:背広やシャツ、none:なし */
  folds?: 'soft' | 'crisp' | 'none';
  /** 胴の模様(ジッパー、ネクタイなど) */
  torso?(P: Painter, pose: Pose, top: Mask): void;
  /** 顔に足すもの(めがね、傷) */
  headExtra?(g: PixelGrid, pose: Pose): void;
  /** 何より後ろ */
  behind?(P: Painter, pose: Pose): void;
  /** 胴の上、頭と手前の腕の下 */
  mid?(P: Painter, pose: Pose): void;
  /** いちばん手前 */
  front?(P: Painter, pose: Pose): void;
  /** 奥の腕のあと、奥の脚の前 */
  farHand?(P: Painter, pose: Pose): void;
  /** 袖口の色(シャツのそでなど) */
  cuff?: string;
  /** 頭を自分で描く(着ぐるみ用) */
  customHead?(pose: Pose): { g: PixelGrid; nx: number; ny: number };
  /** 汗の色(null で描かない) */
  sweat?: string | null;
}

// ---------- 頭 ----------

/**
 * 頭のドット(右ななめ前向き)。S s d:肌(明るい、ふつう、影)
 * 顔の部品の位置(まゆ2〜3行目、目4〜5行目の7〜8列と11列、口8行目、鼻12列)は、ほかのステージの頭の小物がこれに合わせている。
 * 耳の下からあごの下へ影を入れ、あごを首より前に出す。
 */
export type FaceShape = 'man' | 'soft' | 'round' | 'old';
const FACES: Record<FaceShape, string[]> = {
  man: [
    '....SSSSS....',
    '..SSSSSSSSS..',
    '.SSSSSSSSSSS.',
    '.SSSSSSSSSSS.',
    '.SSSSSSSSSSS.',
    '.sSSSSSSSSSSS',
    '.sSSSSSSSSSSs',
    '..sSSSSSSSSs.',
    '...sSSSSSSSs.',
    '...dssSSSSS..',
    '....ddsssss..'
  ],
  soft: [
    '....SSSSS....',
    '..SSSSSSSSS..',
    '.SSSSSSSSSSS.',
    '.SSSSSSSSSSS.',
    '.SSSSSSSSSSS.',
    '.sSSSSSSSSSS.',
    '.sSSSSSSSSSSs',
    '..sSSSSSSSSS.',
    '...sSSSSSSs..',
    '...ddsSSSSs..',
    '.....ddsss...'
  ],
  round: [
    '....SSSSS....',
    '..SSSSSSSSS..',
    '.SSSSSSSSSSS.',
    '.SSSSSSSSSSS.',
    '.SSSSSSSSSSS.',
    '.sSSSSSSSSSSS',
    '.sSSSSSSSSSSs',
    '.ssSSSSSSSSS.',
    '..sSSSSSSSSSs',
    '..dsSSSSSSSs.',
    '...ddssssss..'
  ],
  old: [
    '....SSSSS....',
    '..SSSSSSSSS..',
    '.SSSSSSSSSSS.',
    '.SSSSSSSSSSS.',
    '.SSSSSSSSSSS.',
    '.sSSSSSSSSSSS',
    '.sSSSSSSSSSSs',
    '..sSsSSSSSSS.',
    '...ssSSSSSs..',
    '...ddsSSSSS..',
    '.....ddsss...'
  ]
};
/** 首がつながる点(頭の格子の中) */
const NECK_COL = 5;
const HEAD_ROWS = FACES.man.length;

export interface HairStyle {
  /** 顔の上に重ねる髪。上にはみ出す行は top 行ぶん */
  rows: string[];
  top: number;
  /** 耳を描くか */
  ear?: boolean;
}

// 髪は左上に明るい房(H)をまとめて置き、房の分かれ目と生えぎわの影にだけ濃い線(k)を入れる。s は髪の下の肌の影。

/** 前髪を下ろした短い髪 */
export const HAIR_SHORT: HairStyle = {
  top: 1,
  ear: true,
  rows: [
    '...hhhhhh....',
    '..hHHHhhhhh..',
    '.hHHHhhhhhhh.',
    '.hHhhhhhhhhhh',
    '.hhhhhkhhhkhk',
    '.hhhhk.......',
    '.hhh.........',
    '.hhk.........',
    '..k..........'
  ]
};

/** 横で分けてなでつけた髪(分け目があり、額が見える) */
export const HAIR_SLICK: HairStyle = {
  top: 1,
  ear: true,
  rows: [
    '....hhhhhh...',
    '..hHHkhhhhhh.',
    '.hHHkHHHhhhhh',
    '.hHhkhhhhhhkk',
    '.hhhhk....k..',
    '.hhhk........',
    '.hhh.........',
    '.hhk.........',
    '..k..........'
  ]
};

/** 短く刈った角ばった髪(もみあげあり) */
export const HAIR_CROP: HairStyle = {
  top: 1,
  ear: true,
  rows: [
    '..hhhhhhhh...',
    '.hHHhHHhhhhh.',
    '.hHHhhhhhhhhh',
    '.hHhhhhhhhhhk',
    '.hhhhk.....k.',
    '.hhhk........',
    '.hhhk........',
    '..hh.........',
    '..k..........'
  ]
};

/** のび放題でぼさぼさの髪(えり足が長く、毛先がはねる) */
export const HAIR_MESSY: HairStyle = {
  top: 2,
  ear: false,
  rows: [
    '.....hh.hh...',
    '..hhhHHhhhhh.',
    '.hhHHHhhhhhhh',
    'hhHHhhhhhhhhh',
    '.hHhhhhhhhhhk',
    'hhhhhhkhhkhhk',
    '.hhhhhk.k.kh.',
    'hhhhhk.....k.',
    '.hhhhk.......',
    '.hhhk........',
    'hhhhk........',
    '.hkhk........'
  ]
};

/** 後ろで丸くまとめた髪と、横に流した前髪 */
export const HAIR_BUN: HairStyle = {
  top: 3,
  ear: true,
  rows: [
    '.hHHh........',
    'hHHhhk.......',
    'hHhhhk.......',
    '.hkkhhhhh....',
    '..hHHHhhhhh..',
    '.hHHHhhhhhhh.',
    '.hHHhhhhhhhhk',
    '.hHhhhhhhk.h.',
    '.hhhhhhk...k.',
    '.hhhk........',
    '..hh.........',
    '..hk.........'
  ]
};

/** とさか。頭の真ん中だけ髪を立て、横はそり上げた肌(影の色) */
export const HAIR_MOHAWK: HairStyle = {
  top: 4,
  ear: true,
  rows: [
    '...H..H..H...',
    '..HH.HH.HHh..',
    '.HHhHHhHHhh..',
    '.HhHHhHHhhk..',
    '.hHHhhhhhk...',
    '.dhhhhhkk....',
    '.ddkkk.......',
    '.dds.........',
    '.dss.........',
    '.ds..........',
    '.d...........'
  ]
};

export const HAIR_GRANNY: HairStyle = {
  top: 3,
  ear: true,
  rows: [
    '..HHh........',
    '.HHhhk.......',
    '.Hhhhk.......',
    '..hkkhhhh....',
    '..hHHHHhhhh..',
    '.hHHhhhHhhhh.',
    '.hHhhhHhhhhhk',
    '.hhhhhhhk..h.',
    '.hhhhhk......',
    '.hhhk........',
    '..hhk........',
    '...k.........'
  ]
};

function paintTemplate(g: PixelGrid, rows: string[], oy: number, skin: Ramp, hair: Ramp): void {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const c = ch === 'S' ? skin[0] : ch === 's' ? skin[1] : ch === 'd' ? skin[2]
        : ch === 'H' ? hair[0] : ch === 'h' ? hair[1] : ch === 'k' ? hair[2] : null;
      if (c) g.px(x, y + oy, c);
    }
  });
}

/** 右向きの頭を描いた格子と、首がつながる点 */
function drawHead(look: Look, pose: Pose): { g: PixelGrid; nx: number; ny: number } {
  const hs = look.hairStyle;
  const top = hs.top;
  const g = new PixelGrid(14, HEAD_ROWS + top + 1);
  const S = look.skin, H = look.hair;
  paintTemplate(g, FACES[look.faceShape ?? 'man'], top, S, H);
  // 耳(外が明るく、穴のところが影)
  if (hs.ear) {
    g.px(4, top + 4, S[1]).px(5, top + 4, S[1]);
    g.px(4, top + 5, S[0]).px(5, top + 5, S[2]);
    g.px(4, top + 6, S[1]).px(5, top + 6, S[2]);
  }
  paintTemplate(g, hs.rows, 0, S, H);
  // 前髪のすぐ下の額に、髪の影を1段入れる
  const hairSet = new Set<string>(H);
  for (let x = 5; x <= 11; x++) for (let r = 1; r <= 4; r++) {
    const up = g.get(x, top + r - 1), c = g.get(x, top + r);
    if (up && hairSet.has(up) && c === S[0]) g.px(x, top + r, S[1]);
  }
  drawFace(g, look, pose, top);
  look.headExtra?.(g, pose);
  return { g, nx: NECK_COL, ny: top + HEAD_ROWS };
}

/**
 * 表情。目は手前(7〜8列)と奥(11列)の2つで、上まぶたの線、ひとみ、白目を描く。口は8行目。
 * 縮めても読めるように、まゆの傾きと口の形をはっきり変える
 */
function drawFace(g: PixelGrid, look: Look, pose: Pose, top: number): void {
  const S = look.skin, H = look.hair;
  const y = (r: number) => top + r + (pose.down ? 1 : 0);
  const P = (x: number, r: number, c: string) => g.px(x, y(r), c);
  const brow = H[1];
  const O = OUTLINE, D = S[2];
  const W = look.eyeWhite === undefined ? WHITE[0] : look.eyeWhite ?? S[0];
  const soft = look.faceShape === 'soft';
  /** ふつうに開けた目。女の人と若い人は、まゆのかわりにまつげの線を濃くして、後ろへ1ドット出す */
  const open = () => {
    P(7, 4, W); P(8, 4, O); P(7, 5, W); P(8, 5, O);
    P(11, 4, O); P(11, 5, O);
    if (soft) { P(6, 4, O); P(7, 3, O); P(8, 3, O); P(11, 3, O); }
  };
  const brows = (l: number, m: number, r: number) => {
    if (!soft) P(6, l, brow);
    P(7, l, brow); P(8, m, brow); P(11, r, brow);
  };
  switch (pose.face) {
    case 'normal':
      brows(3, 3, 3); open();
      P(9, 8, D); P(10, 8, D);
      break;
    case 'sly':
      // 目を細め(上まぶたが下りる)、口のはしを上げる
      brows(3, 3, 3);
      P(7, 4, D); P(8, 4, D); P(11, 4, D);
      P(7, 5, W); P(8, 5, O); P(11, 5, O);
      P(8, 8, D); P(9, 8, O); P(10, 8, O); P(11, 7, O);
      break;
    case 'grin':
      brows(2, 2, 2); open();
      P(8, 7, D); P(8, 8, O); P(9, 8, W); P(10, 8, W); P(11, 8, O); P(11, 7, D); P(9, 9, O); P(10, 9, O);
      break;
    case 'angry':
      // まゆの奥の端を上げ、手前(鼻の側)を下げる
      P(6, 2, O); P(7, 3, O); P(8, 4, O); P(10, 4, O); P(11, 3, O);
      P(7, 4, W); P(7, 5, W); P(8, 5, O); P(11, 4, O); P(11, 5, O);
      P(8, 9, O); P(9, 8, O); P(10, 8, O); P(11, 8, O);
      break;
    case 'worried':
      // まゆの手前を上げる。口はへの字
      P(6, 3, brow); P(7, 3, brow); P(8, 2, brow); P(11, 2, brow);
      open();
      P(8, 9, D); P(9, 8, O); P(10, 8, O); P(11, 9, D);
      break;
    case 'surprised':
      // 縦に長く見開いた白目に、小さい点のひとみ。まわりは囲まず(囲むとめがねに見える)、上まぶたの線だけを引く。
      // 目のあいだは肌を見せる。口は縦に大きく開ける
      P(7, 1, brow); P(8, 1, brow); P(11, 1, brow);
      P(7, 2, O); P(8, 2, O); P(11, 2, O);
      for (let r = 3; r <= 6; r++) { P(6, r, S[1]); P(7, r, W); P(8, r, W); P(9, r, S[0]); P(10, r, S[0]); P(11, r, W); }
      P(8, 4, O); P(8, 5, O); P(11, 4, O); P(11, 5, O);
      P(7, 7, S[1]); P(8, 7, S[1]);
      for (const [x, r] of [[9, 8], [10, 8], [9, 9], [10, 9]] as const) P(x, r, O);
      break;
    case 'hurt':
      // ぎゅっとつぶった目(>の形)と、歯を見せてゆがんだ口
      P(6, 2, brow); P(7, 2, brow); P(8, 3, brow); P(11, 3, brow);
      P(6, 4, O); P(7, 4, O); P(8, 5, O); P(7, 6, O); P(6, 6, O); P(11, 4, O); P(10, 5, O); P(11, 6, O);
      P(8, 8, O); P(9, 8, W); P(10, 8, W); P(11, 8, O); P(9, 9, O); P(10, 9, O);
      break;
    case 'ko':
      // ×の目と、開いた口
      P(6, 3, O); P(8, 3, O); P(7, 4, O); P(6, 5, O); P(8, 5, O);
      P(10, 3, O); P(10, 5, O); P(11, 4, O); P(12, 3, O); P(12, 5, O);
      P(9, 8, O); P(10, 8, O); P(9, 9, D); P(10, 9, D);
      break;
    case 'shut':
      brows(3, 3, 3);
      P(6, 5, O); P(7, 5, O); P(8, 5, O); P(11, 5, O);
      P(9, 8, D); P(10, 8, D);
      break;
  }
}

// ---------- 体の形 ----------

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/** 体の点。首のつけ根から dx、dy の場所(胴の傾きに合わせて横にずらす)。服の飾りを描くときに使う */
export function onTorso(pose: Pose): (dx: number, dy: number) => Pt {
  const n = pose.neck, p = pose.hip;
  const lean = (p[0] - n[0]) / Math.max(1, p[1] - n[1]);
  return (dx, dy) => [Math.round(n[0] + dx + lean * dy), Math.round(n[1] + dy)];
}

/** 肩の点。手前(sF)は胴の左の端、奥(sB)は右の端 */
export function shoulders(pose: Pose, b: Build): { sB: Pt; sF: Pt } {
  const n = pose.neck;
  return { sF: [n[0] - b.sh + 0.6, n[1] + 4], sB: [n[0] + b.sh - 0.2, n[1] + 4] };
}

function hips(pose: Pose, b: Build): { hB: Pt; hF: Pt } {
  const p = pose.hip;
  return { hF: [p[0] - b.hp * 0.5, p[1]], hB: [p[0] + b.hp * 0.5, p[1]] };
}

/** a と c を長さ l1、l2 の2本でつなぐ、真ん中の関節。hint の側へ曲げる。届かないときはまっすぐ */
function joint(a: Pt, c: Pt, hint: Pt, l1: number, l2: number): Pt {
  const dx = c[0] - a[0], dy = c[1] - a[1], d = Math.hypot(dx, dy) || 0.01;
  if (d >= l1 + l2) return mix(a, c, l1 / (l1 + l2));
  const dd = Math.max(d, Math.abs(l1 - l2) + 0.5);
  const t = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd);
  const h = Math.sqrt(Math.max(0, l1 * l1 - t * t));
  const ux = dx / d, uy = dy / d;
  const side = (hint[0] - a[0]) * -uy + (hint[1] - a[1]) * ux >= 0 ? 1 : -1;
  return [a[0] + ux * t - uy * h * side, a[1] + uy * t + ux * h * side];
}

/** 腕と脚の長さ */
const UPPER = 7.6, FORE = 7.2, THIGH = 9.8, SHIN = 9.6;

/** ひじとひざを、手足の長さが変わらない位置に直したポーズ。手が遠いときは、肩を手の方へ少し出す */
function solve(pose: Pose, b: Build): { pose: Pose; sF: Pt; sB: Pt; hF: Pt; hB: Pt } {
  const q = clonePose(pose);
  const k = (pose.grow ?? 1);
  const s = shoulders(q, b), h = hips(q, b);
  const arm = (sh: Pt, a: Arm): Pt => {
    if (a.loose) return sh;
    const dx = a.h[0] - sh[0], dy = a.h[1] - sh[1], d = Math.hypot(dx, dy);
    const over = clamp(d - (UPPER + FORE) * k, 0, 3.5);
    const s2: Pt = over > 0 ? [sh[0] + (dx / d) * over, sh[1] + (dy / d) * over * 0.6] : sh;
    a.e = joint(s2, a.h, a.e, UPPER * k, FORE * k);
    return s2;
  };
  const sF = arm(s.sF, q.aF), sB = arm(s.sB, q.aB);
  q.lF.k = joint(h.hF, q.lF.a, q.lF.k, THIGH * k, SHIN * k);
  q.lB.k = joint(h.hB, q.lB.a, q.lB.k, THIGH * k, SHIN * k);
  return { pose: q, sF, sB, hF: h.hF, hB: h.hB };
}

// ---------- 棒の形の部品(腕と脚) ----------

interface Seg { a: Pt; b: Pt; r1: number; r2: number }

/** 光の来る方(左上) */
const LX = -0.5, LY = -0.87;

/**
 * 棒の中の、光の当たり方。1で光の側の端、-1で影の側の端。いちばん近い棒の断面で決める。
 * 光とほぼ平行な棒は、上の面を光の側にする
 */
function litOf(segs: Seg[], x: number, y: number): number {
  let best = Infinity, lit = 0;
  for (const s of segs) {
    const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], L2 = dx * dx + dy * dy || 1e-6;
    const t = clamp(((x - s.a[0]) * dx + (y - s.a[1]) * dy) / L2, 0, 1);
    const ox = x - s.a[0] - dx * t, oy = y - s.a[1] - dy * t;
    const r = s.r1 + (s.r2 - s.r1) * t;
    const d = Math.hypot(ox, oy) - r;
    if (d >= best) continue;
    best = d;
    const L = Math.sqrt(L2);
    let nx = -dy / L, ny = dx / L;
    if (nx * LX + ny * LY < 0) { nx = -nx; ny = -ny; }
    lit = (ox * nx + oy * ny) / Math.max(1, r);
  }
  return lit;
}

/** 棒の形。cut を付けると、最後の棒の先を丸めずに切る(ズボンのすそ、袖口) */
function segMask(P: Painter, segs: Seg[], cut = false): Mask {
  const m = P.mask();
  for (const s of segs) m.capsule(s.a, s.b, s.r1, s.r2);
  if (cut) {
    const s = segs[segs.length - 1];
    const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], L = Math.hypot(dx, dy) || 1;
    m.each((x, y) => { if (((x - s.b[0]) * dx + (y - s.b[1]) * dy) / L > 0.55) m.set(x, y, false); });
  }
  return m;
}

/** 手足の段。far は奥の手足(明るい色を使わない) */
const limbTone = (lit: number, far: boolean, hi = 0.42, lo = 0.5): Tone =>
  far ? (lit > -0.25 ? 1 : 2) : lit > hi ? 0 : lit < -lo ? 2 : 1;

/** 塗ってある服の色を、線に沿って1段暗くする(しわ、落ち影)。ほかの色の所は変えない */
function crease(P: Painter, a: Pt, b: Pt, ramp: Ramp, m?: Mask): void {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
  const seen = new Set<string>();
  for (let i = 0; i <= n; i++) {
    const x = Math.round(a[0] + ((b[0] - a[0]) * i) / n), y = Math.round(a[1] + ((b[1] - a[1]) * i) / n);
    if (seen.has(`${x},${y}`)) continue;
    seen.add(`${x},${y}`);
    darken(P, x, y, ramp, m);
  }
}
function darken(P: Painter, x: number, y: number, ramp: Ramp, m?: Mask): void {
  if (m && !m.has(x, y)) return;
  const c = P.g.get(x, y);
  if (c === ramp[0]) P.px(x, y, ramp[1]);
  else if (c === ramp[1]) P.px(x, y, ramp[2]);
}

/** 曲げた関節の内側のしわ。a と c は関節の両どなりの点。曲がりが小さいときは入れない */
function bendFold(P: Painter, m: Mask, a: Pt, j: Pt, c: Pt, r: number, ramp: Ramp): void {
  const mx = (a[0] + c[0]) / 2 - j[0], my = (a[1] + c[1]) / 2 - j[1];
  const L = Math.hypot(mx, my);
  if (L < 1.8) return;
  const u: Pt = [mx / L, my / L];
  crease(P, [j[0] + u[0] * r, j[1] + u[1] * r], [j[0] + u[0] * (r - 2), j[1] + u[1] * (r - 2)], ramp, m);
}

// ---------- 靴 ----------

/**
 * 靴の絵(右向き)。左の端がかかと。行は足首の1ドット上から、足の裏の行まで。
 * 0:明るい、1:ふつう、2:暗い、o:底、s:肌(甲の開いた靴)
 */
const SHOES: Record<ShoeKind, string[]> = {
  leather: [
    '.111......',
    '.11100....',
    '1111110011',
    '11o1111111'
  ],
  sneaker: [
    '.011......',
    '.001200...',
    '0011110001',
    'oooooooooo'
  ],
  boot: [
    '.0112.....',
    '.01120....',
    '0111111001',
    'oooooooooo'
  ],
  pump: [
    '..........',
    '.1ss......',
    '111sss10..',
    'o.2111111.'
  ]
};
/** 靴の絵の中の足首の列と行 */
const SHOE_AX = 3, SHOE_AY = 1;

function drawShoe(P: Painter, look: Look, leg: Leg, far: boolean): void {
  const rows = SHOES[look.shoe ?? 'leather'];
  const ang = leg.toe ?? 0;
  const c = Math.cos(ang), s = Math.sin(ang);
  const r: Ramp = far ? [look.shoes[1], look.shoes[1], look.shoes[2]] : look.shoes;
  const sole = look.sole ?? r[2];
  const [ax, ay] = [Math.round(leg.a[0]), Math.round(leg.a[1])];
  const m = P.mask();
  const col = new Map<string, string>();
  for (let y = ay - 10; y <= ay + 10; y++) for (let x = ax - 10; x <= ax + 10; x++) {
    // 出来上がりのドットを、靴の絵の中の場所にもどす
    const dx = x - ax, dy = y - ay;
    const ch = rows[Math.round(-dx * s + dy * c) + SHOE_AY]?.[Math.round(dx * c + dy * s) + SHOE_AX];
    if (!ch || ch === '.') continue;
    m.set(x, y);
    col.set(`${x},${y}`, ch === 'o' ? sole : ch === 's' ? look.skin[far ? 1 : 0] : r[Number(ch)]);
  }
  sepLine(P.g, m, r[2], P.body);
  m.each((x, y) => P.px(x, y, col.get(`${x},${y}`)!));
}

// ---------- 脚とスカート ----------

function drawLeg(P: Painter, look: Look, pose: Pose, hipJ: Pt, leg: Leg, far: boolean, hemY: number): void {
  const b = look.build;
  if (look.legs === 'skirt') {
    // 素足:ふくらはぎをふくらませ、足首を細くする
    const calf = mix(leg.k, leg.a, 0.35);
    const segs: Seg[] = [
      { a: hipJ, b: leg.k, r1: 2.4, r2: 1.8 },
      { a: leg.k, b: [calf[0] - 0.4, calf[1]], r1: 1.8, r2: 2 },
      { a: [calf[0] - 0.4, calf[1]], b: leg.a, r1: 2, r2: 1.2 }
    ];
    const m = segMask(P, segs, true);
    paintTones(P, m, look.skin, (x, y) => limbTone(litOf(segs, x, y), far, 0.1, 0.4));
    return;
  }
  const end = add(leg.a, 0, -1);
  const segs: Seg[] = [
    { a: hipJ, b: leg.k, r1: b.thigh, r2: b.thigh * 0.86 },
    { a: leg.k, b: end, r1: (b.shin + b.thigh * 0.86) / 2, r2: b.cuffR ?? b.shin }
  ];
  const m = segMask(P, segs, true);
  const p = pose.hip;
  let pelvis: Mask | null = null;
  if (!far) {
    pelvis = P.mask().poly([[p[0] - b.wa, p[1] - 5], [p[0] + b.wa + 1, p[1] - 5], [p[0] + b.hp + 1, p[1] + 0.5], [p[0] + 1.5, p[1] + 3], [p[0] - b.hp, p[1] + 1]]);
    m.union(pelvis);
  }
  const ramp = look.bottom;
  paintTones(P, m, ramp, (x, y) => {
    let t = limbTone(litOf(segs, x, y), far);
    // 腰の前(右)は、棒の外でも丸く続ける
    if (pelvis?.has(x, y) && x > hipJ[0] + b.thigh - 1) t = x > p[0] + b.hp * 0.45 ? 2 : 1;
    return t;
  });
  if (!far) {
    // 股のつけ根のしわと、ひざの裏のしわ
    crease(P, [p[0] + 1, p[1] + 2], [p[0] - 1, p[1] + 1], ramp, m);
    bendFold(P, m, hipJ, leg.k, leg.a, b.thigh * 0.86, ramp);
  }
  // 上着のすその落ち影
  m.each((x, y) => { if (y > hemY && y <= hemY + 1.5) darken(P, x, y, ramp); });
  // すそが靴にのって、前にたるむ
  const L = Math.hypot(end[0] - leg.k[0], end[1] - leg.k[1]) || 1;
  const u: Pt = [(end[0] - leg.k[0]) / L, (end[1] - leg.k[1]) / L];
  const c: Pt = [end[0] - u[0] * 2, end[1] - u[1] * 2];
  const R = (b.cuffR ?? b.shin);
  crease(P, [c[0] + R, c[1] - 1], [c[0] + R - 2, c[1]], ramp, m);
}

/** スカート。腰からすそへ広がり、ひだはすそへ行くほど深くなる */
function drawSkirt(P: Painter, look: Look, pose: Pose): void {
  const { hem, flare, pleats } = look.skirt ?? { hem: 4, flare: 2, pleats: 3 };
  const b = look.build, p = pose.hip;
  const y0 = Math.round(p[1] - 5), y1 = Math.round(Math.max(pose.lF.a[1], pose.lB.a[1]) - hem);
  // すその高さでの両脚の位置
  const legX = (l: Leg, y: number): number => (y <= l.k[1] ? l.k[0] : l.k[0] + (l.a[0] - l.k[0]) * clamp((y - l.k[1]) / Math.max(1, l.a[1] - l.k[1]), 0, 1));
  const xs = [legX(pose.lF, y1), legX(pose.lB, y1)];
  const hx0 = Math.min(p[0] - b.hp - flare * 0.6, Math.min(...xs) - 2.4 - flare * 0.5), hx1 = Math.max(p[0] + b.hp + flare * 0.6, Math.max(...xs) + 2.4 + flare * 0.5);
  const edge = (y: number): [number, number] => {
    const v = clamp((y - p[1]) / Math.max(1, y1 - p[1]), 0, 1);
    if (y < p[1]) {
      const k = clamp((y - y0) / 5, 0, 1);
      return [p[0] - b.wa - (b.hp - b.wa) * k, p[0] + b.wa + (b.hp - b.wa) * k];
    }
    const e = v * v * 0.4 + v * 0.6;
    return [p[0] - b.hp + (hx0 - p[0] + b.hp) * e, p[0] + b.hp + (hx1 - p[0] - b.hp) * e];
  };
  // 上げた脚が布から出ないように、脚のある所までは布を広げる
  const h = hips(pose, b);
  const cover = (y: number): [number, number] => {
    const at = (l: Leg, j: Pt): number => (y <= l.k[1] ? j[0] + (l.k[0] - j[0]) * clamp((y - j[1] + 3) / Math.max(1, l.k[1] - j[1]), 0, 1) : legX(l, y));
    const a = [at(pose.lF, h.hF), at(pose.lB, h.hB)];
    const [l, r] = edge(y);
    return y < p[1] - 1 ? [l, r] : [Math.min(l, Math.min(...a) - 2), Math.max(r, Math.max(...a) + 2)];
  };
  const m = P.mask();
  for (let y = y0; y <= y1; y++) {
    const [l, r] = cover(y);
    const trim = y === y1 ? 1 : 0;
    for (let x = Math.round(l) + trim; x <= Math.round(r) - trim; x++) m.set(x, y);
  }
  paintTones(P, m, look.bottom, (x, y) => {
    const [l, r] = cover(y);
    const u = clamp((x - l) / Math.max(1, r - l), 0, 1), v = clamp((y - p[1]) / Math.max(1, y1 - p[1]), 0, 1);
    let t = u < 0.3 - 0.1 * v ? 0 : u > 0.68 ? 2 : 1;
    if (pleats > 0 && v > 0.12) {
      // ひだ:影の線の左に明るい面が来る
      const w = ((u * pleats + 0.35) % 1);
      const deep = 0.1 + v * 0.22;
      if (w > 1 - deep) t = 2;
      else if (w > 1 - deep - 0.34 * v && u < 0.75) t = Math.min(t, u < 0.55 ? 0 : 1);
    }
    return t as Tone;
  });
}

// ---------- 胴 ----------

interface TorsoShape { m: Mask; tone(x: number, y: number): Tone }

function torsoShape(P: Painter, b: Build, pose: Pose): TorsoShape {
  const n = pose.neck, p = pose.hip;
  const H = Math.max(6, p[1] - n[1]);
  const hemV = 1 + b.hem / H;
  const bust = b.bust ?? 0.8, belly = b.belly ?? 0, back = b.back ?? 0, flare = b.flare ?? 0.4;
  // [首からの割合, 左の幅, 右の幅]
  const pts: [number, number, number][] = [
    [0, 3, 2.8], [0.07, 4.4, 4], [0.13, b.sh - 1, b.sh - 0.8], [0.22, b.sh, b.sh],
    [0.38, b.ch + back, b.ch + bust], [0.55, (b.ch + b.wa) / 2 + back * 0.6, (b.ch + b.wa) / 2 + bust * 0.4 + belly * 0.8],
    [0.72, b.wa, b.wa + belly], [1, b.hp, b.hp + belly * 0.7], [Math.max(1.01, hemV), b.hp + flare, b.hp + flare + belly * 0.6]
  ];
  const at = (v: number): [number, number] => {
    if (v <= pts[0][0]) return [pts[0][1], pts[0][2]];
    for (let i = 1; i < pts.length; i++) if (v <= pts[i][0]) {
      const [v0, l0, r0] = pts[i - 1], [v1, l1, r1] = pts[i];
      const t = (v - v0) / (v1 - v0);
      return [l0 + (l1 - l0) * t, r0 + (r1 - r0) * t];
    }
    return [pts[pts.length - 1][1], pts[pts.length - 1][2]];
  };
  const y0 = Math.round(n[1]), y1 = Math.round(n[1] + H * hemV);
  const cx = (y: number): number => n[0] + ((p[0] - n[0]) * (y - n[1])) / H;
  const m = P.mask();
  for (let y = y0; y <= y1; y++) {
    const [l, r] = at((y - n[1]) / H);
    for (let x = Math.round(cx(y) - l); x <= Math.round(cx(y) + r); x++) m.set(x, y);
  }
  const tone = (x: number, y: number): Tone => {
    const v = (y - n[1]) / H, [l, r] = at(v), d = x - cx(y), u = d < 0 ? d / l : d / r;
    // 影の境目:胸で右へふくらみ、くびれで左へ入り、すそでまた右へ
    const term = v < 0.35 ? 0.3 + v * 0.8 : v < 0.7 ? 0.58 - (v - 0.35) * 0.75 + belly * 0.1 : 0.32 + (v - 0.7) * 0.5 + belly * 0.1;
    if (u > term) return 2;
    // 光:胸の左上のまとまりと、腰の左
    const hx = (u + 0.2) / 0.5, hy = (v - 0.26) / 0.17;
    if (hx * hx + hy * hy < 1) return 0;
    const wx = (u + 0.75) / 0.42, wy = (v - 0.92) / 0.2;
    if (wx * wx + wy * wy < 1) return 0;
    return 1;
  };
  return { m, tone };
}

function drawTorso(P: Painter, look: Look, pose: Pose): Mask {
  const b = look.build;
  const { m, tone } = torsoShape(P, b, pose);
  paintTones(P, m, look.top, tone);
  const T = onTorso(pose);
  const H = pose.hip[1] - pose.neck[1];
  // あごの落ち影
  for (const dx of [0, 1, 2, 3]) { const [x, y] = T(dx, 2); darken(P, x, y, look.top, m); }
  const folds = look.folds ?? 'soft';
  if (folds === 'soft') {
    // くびれに集まるしわ
    crease(P, T(5, H * 0.6), T(1, H * 0.7), look.top, m);
    crease(P, T(-4, H * 0.7), T(-1, H * 0.76), look.top, m);
  } else if (folds === 'crisp') {
    crease(P, T(5, H * 0.58), T(3, H * 0.64), look.top, m);
    crease(P, T(-4, H * 0.66), T(-1, H * 0.7), look.top, m);
  }
  return m;
}

// ---------- 腕 ----------

/** 手の大きさ(半径) */
export const HAND_R = 2;

function handMask(P: Painter, arm: Arm): Mask {
  const m = P.mask();
  if (arm.noHand) return m;
  const dx = arm.h[0] - arm.e[0], dy = arm.h[1] - arm.e[1], L = Math.hypot(dx, dy) || 1;
  const u: Pt = [dx / L, dy / L];
  m.ellipse(arm.h[0], arm.h[1], 1.9, 1.9);
  if (arm.hand === 'open') {
    // 開いた指:3本と親指
    for (const k of [-0.75, 0, 0.75]) {
      const f: Pt = [u[0] - u[1] * k, u[1] + u[0] * k];
      m.capsule(arm.h, [arm.h[0] + f[0] * 3.4, arm.h[1] + f[1] * 3.4], 0.4);
    }
  } else if (arm.hand !== 'fist') {
    // 力を抜いた指:手首の先へ少しのび、下へ垂れる
    m.capsule(arm.h, [arm.h[0] + u[0] * 1.6, arm.h[1] + u[1] * 1.6 + 0.4], 1.3, 0.9);
  }
  return m;
}

function drawArm(P: Painter, look: Look, s: Pt, arm: Arm, far: boolean): void {
  const b = look.build;
  const dx = arm.h[0] - arm.e[0], dy = arm.h[1] - arm.e[1], L = Math.hypot(dx, dy) || 1;
  const wrist: Pt = [arm.h[0] - (dx / L) * 1.9, arm.h[1] - (dy / L) * 1.9];
  const top = look.sleeveRamp ?? look.top;
  const rollTo = far ? undefined : look.nearSleeveTo;
  const kind = rollTo === undefined ? look.sleeve : 'short';
  const bare = kind === 'none' ? s : kind === 'short' ? mix(s, arm.e, rollTo ?? 0.62) : kind === 'rolled' ? mix(arm.e, wrist, 0.22) : wrist;
  const upperSeg: Seg = { a: s, b: arm.e, r1: b.arm, r2: b.arm * 0.86 };
  const foreSeg: Seg = { a: arm.e, b: wrist, r1: b.arm * 0.88, r2: b.arm * 0.72 };
  const skinSegs = kind === 'none' || kind === 'short' ? [upperSeg, foreSeg] : [foreSeg];
  // 袖の形
  const sl: Seg[] = kind === 'long' ? [upperSeg, { ...foreSeg, r2: b.arm * 0.82 }]
    : kind === 'rolled' ? [upperSeg, { a: arm.e, b: bare, r1: b.arm * 0.95, r2: b.arm }]
      : kind === 'short' ? [{ a: s, b: bare, r1: b.arm + 0.1, r2: b.arm + 0.35 }] : [];
  const sleeve = sl.length ? segMask(P, sl, true) : P.mask();
  const hand = handMask(P, arm);
  const skin = P.mask();
  if (kind !== 'long') skin.union(segMask(P, skinSegs));
  skin.union(hand).subtract(sleeve);
  const sk = look.skin;
  // 腕の全体を1つの形として境目を付け、袖と肌を塗り分ける
  const all = sleeve.clone().union(skin);
  sepLine(P.g, all, sleeve.empty() ? sk[2] : top[2], P.body);
  if (!sleeve.empty()) {
    paintTones(P, sleeve, top, (x, y) => limbTone(litOf(sl, x, y), far), { sep: 'none' });
    if (kind !== 'short') bendFold(P, sleeve, s, arm.e, arm.h, b.arm * 0.86, top);
    // 袖口:先の1段を濃くするか、シャツの色にする
    const e = sl[sl.length - 1];
    const ex = e.b[0] - e.a[0], ey = e.b[1] - e.a[1], eL = Math.hypot(ex, ey) || 1;
    const edgeC = look.cuff && kind === 'long' ? look.cuff : null;
    if (!arm.noHand || kind !== 'long') sleeve.each((x, y) => {
      const d = ((x - e.b[0]) * ex + (y - e.b[1]) * ey) / eL;
      if (d > -0.45) { if (edgeC) P.px(x, y, edgeC); else darken(P, x, y, top); }
    });
  }
  if (!skin.empty()) {
    const segs = kind === 'long' ? [] : skinSegs;
    paintTones(P, skin, sk, (x, y) => {
      if (hand.has(x, y)) {
        const k = ((x - arm.h[0]) * LX + (y - arm.h[1]) * LY) / 2;
        return far ? (k > -0.45 ? 1 : 2) : k > -0.3 ? 0 : k > -0.85 ? 1 : 2;
      }
      return limbTone(litOf(segs, x, y), far, 0, 0.55);
    }, { sep: 'none' });
    // 袖の落ち影
    if (!sleeve.empty() && kind !== 'long') skin.each((x, y) => {
      if (!hand.has(x, y) && (sleeve.has(x, y - 1) || sleeve.has(x - 1, y))) darken(P, x, y, sk);
    });
  }
}

function drawSweat(P: Painter, pose: Pose, c: string): void {
  // 顔の前の、ひたいの高さに浮いたしずく。上がとがり、下が丸い
  const d = pose.look === -1 ? -1 : 1;
  const x = Math.round(pose.head[0] + d * 12), y = Math.round(pose.head[1] - 13);
  P.px(x, y, c).px(x, y + 1, c).px(x + d, y + 1, c).px(x, y + 2, c).px(x + d, y + 2, c);
}

/** 首と頭。頭と首のあいだは影だけにして、頭と服のあいだにはふちの線を入れる */
function drawNeckHead(P: Painter, look: Look, pose: Pose): void {
  const S = look.skin;
  const nk = P.mask().capsule(add(pose.head, -0.6, -3), add(pose.neck, 0.2, 0), 2.2);
  const chin = Math.round(pose.head[1]);
  sepLine(P.g, nk, S[2], P.body);
  // あごの下は影。首の後ろ寄りだけ少し明るい
  nk.each((x, y) => P.px(x, y, y <= chin || x > pose.neck[0] ? S[2] : S[1]));
  const hd = look.customHead ? look.customHead(pose) : drawHead(look, pose);
  const hg = pose.look === -1 ? hd.g.flipped() : hd.g;
  const nx = pose.look === -1 ? hd.g.w - 1 - hd.nx : hd.nx;
  const ox = Math.round(pose.head[0] - nx), oy = Math.round(pose.head[1] - hd.ny);
  if (look.customHead) { P.blit(hg, ox, oy, 'outline'); return; }
  const m = P.mask();
  for (let y = 0; y < hg.h; y++) for (let x = 0; x < hg.w; x++) if (hg.cells[y][x]) m.set(ox + x, oy + y);
  m.each((x, y) => {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const X = x + dx, Y = y + dy;
      if (!m.has(X, Y) && !nk.has(X, Y) && P.g.get(X, Y)) P.px(X, Y, OUTLINE);
    }
  });
  P.blit(hg, ox, oy);
}

/** 人を1コマ描く */
export function drawPerson(look: Look, pose0: Pose, w = 64, h = 64): PixelGrid {
  const P = new Painter(w, h);
  const tall = look.build.tall ?? 1;
  // 伸ばした点は整数にそろえる(見た目ごとの小物の絵は、関節の点を整数として使うものがある)
  const s = solve(tall === 1 ? pose0 : roundPose(stretchPose(pose0, tall, 1)), look.build);
  const pose = s.pose;
  const hemY = pose.hip[1] + look.build.hem;
  P.body = new Set([...look.skin, ...look.hair, ...look.top, ...(look.sleeveRamp ?? []), ...look.bottom, ...look.shoes, ...(look.sole ? [look.sole] : [])]);
  look.behind?.(P, pose);
  drawArm(P, look, s.sB, pose.aB, true);
  look.farHand?.(P, pose);
  drawShoe(P, look, pose.lB, true);
  drawLeg(P, look, pose, s.hB, pose.lB, true, hemY);
  drawShoe(P, look, pose.lF, false);
  drawLeg(P, look, pose, s.hF, pose.lF, false, hemY);
  if (look.legs === 'skirt') drawSkirt(P, look, pose);
  const top = drawTorso(P, look, pose);
  look.torso?.(P, pose, top);
  look.mid?.(P, pose);
  drawNeckHead(P, look, pose);
  drawArm(P, look, s.sF, pose.aF, false);
  look.front?.(P, pose);
  if (pose.sweat && look.sweat !== null) drawSweat(P, pose, look.sweat ?? WHITE[0]);
  P.outline();
  return P.g;
}

// ---------- ポーズを作る道具 ----------

/** 関節の点を整数にそろえる */
function roundPose(p: Pose): Pose {
  const r = (pt: Pt): void => { pt[0] = Math.round(pt[0]); pt[1] = Math.round(pt[1]); };
  r(p.head); r(p.neck); r(p.hip);
  for (const a of [p.aB, p.aF]) { r(a.e); r(a.h); }
  for (const l of [p.lB, p.lF]) { r(l.k); r(l.a); }
  return p;
}

export const clonePose = (p: Pose): Pose => JSON.parse(JSON.stringify(p)) as Pose;

/** 体全体をずらす */
export function movePose(p: Pose, dx: number, dy: number): Pose {
  const q = clonePose(p);
  const mv = (pt: Pt) => { pt[0] += dx; pt[1] += dy; };
  mv(q.head); mv(q.neck); mv(q.hip);
  for (const a of [q.aB, q.aF]) { mv(a.e); mv(a.h); }
  for (const l of [q.lB, q.lF]) { mv(l.k); mv(l.a); }
  return q;
}

/** 上半身だけずらす(腰から上) */
export function moveUpper(p: Pose, dx: number, dy: number): Pose {
  const q = clonePose(p);
  const mv = (pt: Pt) => { pt[0] += dx; pt[1] += dy; };
  mv(q.head); mv(q.neck);
  for (const a of [q.aB, q.aF]) { mv(a.e); mv(a.h); }
  return q;
}

/** 腰の高さからの差を y だけ伸ばす(ボスの化けた姿用)。足の裏 y=59 は動かない */
export function stretchPose(p: Pose, sy: number, sx: number, cx = 32, feet = 59): Pose {
  const q = clonePose(p);
  const tf = (pt: Pt) => { pt[0] = cx + (pt[0] - cx) * sx; pt[1] = feet - (feet - pt[1]) * sy; };
  tf(q.neck); tf(q.hip);
  for (const a of [q.aB, q.aF]) { tf(a.e); tf(a.h); }
  for (const l of [q.lB, q.lF]) { tf(l.k); tf(l.a); }
  // 頭は大きさを変えず、首の上に乗せる
  q.head = [cx + (p.head[0] - cx) * sx, q.neck[1] - (p.neck[1] - p.head[1])];
  q.grow = (p.grow ?? 1) * sy;
  return q;
}
