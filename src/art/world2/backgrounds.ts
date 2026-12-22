// 夜の地下駐車場の背景3枚。どれも左右の端がつながる(x は幅で折り返して描く)。3枚合わせて45色まで。文字は描かない。
// 光は天井の蛍光灯(青緑がかった白)。灯りの下だけ壁と床が1段明るく、あいだは暗い。
// 柱と柱のあいだは3つに分ける:車の列が見える開いた区画、エレベーターの壁、上の階へのぼる坂の区画。
import { md, OUTLINE, PixelGrid } from '../lib';
import { type Swap, Wrap, hash } from '../world/wrap';

// ---------- 色(3枚で共通) ----------
/** コンクリート(青緑がかった灰色):明るい → 暗い */
const C = [md(5, 6, 6), md(4, 5, 5), md(3, 4, 4), md(2, 3, 3), md(1, 2, 3), md(1, 1, 2), md(0, 0, 1)];
const LIGHT = md(7, 7, 7), GLOW = md(5, 7, 7);
const HAZ_Y = md(7, 6, 1), HAZ_YD = md(5, 4, 0);
const BAND = [md(3, 5, 7), md(2, 4, 6), md(1, 2, 4)];
/** 床の白線(白い服の人とまぎれないように、灰色にする) */
const LINE_F = C[1];
/** 床の黄色い線(人より目立たないように、くすませる) */
const LINE_Y = md(4, 4, 2);
const RED = md(7, 1, 1), RED_D = md(4, 0, 1);
const EXIT = [md(1, 6, 3), md(0, 3, 2)];
const STEEL = [md(6, 6, 6), md(4, 4, 5), md(3, 3, 4), md(2, 2, 3)];
const WARM = [md(7, 7, 5), md(7, 6, 3), md(6, 4, 2)];
/** 止めてある車の色(明るい面、横の面)。奥にあるので、くすませる */
const CARS: readonly (readonly [string, string])[] = [
  [md(5, 2, 2), md(3, 1, 1)], [STEEL[1], STEEL[2]], [BAND[1], BAND[2]], [md(5, 5, 4), md(3, 3, 2)], [md(2, 4, 3), md(1, 2, 2)]
];

/** 1段明るく(蛍光灯の光の中) */
const LAMP: Swap = { [C[1]]: C[0], [C[2]]: C[1], [C[3]]: C[2], [C[4]]: C[3], [C[5]]: C[4], [BAND[1]]: BAND[0], [BAND[2]]: BAND[1] };
/** 1段暗く(落ち影) */
const SHADE: Swap = { [C[0]]: C[1], [C[1]]: C[2], [C[2]]: C[3], [C[3]]: C[4], [C[4]]: C[5], [BAND[0]]: BAND[1], [BAND[1]]: BAND[2], [HAZ_Y]: HAZ_YD, [LIGHT]: C[0] };

/** 右向きの矢印(塗り)。下のふちに影 */
function arrow(G: Wrap, x: number, y: number, len: number, t: number, c: string, dark: string): void {
  const head = t + 3;
  G.rect(x, y - Math.floor(t / 2) + t, len - head, 1, dark);
  G.rect(x, y - Math.floor(t / 2), len - head, t, c);
  for (let i = 0; i <= head; i++) G.px(x + len - head + i, y + head - i + 1, dark).rect(x + len - head + i, y - (head - i), 1, (head - i) * 2 + 1, c);
}

/** 正面(back なら後ろ)から見た車。x は左はし、y は地面、w は幅 */
function parked(G: Wrap, x: number, y: number, w: number, col: readonly [string, string], back: boolean): void {
  const h = Math.round(w * 0.62), top = y - h, mid = top + Math.round(h * 0.45);
  G.rect(x + 1, y - 1, w - 2, 2, C[6]);
  // 屋根と窓(上が細い台形)。ガラスに蛍光灯が映る
  for (let j = top; j < mid; j++) {
    const s = Math.round(3 + (mid - 1 - j) * 0.35);
    G.rect(x + s, j, w - s * 2, 1, j === top ? col[0] : C[5]).px(x + s, j, col[1]).px(x + w - s - 1, j, col[1]);
  }
  G.rect(x + Math.round(w * 0.28), top + 2, Math.round(w * 0.3), 1, C[2]);
  // ボンネットと車体。上の面が明るく、下は暗い
  G.rect(x + 1, mid, w - 2, 2, col[0]).rect(x, mid + 2, w, y - mid - 5, col[1]).rect(x + 1, mid + 2, w - 2, 1, col[0]);
  G.rect(x, y - 4, w, 2, STEEL[2]).rect(x + 1, y - 4, w - 2, 1, STEEL[1]);
  // タイヤ、灯り、番号の板
  G.rect(x + 1, y - 2, 4, 2, C[6]).rect(x + w - 5, y - 2, 4, 2, C[6]);
  const ly = mid + 3;
  if (back) G.rect(x, ly, 4, 2, RED).rect(x + w - 4, ly, 4, 2, RED).rect(x, ly + 2, 4, 1, RED_D).rect(x + w - 4, ly + 2, 4, 1, RED_D);
  else G.rect(x + 1, ly, 4, 2, LIGHT).rect(x + w - 5, ly, 4, 2, LIGHT).rect(x + 7, ly, w - 14, 2, C[5]);
  G.rect(x + w / 2 - 3, y - 5, 6, 2, STEEL[0]);
}

// =====================================================================
// 奥 216×214(透明なし)。天井の灯りが奥へ並び、柱のあいだに車が止まっている
// =====================================================================
export function drawFar(): PixelGrid {
  const W = 216, H = 214;
  const G = new Wrap(W, H);
  // 天井:奥の壁へ向かって下がる。梁が奥へ行くほど細くつまる
  G.rect(0, 0, W, 50, C[6]);
  for (const [y, h] of [[22, 5], [34, 3], [42, 2], [47, 1]] as const) G.rect(0, y, W, h, C[5]).rect(0, y + h - 1, W, 1, C[4]);
  // 奥へ並ぶ蛍光灯(手前ほど長くて太い)。まわりの天井がほのかに明るい
  for (let x = 0; x < W; x += 54) G.rect(x + 6, 28, 26, 5, C[5]).rect(x + 9, 30, 20, 2, LIGHT).rect(x + 9, 32, 20, 1, GLOW);
  for (let x = 0; x < W; x += 36) G.rect(x + 3, 37, 16, 4, C[5]).rect(x + 5, 39, 12, 1, LIGHT).rect(x + 5, 40, 12, 1, C[1]);
  for (let x = 0; x < W; x += 24) G.rect(x + 8, 45, 7, 1, GLOW);
  // つきあたりの壁と、色の帯。灯りの下だけ明るい
  G.rect(0, 48, W, 22, C[4]).rect(0, 58, W, 3, BAND[2]).rect(0, 48, W, 2, C[5]);
  for (let x = 0; x < W; x += 24) G.poly([[x + 9, 49], [x + 14, 49], [x + 19, 63], [x + 4, 63]], (px, py) => LAMP[G.get(px, py) ?? ''] ?? null);
  // 奥の床(遠いほど暗い)
  G.rect(0, 70, W, H - 70, C[4]).rect(0, 70, W, 1, C[5]);
  G.streak(76, 6, C[3], 40, 30).rect(0, 82, W, H - 82, C[3]);
  // いちばん奥の車の列(小さな影)と細い柱
  for (let i = 0; i < 9; i++) {
    if (i === 3 || i === 7) continue;
    const x = i * 24 + 5;
    G.rect(x + 2, 63, 10, 3, C[5]).rect(x, 66, 14, 5, C[5]).rect(x + 3, 63, 8, 1, C[3]).rect(x, 66, 14, 1, C[3]).rect(x, 68, 2, 1, i % 2 ? RED : WARM[1]).rect(x + 12, 68, 2, 1, i % 2 ? RED : WARM[1]);
  }
  for (let x = 0; x < W; x += 48) G.rect(x, 46, 3, 26, C[3]).rect(x, 46, 1, 26, C[2]).rect(x, 67, 3, 5, HAZ_YD);
  // 手前の車の列。1台ずつ色を変え、1か所は空けておく
  const row: [number, number, boolean][] = [[8, 1, true], [44, 0, false], [116, 2, true], [152, 3, false], [188, 4, true]];
  for (const [x, c, back] of row) parked(G, x, 86, 26, CARS[c], back);
  // 空いた区画の床に落ちる灯り
  G.disc(94, 82, 16, 3, C[2]).disc(94, 82, 9, 1.4, C[1]);
  // 中ほどの柱(左の面に光。下はしま)と、柱の上の梁
  for (let x = 0; x < W; x += 72) {
    const px = x + 34;
    G.rect(px - 4, 26, 16, 6, C[4]).rect(px - 4, 26, 16, 1, C[3]).rect(px - 4, 31, 16, 1, C[6]);
    G.rect(px, 32, 8, 58, C[3]).rect(px, 32, 2, 58, C[2]).rect(px + 7, 32, 1, 58, C[5]);
    G.rect(px + 2, 48, 5, 5, BAND[1]).rect(px + 3, 50, 3, 1, C[0]);
    for (let y = 76; y < 90; y++) for (let i = 0; i < 8; i++) G.px(px + i, y, ((i + y) >> 2) % 2 ? HAZ_YD : C[6]);
  }
  return G.g;
}

// =====================================================================
// 手前の壁 648×130。天井、梁、配管、蛍光灯、柱。開いた区画は透明で奥が見える
// =====================================================================
const PILLARS = [70, 286, 502], PILLAR_W = 26;
/** 蛍光灯のまん中の x(床の明かりとそろえる) */
const LIGHTS = [28, 150, 234, 352, 462, 560];
/** 低い壁の上のふち */
const PARAPET = 88;

/** 低い壁(車の区画との境)。色の帯と、下の黒ずみ */
function parapet(G: Wrap, x: number, w: number): void {
  G.rect(x, PARAPET, w, 36, C[3]).rect(x, PARAPET, w, 3, C[1]).rect(x, PARAPET, w, 1, C[0]).rect(x, PARAPET + 3, w, 1, C[5]);
  G.rect(x, PARAPET + 9, w, 7, BAND[1]).rect(x, PARAPET + 9, w, 1, BAND[0]).rect(x, PARAPET + 15, w, 1, BAND[2]);
  // コンクリートの継ぎ目(右のふちに光)と、足もとの汚れ
  for (let i = 47; i < w - 10; i += 48) G.rect(x + i, PARAPET + 4, 1, 32, C[4]).rect(x + i + 1, PARAPET + 4, 1, 32, C[2]).rect(x + i, PARAPET + 9, 1, 7, BAND[2]);
  for (let i = 0; i < w; i++) {
    const d = 5 + Math.round(hash((x + i) >> 3, 1, 14) * 4);
    G.rect(x + i, 124 - d, 1, d, C[4]);
  }
}

/** エレベーターの扉:明るい中が見える窓、上の階の灯り、よびだしのボタン */
function elevator(G: Wrap, x: number, y: number): void {
  const w = 32, h = 124 - y;
  G.rect(x - 5, y - 6, w + 10, h + 6, STEEL[2]).rect(x - 5, y - 6, w + 10, 1, STEEL[0]).rect(x - 5, y - 6, 1, h + 6, STEEL[1]).outlineRect(x - 5, y - 6, w + 10, h + 6);
  G.outlineRect(x, y, w, h);
  for (const i of [0, 1]) {
    const dx = x + i * 16 + i;
    G.rect(dx, y, 16 - i, h, STEEL[1]).rect(dx, y, 1, h, STEEL[0]).rect(dx + 14 - i, y, 2, h, STEEL[2]);
    G.poly([[dx + 3, y + 2], [dx + 9, y + 2], [dx + 3, y + h - 8]], STEEL[0]);
    G.rect(dx + 5, y + 9, 6, 16, WARM[1]).rect(dx + 5, y + 9, 6, 5, WARM[0]).rect(dx + 5, y + 22, 6, 3, WARM[2]).outlineRect(dx + 5, y + 9, 6, 16);
  }
  G.rect(x + 16, y, 1, h, OUTLINE);
  // 上:階を示す灯り(三角)
  G.rect(x + 9, y - 5, 14, 4, OUTLINE).px(x + 13, y - 3, C[4]).rect(x + 12, y - 2, 3, 1, C[4]).px(x + 18, y - 3, WARM[1]).rect(x + 17, y - 2, 3, 1, WARM[1]);
  // 右:ボタンの板
  G.rect(x + w + 9, y + 16, 6, 11, STEEL[1]).rect(x + w + 9, y + 16, 6, 1, STEEL[0]).outlineRect(x + w + 9, y + 16, 6, 11).rect(x + w + 11, y + 18, 2, 2, WARM[1]).rect(x + w + 11, y + 22, 2, 2, C[5]);
}

/** 非常口:鉄の扉と、上の緑の灯り(走る人の絵) */
function exitDoor(G: Wrap, x: number, y: number): void {
  const w = 26, h = 124 - y;
  // 緑の灯りが壁にかかる
  G.tone(x - 3, y - 20, w + 6, 18, { [C[2]]: md(2, 4, 3), [C[1]]: md(2, 4, 3) }, (px, py) => Math.hypot((px - x - w / 2) * 0.7, py - y + 12) < 11);
  G.rect(x + 3, y - 16, 20, 10, EXIT[0]).rect(x + 3, y - 16, 20, 1, GLOW).rect(x + 3, y - 7, 20, 1, EXIT[1]).outlineRect(x + 3, y - 16, 20, 10);
  const man = ['...##.', '...##.', '.###..', '#.##..', '..##.#', '.#.#..', '#..#..'];
  man.forEach((r, j) => [...r].forEach((c, i) => { if (c === '#') G.px(x + 5 + i, y - 15 + j, LIGHT); }));
  G.rect(x + 14, y - 12, 6, 1, LIGHT).line(x + 17, y - 14, x + 20, y - 12, LIGHT).line(x + 17, y - 10, x + 20, y - 12, LIGHT);
  G.rect(x - 3, y - 3, w + 6, h + 3, C[1]).rect(x - 3, y - 3, w + 6, 1, C[0]).rect(x + w + 2, y - 3, 1, h + 3, C[3]);
  G.outlineRect(x, y, w, h).rect(x, y, w, h, STEEL[2]).rect(x, y, w, 2, STEEL[3]).rect(x, y, 1, h, STEEL[1]).rect(x + w - 2, y, 2, h, STEEL[3]);
  G.rect(x + 5, y + 6, 6, 12, C[5]).line(x + 6, y + 15, x + 9, y + 9, C[1]).outlineRect(x + 5, y + 6, 6, 12);
  // 押して開ける棒
  G.rect(x + 4, y + 22, w - 8, 3, STEEL[0]).rect(x + 4, y + 24, w - 8, 1, STEEL[3]).rect(x + 4, y + 25, w - 8, 1, OUTLINE);
}

/** 精算機(画面と、硬貨の口) */
function payMachine(G: Wrap, x: number, y: number): void {
  const h = 124 - y;
  G.tone(x + 18, y + 3, 3, h - 3, SHADE);
  G.rect(x, y, 18, h, BAND[1]).rect(x, y, 18, 1, BAND[0]).rect(x, y, 1, h, BAND[0]).rect(x + 15, y, 3, h, BAND[2]).outlineRect(x, y, 18, h);
  G.rect(x + 3, y + 4, 10, 7, C[5]).rect(x + 4, y + 5, 8, 5, EXIT[0]).rect(x + 4, y + 5, 5, 1, GLOW);
  G.rect(x + 3, y + 14, 5, 3, STEEL[0]).rect(x + 10, y + 14, 3, 4, WARM[1]).rect(x + 3, y + 20, 10, 5, C[5]).rect(x + 4, y + 21, 8, 1, STEEL[1]);
}

/** ぶら下がる蛍光灯。2本の管と、金属のかさ */
function tube(G: Wrap, cx: number): void {
  G.rect(cx - 9, 16, 1, 9, C[5]).rect(cx + 8, 16, 1, 9, C[5]);
  G.rect(cx - 14, 25, 28, 2, C[1]).rect(cx - 14, 25, 28, 1, C[0]).outlineRect(cx - 14, 25, 28, 4);
  G.rect(cx - 13, 27, 26, 2, LIGHT).rect(cx - 14, 27, 1, 2, C[3]).rect(cx + 13, 27, 1, 2, C[3]).rect(cx - 12, 29, 24, 1, GLOW);
}

export function drawWall(): PixelGrid {
  const W = 648, H = 130;
  const G = new Wrap(W, H);
  // --- 区画2(エレベーターの壁 x 312〜502):塗った壁。上は明るく、腰から下は青い帯と暗い色 ---
  const x2 = PILLARS[1] + PILLAR_W, w2 = PILLARS[2] - x2;
  G.rect(x2, 18, w2, 106, C[2]);
  for (const jx of [x2 + 62, x2 + 126]) G.rect(jx, 18, 1, 106, C[3]).rect(jx + 1, 18, 1, 106, C[1]);
  G.rect(x2, 44, w2, 1, C[3]).rect(x2, 45, w2, 1, C[1]);
  G.rect(x2, 90, w2, 34, C[3]).rect(x2, 83, w2, 7, BAND[1]).rect(x2, 82, w2, 1, C[0]).rect(x2, 83, w2, 1, BAND[0]).rect(x2, 89, w2, 1, BAND[2]);
  // 天井からしみた水のあと
  for (const [sx, n] of [[x2 + 20, 24], [x2 + 98, 17], [x2 + 168, 30]] as const) G.rect(sx, 23, 6, 4, C[3]).rect(sx + 1, 27, 3, n - 8, C[3]).rect(sx + 2, 27, 1, n, C[3]).rect(sx + 5, 27, 1, n - 11, C[3]);
  for (let i = 0; i < w2; i++) { const d = 5 + Math.round(hash((x2 + i) >> 3, 1, 14) * 4); G.rect(x2 + i, 124 - d, 1, d, C[4]); }
  // 灯りの下の明るみ(かさから下へひろがる形)
  for (const cx of LIGHTS) if (cx > x2 && cx < x2 + w2) {
    G.tone(cx - 44, 30, 88, 56, LAMP, (x, y) => x >= x2 && x < x2 + w2 && Math.abs(x - cx) < 15 + (y - 30) * 0.62);
    G.tone(cx - 30, 30, 60, 22, LAMP, (x, y) => Math.abs(x - cx) < 13 + (y - 30) * 0.2 - Math.max(0, y - 44) * 2);
  }
  G.tone(x2, 23, w2, 3, SHADE).tone(x2, 23, 4, 101, SHADE);
  arrow(G, x2 + 12, 64, 40, 7, HAZ_Y, HAZ_YD);
  payMachine(G, x2 + 20, 92);
  elevator(G, x2 + 74, 78);
  exitDoor(G, x2 + 144, 82);

  // --- 区画1(車の列 x 96〜286)と区画3(のぼり坂 x 528〜718):奥が見える ---
  const x1 = PILLARS[0] + PILLAR_W, w1 = PILLARS[1] - x1;
  parapet(G, x1, w1);
  const x3 = PILLARS[2] + PILLAR_W, w3 = W + PILLARS[0] - x3;
  parapet(G, x3, w3);
  // 低い壁の上の手すり(2本の管)
  for (const [x, w] of [[x1, w1], [x3, 66]] as const) {
    for (let i = 14; i < w; i += 40) G.rect(x + i, 77, 3, 11, STEEL[2]).rect(x + i, 77, 1, 11, STEEL[1]).rect(x + i + 3, 78, 1, 10, OUTLINE);
    G.rect(x, 76, w, 2, STEEL[1]).rect(x, 76, w, 1, STEEL[0]).rect(x, 78, w, 1, OUTLINE);
  }
  // 坂:奥の区画を横切ってのぼる厚い板。上のふちに低い壁としま模様
  const rampY = (x: number) => 82 - (x - (x3 + 58)) * 0.42;
  for (let x = x3 + 58; x < x3 + w3; x++) {
    const y = Math.round(rampY(x));
    G.rect(x, y, 1, PARAPET - y, C[4]).rect(x, y, 1, 11, C[2]).rect(x, y, 1, 1, C[0]).rect(x, y + 11, 1, 1, OUTLINE).rect(x, y - 1, 1, 1, OUTLINE);
    G.rect(x, y + 3, 1, 5, ((x + 400) >> 2) % 2 ? HAZ_Y : OUTLINE);
    if ((x - x3) % 28 === 0) G.rect(x, y + 13, 3, PARAPET - y - 13, C[3]).rect(x, y + 13, 1, PARAPET - y - 13, C[2]);
  }
  arrow(G, x3 + 8, 116, 26, 4, C[1], C[4]);
  // 低い壁の手前にかかる明かり
  for (const cx of LIGHTS) if (!(cx > x2 && cx < x2 + w2)) G.tone(cx - 34, PARAPET, 68, 24, LAMP, (x, y) => Math.abs(x - cx) < 30 - (y - PARAPET) * 0.9);

  // --- 柱。左の面に光、右に影、下はしま模様、番号の板(文字なし) ---
  PILLARS.forEach((px, k) => {
    const w = PILLAR_W;
    G.rect(px, 14, w, H - 14, C[1]).rect(px, 14, 4, H - 14, C[0]).rect(px + w - 8, 14, 8, H - 14, C[2]).rect(px + w - 3, 14, 3, H - 14, C[3]);
    G.outlineRect(px, 14, w, H - 14);
    // 梁の落ち影
    G.tone(px, 24, w, 5, SHADE);
    // 番号の板のかわりの印(柱ごとに丸、三角、四角)
    G.rect(px + 5, 42, 15, 15, BAND[1]).rect(px + 5, 42, 15, 1, BAND[0]).outlineRect(px + 5, 42, 15, 15, C[3]);
    if (k === 0) G.disc(px + 12, 49, 4, 4, LIGHT).disc(px + 12, 49, 2, 2, BAND[1]);
    else if (k === 1) for (let j = 0; j < 8; j++) G.rect(px + 12 - (j >> 1), 45 + j, 1 + (j >> 1) * 2, 1, LIGHT);
    else G.rect(px + 9, 46, 7, 7, LIGHT).rect(px + 11, 48, 3, 3, BAND[1]);
    G.rect(px, 72, w, 3, BAND[1]).rect(px + w - 8, 72, 8, 3, BAND[2]).rect(px, 72, 4, 3, BAND[0]);
    for (let y = 98; y < 124; y++) for (let i = 0; i < w; i++) {
      const on = Math.floor((i - y + 300) / 5) % 2 === 0;
      G.px(px + i, y, on ? (i > w - 9 ? HAZ_YD : HAZ_Y) : OUTLINE);
    }
    G.rect(px, 97, w, 1, OUTLINE).rect(px, 96, w, 1, C[3]);
    // 車がこすったあと(しまのはげ)
    const s = px + 3 + k * 5;
    G.rect(s, 104, 6, 2, C[2]).rect(s + 2, 106, 7, 2, C[2]).rect(s + 5, 108, 3, 1, C[3]).rect(s + 1, 80, 5, 1, C[3]).rect(s + 3, 82, 6, 1, C[3]);
    // 柱が左どなりの低い壁へ落とす影
    G.tone(px + w + 1, PARAPET, 5, 36, SHADE);
  });

  // --- 天井:梁、太いダクト、赤い消火の管 ---
  G.rect(0, 0, W, 16, C[5]).rect(0, 16, W, 1, C[4]).rect(0, 17, W, 1, OUTLINE);
  for (let x = 18; x < W; x += 36) G.rect(x, 0, 2, 16, C[6]).rect(x + 2, 0, 1, 16, C[4]);
  G.rect(0, 1, W, 8, C[3]).rect(0, 1, W, 1, C[2]).rect(0, 2, W, 2, C[2]).rect(0, 8, W, 1, C[4]).rect(0, 9, W, 1, OUTLINE).rect(0, 0, W, 1, OUTLINE);
  for (let x = 30; x < W; x += 54) G.rect(x, 0, 3, 10, C[2]).rect(x, 0, 1, 10, C[1]).rect(x + 3, 1, 1, 9, C[5]);
  G.rect(0, 12, W, 2, RED).rect(0, 13, W, 1, RED_D).rect(0, 14, W, 1, OUTLINE);
  for (let x = 50; x < W; x += 81) G.rect(x - 1, 11, 4, 4, RED_D).rect(x - 1, 11, 4, 1, RED).rect(x, 15, 2, 3, STEEL[2]).rect(x - 1, 18, 4, 1, STEEL[1]);
  for (const px of PILLARS) {
    G.rect(px - 12, 0, 50, 23, C[3]).rect(px - 12, 0, 50, 1, C[2]).rect(px - 12, 20, 50, 3, C[4]).rect(px - 12, 0, 2, 23, C[2]).rect(px - 12, 23, 50, 1, OUTLINE).rect(px - 13, 0, 1, 23, OUTLINE).rect(px + 38, 0, 1, 23, OUTLINE);
    // 梁をまたぐ管の留め具
    G.rect(px - 12, 11, 50, 4, OUTLINE).rect(px - 12, 12, 50, 1, RED).rect(px - 12, 13, 50, 1, RED_D);
    for (const i of [-6, 30]) G.rect(px + i, 10, 3, 6, STEEL[2]).rect(px + i, 10, 1, 6, STEEL[1]);
  }
  for (const cx of LIGHTS) tube(G, cx);
  // 監視カメラ
  for (const cx of [188, 612]) {
    G.rect(cx + 2, 17, 2, 4, C[3]).rect(cx - 3, 21, 11, 5, C[1]).rect(cx - 3, 21, 11, 1, C[0]).rect(cx - 3, 25, 11, 1, C[3]).outlineRect(cx - 3, 21, 11, 5);
    G.rect(cx + 6, 22, 2, 3, C[5]).px(cx - 1, 23, RED);
  }
  // 壁のすそ(床に隠れる)
  G.rect(0, 124, W, 6, OUTLINE);
  return G.g;
}

// =====================================================================
// 床 648×90(y=124〜214に置く)。駐車の白線、車止め、タイヤのあと、油じみ、蛍光灯の映りこみ
// =====================================================================
export function drawGround(): PixelGrid {
  const W = 648, H = 90;
  const G = new Wrap(W, H);
  G.rect(0, 0, W, 6, OUTLINE);
  // 壁ぞいの縁石(黄色い線)
  G.rect(0, 6, W, 4, C[2]).rect(0, 6, W, 1, C[3]).rect(0, 8, W, 2, HAZ_YD).rect(0, 10, W, 2, C[4]).rect(0, 12, W, 1, C[5]);
  for (let x = 0; x < W; x += 36) G.rect(x, 7, 1, 5, C[4]).rect(x + 1, 7, 9 + (x % 5), 1, C[1]);
  // 床の塗り。奥は暗く、走る道は明るく、手前はまた暗い
  G.rect(0, 13, W, H - 13, C[3]);
  G.streak(68, 14, C[4], 81, 50).rect(0, 82, W, H - 82, C[4]);
  // 灯りの明るみ(楕円の面。2段)
  for (const cx of LIGHTS) {
    G.disc(cx - 4, 34, 50, 19, (x, y) => (y > 12 ? { [C[3]]: C[2], [C[4]]: C[3] }[G.get(x, y) ?? ''] ?? null : null));
  }
  // 床の継ぎ目(下のふちに光)
  for (const jy of [50, 79]) for (let x = 0; x < W; x++) { const c = G.get(x, jy); G.px(x, jy, c === C[2] ? C[3] : c === C[3] ? C[4] : C[5]); }

  // 駐車の区画の白線(ななめに手前へ)と車止め。エレベーターの前だけは、止めてはいけない黄色いしま
  const slant = (x: number, y0: number, y1: number, w: number, c: string) => { for (let y = y0; y < y1; y++) G.rect(x - Math.round((y - y0) * 0.3), y, w, 1, c); };
  for (let x = 0; x < W; x += 54) {
    const hall = x >= 324 && x <= 486;
    if (!hall) slant(x, 14, 48, 2, LINE_F);
    if (hall || x === 270) continue;
    const sx = x + 16;
    G.rect(sx - 1, 21, 24, 2, C[4]);
    G.rect(sx, 17, 22, 4, C[1]).rect(sx, 17, 22, 1, C[0]).rect(sx, 20, 22, 1, C[3]).outlineRect(sx, 17, 22, 4).rect(sx + 3, 17, 4, 3, HAZ_YD).rect(sx + 15, 17, 4, 3, HAZ_YD);
  }
  for (let x = 324; x < 484; x += 12) for (let y = 15; y < 47; y++) G.rect(x + 26 - Math.round((y - 15) * 0.8), y, 4, 1, LINE_Y);
  // 塗りのはげ(しまと白線を、床の色で欠く)
  for (let i = 0; i < 60; i++) {
    const x = Math.floor(hash(i, 1, 17) * W), y = 16 + Math.floor(hash(i, 2, 17) * 32), n = 2 + Math.floor(hash(i, 3, 17) * 4);
    for (let j = 0; j < n; j++) if ([LINE_F, LINE_Y].includes(G.get(x + j, y) ?? '')) G.px(x + j, y, C[3]);
  }
  G.rect(0, 48, W, 1, LINE_F).rect(0, 49, W, 1, C[2]);
  // 走る道のまん中の破線と、床の矢印(寝かせて平たく)
  for (let x = 6; x < W; x += 36) G.rect(x, 74, 18, 2, LINE_Y);
  for (const ax of [40, 256, 580]) {
    G.poly([[ax, 59], [ax + 30, 59], [ax + 32, 56], [ax + 48, 61], [ax + 28, 66], [ax + 30, 63], [ax - 2, 63]], LINE_F);
    G.rect(ax + 9, 60, 5, 1, C[2]).rect(ax + 20, 61, 7, 1, C[2]);
  }
  // タイヤのあと:道から区画へ曲がる2本の帯(下の色を1段暗く)
  const skid = (x0: number, y0: number, dx: number, dy: number) => {
    for (let i = 0; i <= Math.abs(dx); i++) {
      const t = i / Math.abs(dx), x = x0 + Math.sign(dx) * i, y = Math.round(y0 - dy * t ** 2.2);
      if (hash(i >> 3, x0, 6) < 0.16) continue;
      G.tone(x, y, 1, 2, SHADE).tone(x, y + 7, 1, 3, SHADE);
    }
  };
  skid(60, 62, 104, 38); skid(262, 64, -80, 34); skid(500, 60, 92, 36);
  // 油じみ(ふちは1段、まん中は2段暗い)
  const stain = (cx: number, cy: number, rx: number, ry: number) => {
    G.disc(cx, cy, rx, ry, (x, y) => SHADE[G.get(x, y) ?? ''] ?? null).disc(cx + 4, cy + 1, rx * 0.8, ry * 0.7, (x, y) => (Math.hypot((x - cx) / rx, (y - cy) / ry) > 1 ? SHADE[G.get(x, y) ?? ''] ?? null : null));
    G.disc(cx - 1, cy, rx * 0.5, ry * 0.5, C[4]).rect(cx - 3, cy - 1, 3, 1, C[1]);
  };
  stain(36, 34, 13, 4); stain(196, 30, 10, 3); stain(566, 33, 12, 4); stain(424, 63, 14, 4); stain(120, 82, 12, 3);
  // 蛍光灯の映りこみ(みがいた床。横線がだんだん短く、まばらになる)
  for (const cx of LIGHTS) {
    for (const [y, n] of [[16, 26], [18, 24], [21, 20], [25, 15], [30, 10], [36, 6]] as const) {
      for (let x = cx - (n >> 1); x < cx + (n >> 1); x++) if ([C[2], C[3]].includes(G.get(x, y) ?? '')) G.px(x, y, y < 24 ? C[0] : C[1]);
    }
  }
  // 排水の溝
  for (const gx of [214, 520]) {
    G.rect(gx, 82, 34, 5, OUTLINE).rect(gx, 81, 34, 1, C[2]);
    for (let i = 1; i < 34; i += 4) G.rect(gx + i, 83, 2, 3, C[2]).rect(gx + i, 83, 1, 3, C[1]);
  }
  // 小さなざらつき(手前だけ)
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(hash(i, 1, 7) * W), y = 52 + Math.floor(hash(i, 2, 7) * 36);
    G.tone(x, y, 3, 1, SHADE).tone(x + 1, y - 1, 2, 1, LAMP);
  }
  return G.g;
}
