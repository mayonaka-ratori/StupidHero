// 夜の路地裏の背景3枚。どれも左右の端がつながる(x は幅で折り返して描く)。3枚合わせて45色まで。
// 光は左上の月と、扉の上の電灯(黄)、ネオン(桃)。明かりは網目を使わず、下の絵の色を表で1段ずつ置きかえて作る。
import { md, OUTLINE, PixelGrid } from '../lib';
import { type Swap, type TowerInk, Wrap, hash, tower } from './wrap';
import { windowGrid } from './props';

// ---------- 色(3枚で共通) ----------
/** 夜空。上の紺から、地平線の街明かりの紫へ */
const SKY = [md(0, 0, 1), md(1, 0, 2), md(2, 0, 3), md(2, 1, 3), md(3, 1, 4), md(4, 2, 4)];
const STAR = md(7, 7, 7), STAR_D = md(4, 4, 6);
const MOON = [md(7, 7, 5), md(6, 6, 4)];
const LIT_Y = md(7, 6, 3), LIT_O = md(6, 4, 2), BEACON = md(7, 1, 1);
const BRICK = [md(5, 2, 2), md(4, 1, 2), md(3, 1, 1), md(2, 0, 1)], BRICK_LIT = md(6, 3, 2);
const BRICK2 = [md(4, 2, 3), md(3, 1, 2), md(2, 1, 2), md(1, 0, 1)];
const CONC = [md(4, 4, 5), md(3, 3, 4), md(2, 2, 3), md(1, 1, 2)];
const METAL = [md(6, 6, 6), CONC[0], CONC[1]];
const PINK = md(7, 3, 6), PINK_C = md(7, 6, 7), CYAN = md(3, 7, 7);
const DOOR = [md(3, 4, 4), md(2, 3, 3), md(1, 2, 2)];
/** 車道。紺の服の人が沈まないように、青みの少ない灰色にする */
const ROAD = [md(4, 4, 4), md(3, 3, 3), md(2, 2, 3), CONC[3]];

/** 1段暗くする表(ひさしの下、窓の下の落ち影) */
const SHADE: Swap = {
  [BRICK_LIT]: BRICK[0], [BRICK[0]]: BRICK[1], [BRICK[1]]: BRICK[2], [BRICK[2]]: BRICK[3], [BRICK[3]]: OUTLINE,
  [BRICK2[0]]: BRICK2[1], [BRICK2[1]]: BRICK2[2], [BRICK2[2]]: BRICK2[3],
  [CONC[0]]: CONC[1], [CONC[1]]: CONC[2], [CONC[2]]: CONC[3]
};
/** 電灯の光の中(1段明るく) */
const LAMP: Swap = {
  [BRICK[0]]: BRICK_LIT, [BRICK[1]]: BRICK[0], [BRICK[2]]: BRICK[1], [BRICK[3]]: BRICK[2],
  [BRICK2[0]]: BRICK_LIT, [BRICK2[1]]: BRICK2[0], [BRICK2[2]]: BRICK2[1],
  [CONC[2]]: CONC[1], [CONC[3]]: CONC[2], [CONC[1]]: CONC[0]
};
/** ネオンの桃色の光がかかった壁 */
const NEON: Swap = { [CONC[1]]: BRICK2[0], [CONC[2]]: BRICK2[1], [CONC[3]]: BRICK2[2], [CONC[0]]: BRICK2[0] };

// =====================================================================
// 遠くのビルと夜空 216×214(見えるのは屋根の上と、建物のすき間)
// =====================================================================
export function drawFar(): PixelGrid {
  const W = 216, H = 214;
  const G = new Wrap(W, H);
  // 夜空:地平線へ向かって明るい紫になる。境目は横長の筆あと(たなびく雲)でつなぐ
  const edge = [0, 13, 24, 34, 44, 54];
  G.rect(0, 0, W, H, SKY[0]);
  for (let i = 1; i < SKY.length; i++) G.rect(0, edge[i], W, H - edge[i], SKY[i]).streak(edge[i] - 5, 5, SKY[i], 60 + i, 34);
  // 星は上の暗い所だけ。大きい星は数えるほど
  for (let i = 0; i < 34; i++) {
    const x = Math.floor(hash(i, 1) * W), y = Math.floor(hash(i, 2) ** 1.4 * 26);
    G.px(x, y, i % 5 === 0 ? STAR : STAR_D);
  }
  for (const [x, y] of [[34, 9], [122, 5]]) G.rect(x - 1, y, 3, 1, STAR_D).rect(x, y - 1, 1, 3, STAR_D).px(x, y, STAR);
  // 月(右下に影、海の模様)
  const mx = 166, my = 18;
  G.disc(mx, my, 10, 10, (x, y) => ((x - mx + 3) ** 2 + (y - my + 3) ** 2 > 90 ? MOON[1] : MOON[0]));
  G.disc(mx - 3, my - 3, 2.4, 2, MOON[1]).disc(mx + 3, my + 1, 1.6, 1.6, MOON[1]).rect(mx - 3, my + 4, 3, 1, MOON[1]);
  // 月にかかる細い雲
  G.rect(mx - 17, my + 5, 20, 1, SKY[2]).rect(mx - 12, my + 6, 24, 1, SKY[2]).rect(mx - 4, my + 7, 21, 1, SKY[2]);

  // いちばん遠い層(空に溶ける紫の影。窓は少し)
  const haze: TowerInk = { face: SKY[3], side: SKY[2], edge: SKY[4], lit: [SKY[5]] };
  for (const [x, t, w] of [[2, 26, 20], [27, 17, 11], [50, 28, 22], [84, 21, 13], [104, 27, 24], [136, 13, 10], [156, 28, 20], [198, 20, 14]] as const) {
    tower(G, x, t, w, 120, haze, { seed: x, on: 0.5, win: [1, 1] });
  }
  // 中の層(正面が月に照らされ、右の面が暗い)
  const mid: TowerInk = { face: CONC[3], side: SKY[1], edge: CONC[2], lit: [LIT_O, LIT_Y] };
  for (const [x, t, w] of [[12, 21, 16], [36, 31, 18], [66, 12, 17], [92, 33, 18], [118, 20, 18], [142, 34, 18], [178, 18, 20], [204, 32, 18]] as const) {
    tower(G, x, t, w, H, mid, { seed: x + 7, on: 0.45, side: 5 });
  }
  // 屋上:段のついた塔、アンテナ、赤い灯
  G.rect(15, 18, 9, 3, CONC[3]).rect(15, 18, 9, 1, CONC[2]);
  G.rect(69, 8, 8, 4, CONC[3]).rect(69, 8, 8, 1, CONC[2]).rect(73, 1, 1, 7, CONC[3]).rect(71, 4, 5, 1, CONC[3]).px(73, 0, BEACON);
  G.rect(183, 9, 1, 9, CONC[3]).px(183, 8, BEACON).rect(187, 15, 6, 3, CONC[3]).rect(187, 15, 6, 1, CONC[2]);
  // 手前の層(ほとんど黒。給水塔の影)
  const near: TowerInk = { face: SKY[1], side: SKY[0], edge: SKY[2], lit: [LIT_Y, LIT_O] };
  for (const [x, t, w] of [[-8, 53, 30], [24, 60, 26], [54, 50, 26], [82, 62, 34], [118, 52, 26], [146, 58, 30], [178, 49, 28]] as const) {
    tower(G, x, t, w, H, near, { seed: x + 31, on: 0.3, cell: [4, 6], win: [2, 3], side: 6 });
  }
  for (const [x, y] of [[60, 50], [186, 49]]) {
    G.rect(x + 1, y - 9, 7, 6, SKY[1]).rect(x + 2, y - 11, 5, 2, SKY[1]).rect(x + 1, y - 9, 1, 6, SKY[2]).rect(x + 1, y - 3, 1, 3, SKY[1]).rect(x + 7, y - 3, 1, 3, SKY[1]);
  }
  return G.g;
}

// =====================================================================
// 手前の建物の壁 648×130(上の空は透明)
// =====================================================================
function bricks(G: Wrap, x0: number, y0: number, w: number, h: number, pal: string[], seed: number): void {
  for (let y = y0; y < y0 + h; y++) {
    const row = Math.floor((y - y0) / 4), inRow = (y - y0) % 4;
    const off = row % 2 ? 4 : 0;
    for (let x = x0; x < x0 + w; x++) {
      const bx = Math.floor((x - x0 + off) / 8), inB = (x - x0 + off) % 8;
      let c: string;
      if (inRow === 3 || inB === 7) c = pal[3];
      else {
        // 色のちがうれんがは、いくつかまとまって出る(1つずつばらばらにしない)
        const r = hash(bx, row, seed) * 0.55 + hash(bx >> 2, row >> 2, seed + 5) * 0.45;
        c = r > 0.7 ? pal[0] : r < 0.27 ? pal[2] : pal[1];
        // れんがの上のふちに光、右下に影(1つずつの形が読めるように)
        if (inRow === 0 && inB < 6 && c === pal[1]) c = pal[0];
        if (inRow === 2 && inB >= 4 && c === pal[1]) c = pal[2];
        if (inRow === 2 && c === pal[0]) c = pal[1];
      }
      G.px(x, y, c);
    }
  }
  // 足もとは暗い
  G.tone(x0, y0 + h - 20, w, 20, SHADE, (x, y) => y > y0 + h - 14 || (y > y0 + h - 18 && hash(x >> 3, y >> 2, seed) > 0.5));
}

/** 建物の角の石積み。長い石と短い石をかわるがわる積む。dir は石がのびる向き */
function quoins(G: Wrap, x: number, y0: number, y1: number, dir: 1 | -1): void {
  for (let y = y0, k = 0; y < y1; y += 8, k++) {
    const w = k % 2 ? 6 : 9, h = Math.min(7, y1 - y), sx = dir > 0 ? x : x - w;
    G.rect(sx, y, w, h, CONC[1]).rect(sx, y, w, 1, CONC[0]).rect(sx, y + h - 1, w, 1, CONC[2]).rect(sx + w - 1, y + 1, 1, h - 1, CONC[2]);
    G.rect(sx, y + h, w, 1, CONC[3]);
  }
}

/** 壁を横切る石の帯と、その下の影 */
function stoneBand(G: Wrap, x: number, y: number, w: number): void {
  G.rect(x, y, w, 4, CONC[1]).rect(x, y, w, 1, CONC[0]).rect(x, y + 3, w, 1, CONC[2]);
  G.tone(x, y + 4, w, 3, SHADE);
}

function concrete(G: Wrap, x0: number, y0: number, w: number, h: number): void {
  // 打ちっぱなしのパネル(48×22)。パネルごとに少しだけ明るさを変え、継ぎ目の下と左に光を入れる
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const lx = (x - x0) % 48, ly = (y - y0) % 22;
    let c = CONC[2];
    if (ly === 0 || lx === 0) c = CONC[3];
    else if (ly === 1 || lx === 1) c = CONC[1];
    // 型わくを止めた穴(決まった並び)
    else if ((lx === 12 || lx === 36) && (ly === 6 || ly === 16)) c = CONC[3];
    else if ((lx === 12 || lx === 36) && (ly === 7 || ly === 17)) c = CONC[1];
    G.px(x, y, c);
  }
  // いくつかのパネルは、左上のすみにだけ明るい面を置く(月の光の当たり方の差)
  for (let j = 0; j < h / 22; j++) for (let i = 0; i < w / 48; i++) {
    if (hash(i, j, 5) < 0.55) continue;
    const bx = x0 + i * 48 + 2, by = y0 + j * 22 + 2;
    for (let k = 0; k < 9; k++) G.rect(bx, by + k, Math.min(27 - k * 3, x0 + w - bx), 1, CONC[1]);
  }
  // 雨だれのしみ(継ぎ目から下へ細くなる)
  for (const [i, j, dx, len] of [[0, 1, 22, 14], [1, 3, 30, 12], [2, 0, 20, 15], [3, 2, 40, 16], [3, 4, 8, 12], [4, 1, 9, 13], [0, 4, 40, 12], [2, 3, 6, 10]] as const) {
    const sx = x0 + i * 48 + dx, sy = y0 + j * 22 + 1;
    G.rect(sx, sy, 4, 3, CONC[3]).rect(sx, sy + 3, 1, len - 3, CONC[3]).rect(sx + 2, sy + 3, 1, Math.floor(len / 2), CONC[3]);
  }
  G.tone(x0, y0 + h - 16, w, 16, SHADE);
}

function cornice(G: Wrap, x: number, y: number, w: number): void {
  G.rect(x - 2, y - 1, w + 4, 1, OUTLINE);
  G.rect(x - 2, y, w + 4, 5, CONC[1]).rect(x - 2, y, w + 4, 1, METAL[0]).rect(x - 2, y + 1, w + 4, 1, CONC[0]).rect(x - 2, y + 4, w + 4, 1, CONC[2]);
  // 持ち送り(ひさしを支える小さな石)と、壁に落ちる影
  G.tone(x, y + 5, w, 5, SHADE).tone(x, y + 5, w, 2, SHADE);
  for (let i = 3; i < w - 3; i += 9) G.rect(x + i, y + 5, 4, 3, CONC[2]).rect(x + i, y + 5, 1, 3, CONC[1]).rect(x + i, y + 8, 4, 1, OUTLINE);
}

function drainPipe(G: Wrap, x: number, y0: number, y1: number): void {
  G.tone(x + 4, y0, 2, y1 - y0, SHADE);
  G.rect(x, y0, 3, y1 - y0, METAL[1]).rect(x, y0, 1, y1 - y0, METAL[0]).rect(x + 2, y0, 1, y1 - y0, METAL[2]);
  G.rect(x - 1, y0, 1, y1 - y0, OUTLINE).rect(x + 3, y0, 1, y1 - y0, OUTLINE);
  for (let y = y0 + 8; y < y1; y += 22) G.rect(x - 1, y, 5, 3, METAL[2]).rect(x - 1, y, 5, 1, METAL[0]).rect(x - 1, y + 3, 5, 1, OUTLINE);
  // 上の受けますと、下の曲がり
  G.rect(x - 2, y0, 7, 4, METAL[1]).rect(x - 2, y0, 7, 1, METAL[0]).rect(x - 1, y0 + 4, 5, 1, OUTLINE);
  G.rect(x, y1 - 3, 7, 3, METAL[1]).rect(x, y1 - 3, 7, 1, METAL[0]).rect(x + 7, y1 - 3, 1, 3, OUTLINE);
}

/** 扉の上の電灯。light は下の壁へひろがる光(壁の色を明るくする)で、扉より先に描く */
function lampLight(G: Wrap, x: number, y: number, len: number): void {
  G.tone(x - 26, y + 2, 53, len, LAMP, (px, py) => Math.abs(px - x) < 5 + (py - y) * 0.75);
  G.tone(x - 26, y + 2, 53, Math.round(len * 0.45), LAMP, (px, py) => Math.abs(px - x) < 3 + (py - y) * 0.5);
}
function lamp(G: Wrap, x: number, y: number): void {
  G.rect(x - 5, y - 1, 10, 3, DOOR[1]).rect(x - 5, y - 1, 10, 1, DOOR[0]).rect(x - 3, y - 2, 6, 1, DOOR[1]);
  G.rect(x - 3, y - 3, 6, 1, OUTLINE).rect(x - 6, y - 1, 1, 3, OUTLINE).rect(x + 5, y - 1, 1, 3, OUTLINE).rect(x - 5, y - 2, 2, 1, OUTLINE).rect(x + 3, y - 2, 2, 1, OUTLINE);
  G.rect(x - 4, y + 2, 8, 2, MOON[0]).rect(x - 3, y + 4, 6, 1, LIT_Y);
}

function door(G: Wrap, x: number, y: number): void {
  const w = 26, h = 41;
  // 石のわくと、上の小さなひさし
  G.rect(x - 4, y - 4, w + 8, h + 4, CONC[1]).rect(x - 4, y - 4, 1, h + 4, CONC[0]).rect(x + w + 3, y - 4, 1, h + 4, CONC[2]);
  G.rect(x - 6, y - 6, w + 12, 3, CONC[1]).rect(x - 6, y - 6, w + 12, 1, METAL[0]).rect(x - 6, y - 3, w + 12, 1, OUTLINE);
  G.outlineRect(x, y, w, h).rect(x, y, w, h, DOOR[1]);
  G.rect(x, y, 1, h, DOOR[0]).rect(x + w - 1, y, 1, h, DOOR[2]).rect(x, y, w, 2, DOOR[2]);
  // へこんだ板2枚:上と左が影、下と右が光
  for (const [py, ph] of [[5, 14], [23, 14]]) {
    G.rect(x + 3, y + py, w - 6, ph, DOOR[1]).rect(x + 3, y + py, w - 6, 1, DOOR[2]).rect(x + 3, y + py, 1, ph, DOOR[2]);
    G.rect(x + 3, y + py + ph, w - 6, 1, DOOR[0]).rect(x + w - 3, y + py, 1, ph + 1, DOOR[0]);
  }
  // のぞき窓(中の明かり)、取っ手、けとばし板
  G.rect(x + 9, y + 8, 8, 6, LIT_O).rect(x + 9, y + 8, 8, 2, LIT_Y).outlineRect(x + 9, y + 8, 8, 6).rect(x + 13, y + 8, 1, 6, OUTLINE);
  G.rect(x + w - 6, y + 20, 3, 2, METAL[0]).rect(x + w - 6, y + 22, 3, 1, OUTLINE);
  G.rect(x + 2, y + h - 4, w - 4, 3, METAL[2]).rect(x + 2, y + h - 4, w - 4, 1, METAL[1]);
  // 段
  G.rect(x - 4, y + h - 1, w + 8, 3, CONC[1]).rect(x - 4, y + h - 1, w + 8, 1, CONC[0]);
}

function window(G: Wrap, x: number, y: number, lit: boolean, seed: number): void {
  // 窓台の下と右に落ちる影、上にれんがのまぐさ
  G.tone(x + 1, y + 32, 24, 4, SHADE).tone(x + 23, y + 4, 2, 28, SHADE);
  if (lit) G.tone(x - 1, y + 36, 26, 3, LAMP, (px) => px > x + 1 && px < x + 22);
  G.blit(windowGrid(lit ? 'lit' : 'dark', seed), x, y);
  G.outlineRect(x + 2, y + 3, 20, 25);
}

function acUnit(G: Wrap, x: number, y: number): void {
  G.tone(x + 1, y + 11, 18, 4, SHADE).tone(x + 17, y + 2, 2, 10, SHADE);
  G.rect(x, y, 16, 10, METAL[1]).rect(x, y, 16, 1, METAL[0]).rect(x, y, 1, 10, METAL[0]).rect(x, y + 9, 16, 1, METAL[2]);
  for (let i = 0; i < 3; i++) G.rect(x + 2, y + 2 + i * 2, 5, 1, CONC[2]);
  // 丸い羽根
  G.disc(x + 11, y + 4.5, 3.4, 3.4, CONC[2]).px(x + 11, y + 4, METAL[0]).rect(x + 9, y + 3, 2, 1, CONC[3]).rect(x + 12, y + 6, 2, 1, CONC[3]);
  G.outlineRect(x, y, 16, 10);
  // 配管と、したたる水のあと
  G.rect(x + 13, y + 11, 1, 9, CONC[1]).rect(x + 3, y + 11, 1, 7, CONC[3]).rect(x + 4, y + 11, 1, 3, CONC[3]);
}

/** ネオンの管の下に、壁へかかる光(桃色)。近くほどしっかり、遠くは1ドットおきの筆あと */
function neonGlow(G: Wrap, x: number, y: number, w: number, h: number): void {
  G.tone(x - 9, y - 6, w + 18, h + 12, NEON, (px, py) => {
    const dx = Math.max(x - px, px - (x + w - 1), 0), dy = Math.max(y - py, py - (y + h - 1), 0);
    const d = Math.hypot(dx, dy * 1.3);
    return d < 5 || (d < 8.5 && py % 2 === 0);
  });
}

function neonHeart(G: Wrap, x: number, y: number): void {
  neonGlow(G, x, y, 22, 44);
  // 縦長の看板の箱と、ハートと矢印のネオン
  G.rect(x, y, 22, 44, BRICK2[3]).outlineRect(x, y, 22, 44);
  G.rect(x, y, 22, 1, BRICK2[0]).rect(x, y, 1, 44, BRICK2[1]).rect(x + 21, y + 1, 1, 43, BRICK2[2]).rect(x + 1, y + 43, 21, 1, BRICK2[2]);
  const heart = ['.##...##.', '#..#.#..#', '#...#...#', '#.......#', '#.......#', '.#.....#.', '..#...#..', '...#.#...', '....#....'];
  heart.forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') G.px(x + 7 + i, y + 7 + j, PINK); }));
  G.px(x + 8, y + 7, PINK_C).px(x + 7, y + 8, PINK_C).px(x + 7, y + 9, PINK_C).px(x + 13, y + 7, PINK_C);
  // 矢印
  G.rect(x + 5, y + 26, 12, 2, CYAN).line(x + 12, y + 22, x + 16, y + 26, CYAN).line(x + 12, y + 31, x + 16, y + 27, CYAN).rect(x + 5, y + 26, 6, 1, STAR);
  for (let i = 0; i < 4; i++) G.rect(x + 4 + i * 4, y + 36, 2, 2, i % 2 ? CYAN : PINK);
  // 腕金
  G.rect(x - 6, y + 6, 5, 2, METAL[2]).rect(x - 6, y + 6, 5, 1, METAL[1]).rect(x - 6, y + 36, 5, 2, METAL[2]).rect(x - 6, y + 36, 5, 1, METAL[1]);
}

function shutter(G: Wrap, x: number, y: number, w: number, h: number): void {
  // しまのひさし(布。下のふちは波の形)と、落ちる影
  G.rect(x - 3, y - 11, w + 6, 2, METAL[1]).rect(x - 3, y - 11, w + 6, 1, METAL[0]);
  for (let i = -3; i < w + 3; i++) {
    const red = Math.floor((i + 3) / 6) % 2 === 0, k = (i + 3) % 6;
    G.rect(x + i, y - 9, 1, 3, red ? BRICK[0] : METAL[0]).rect(x + i, y - 6, 1, 4 + (k > 0 && k < 5 ? 1 : 0), red ? BRICK[1] : CONC[0]);
  }
  G.rect(x - 4, y - 11, 1, 9, OUTLINE).rect(x + w + 3, y - 11, 1, 9, OUTLINE).rect(x - 3, y - 12, w + 6, 1, OUTLINE);
  // シャッターの板(1枚ごとに、上が光、下が影)
  for (let j = 0; j < h; j++) G.rect(x, y + j, w, 1, j % 4 === 3 ? CONC[2] : j % 4 === 0 ? METAL[1] : CONC[1]);
  G.outlineRect(x, y, w, h);
  for (let i = -3; i < w + 3; i++) if (!G.get(x + i, y - 1) || i % 6 !== 0) G.px(x + i, y - 1, OUTLINE);
  G.tone(x, y, w, 5, SHADE);
  G.rect(x + w / 2 - 4, y + h - 5, 8, 2, OUTLINE).rect(x + w / 2 - 4, y + h - 4, 8, 1, METAL[0]);
  // 落書き(文字でない形):星と波
  const gx = x + 8, gy = y + 14;
  for (let i = 0; i < 20; i++) G.rect(gx + i, gy + Math.round(Math.sin(i * 0.65) * 3), 1, 3, i % 7 < 4 ? CYAN : DOOR[0]);
  G.line(gx + 24, gy - 4, gx + 32, gy + 4, PINK).line(gx + 32, gy - 4, gx + 24, gy + 4, PINK).line(gx + 25, gy - 4, gx + 33, gy + 4, BRICK2[0]);
}

/** 非常階段:格子の踊り場、手すり、ななめの階段。壁に影を落とす */
function fireEscape(G: Wrap, x: number, y: number, w = 46): void {
  G.tone(x + 2, y + 4, w, 5, SHADE);
  G.rect(x, y, w, 1, METAL[1]).rect(x, y + 1, w, 2, OUTLINE);
  for (let i = 2; i < w; i += 4) G.rect(x + i, y + 1, 2, 1, METAL[2]);
  G.rect(x, y - 11, w, 1, METAL[1]).rect(x, y - 10, w, 1, OUTLINE);
  for (let i = 0; i <= w; i += 5) G.rect(x + Math.min(i, w - 1), y - 10, 1, 10, METAL[2]);
  // はしご
  for (let j = 4; j < 32; j += 4) G.rect(x + w - 13, y + j, 7, 1, METAL[2]);
  G.rect(x + w - 14, y + 3, 1, 30, METAL[1]).rect(x + w - 6, y + 3, 1, 30, METAL[1]).tone(x + w - 12, y + 3, 1, 30, SHADE);
  // 踊り場を支える腕
  G.line(x + 2, y + 9, x + 8, y + 3, METAL[2]).line(x + w - 22, y + 9, x + w - 16, y + 3, METAL[2]);
}

function waterTank(G: Wrap, x: number, y: number): void {
  // 屋上の給水塔(木のおけ。左に月の光)
  G.poly([[x - 1, y + 5], [x + 8, y - 1], [x + 17, y + 5]], CONC[2]).line(x - 1, y + 5, x + 7, y, CONC[1]);
  G.rect(x, y + 5, 16, 12, CONC[3]).rect(x, y + 5, 5, 12, CONC[2]).rect(x, y + 5, 1, 12, CONC[1]);
  for (const j of [7, 14]) G.rect(x, y + j, 16, 1, OUTLINE).rect(x, y + j, 5, 1, CONC[3]);
  for (const lx of [x + 1, x + 7, x + 13]) G.rect(lx, y + 17, 2, 12, CONC[3]).rect(lx, y + 17, 1, 12, CONC[2]);
  G.line(x + 2, y + 28, x + 14, y + 18, CONC[3]);
}

/** 建物のすき間の奥:左右の壁が奥へせばまり、つきあたりの壁に小さな明かり */
function gap(G: Wrap, x: number, y: number, w: number, bottom: number): void {
  G.rect(x, y, w, bottom - y, CONC[3]);
  for (let j = y + 5; j < bottom; j += 5) G.rect(x, j, w, 1, SKY[1]);
  G.rect(x, y, w, 1, CONC[2]).rect(x, y + 1, w, 1, CONC[1]);
  const cx = x + Math.floor(w / 2);
  // つきあたりの窓と、裸の電球の明かり
  G.rect(cx - 4, y + 9, 8, 10, LIT_O).rect(cx - 4, y + 9, 8, 3, LIT_Y).outlineRect(cx - 4, y + 9, 8, 10).rect(cx, y + 9, 1, 10, OUTLINE).rect(cx - 5, y + 20, 10, 1, CONC[1]);
  G.poly([[cx, bottom - 34], [cx + 7, bottom - 12], [cx - 7, bottom - 12]], (px, py) => (G.get(px, py) === SKY[1] ? CONC[3] : CONC[2])).rect(cx - 1, bottom - 36, 2, 3, MOON[0]).rect(cx - 2, bottom - 37, 4, 1, OUTLINE);
  // 奥の地面(手前へ広がる)と、左右の壁の横の面
  G.poly([[cx - 5, bottom - 14], [cx + 5, bottom - 14], [x + w + 1, bottom + 1], [x - 1, bottom + 1]], CONC[2]);
  G.poly([[cx - 3, bottom - 14], [cx + 2, bottom - 14], [cx + 4, bottom + 1], [cx - 6, bottom + 1]], CONC[1]);
  for (let j = y; j < bottom; j++) {
    const near = 3 + Math.max(0, Math.round((bottom - 12 - j) * 0.02));
    G.rect(x, j, near, 1, OUTLINE).rect(x + w - near, j, near, 1, OUTLINE);
  }
}

/** 破れたポスター(絵だけ) */
function poster(G: Wrap, x: number, y: number, bg: string, fg: string): void {
  G.tone(x + 1, y + 1, 12, 16, SHADE);
  G.rect(x, y, 11, 15, bg).rect(x, y, 11, 1, METAL[0]).rect(x + 10, y + 1, 1, 14, CONC[1]);
  G.disc(x + 5, y + 6, 3, 3, fg).rect(x + 2, y + 11, 7, 1, CONC[2]).rect(x + 2, y + 13, 5, 1, CONC[2]);
  G.px(x + 10, y + 14, null).rect(x + 9, y + 14, 2, 1, CONC[2]);
}

/** 壁の消火栓の管と、電気の箱 */
function meterBox(G: Wrap, x: number, y: number): void {
  G.rect(x + 4, y - 22, 1, 22, CONC[3]).rect(x + 3, y - 22, 1, 22, CONC[1]);
  G.tone(x + 1, y + 1, 11, 15, SHADE);
  G.rect(x, y, 10, 13, CONC[1]).rect(x, y, 10, 1, CONC[0]).rect(x, y, 1, 13, CONC[0]).rect(x + 9, y, 1, 13, CONC[2]).outlineRect(x, y, 10, 13);
  G.rect(x + 2, y + 3, 6, 4, CONC[3]).px(x + 3, y + 4, METAL[0]).rect(x + 2, y + 9, 3, 1, CONC[3]);
}

export function drawWall(): PixelGrid {
  const W = 648, H = 130, FOOT = 124;
  const G = new Wrap(W, H);
  // --- 建物A(赤れんが、x 0〜150、屋上 y=22)---
  bricks(G, 0, 22, 150, H - 22, BRICK, 1);
  quoins(G, 0, 27, FOOT, 1); quoins(G, 150, 27, FOOT, -1);
  stoneBand(G, 0, 74, 150);
  cornice(G, 0, 21, 150);
  window(G, 16, 36, true, 0); window(G, 60, 36, false, 0); window(G, 104, 36, true, 1);
  window(G, 18, 84, false, 1);
  lampLight(G, 73, 80, 42);
  door(G, 60, 89);
  lamp(G, 73, 78);
  poster(G, 102, 90, CONC[0], BRICK[1]); poster(G, 116, 94, DOOR[0], LIT_Y);
  drainPipe(G, 134, 27, FOOT);
  // 屋上:換気の筒とアンテナ
  G.rect(24, 13, 12, 7, CONC[2]).rect(24, 13, 12, 1, CONC[1]).rect(24, 13, 1, 7, CONC[1]).rect(27, 9, 6, 4, CONC[2]).rect(27, 9, 6, 1, CONC[0]).outlineRect(27, 9, 6, 3).rect(23, 12, 14, 1, OUTLINE);
  G.rect(94, 3, 1, 17, OUTLINE).rect(88, 6, 13, 1, OUTLINE).rect(90, 9, 9, 1, OUTLINE);
  // --- すき間(x 150〜174)---
  gap(G, 150, 48, 24, FOOT);
  // 物干しのひもと服
  G.line(150, 34, 162, 37, OUTLINE).line(162, 37, 174, 34, OUTLINE);
  G.rect(155, 36, 5, 7, DOOR[0]).rect(159, 37, 1, 6, DOOR[1]).rect(163, 37, 6, 5, BRICK[0]).rect(163, 41, 6, 1, BRICK[1]);
  // --- 建物B(コンクリート、高い、x 174〜392)---
  concrete(G, 174, 0, 218, H);
  G.rect(174, 0, 1, H, OUTLINE).rect(175, 0, 1, H, CONC[0]).rect(391, 0, 1, H, OUTLINE).rect(388, 0, 3, H, CONC[3]);
  neonHeart(G, 276, 22);
  window(G, 184, 8, true, 0); window(G, 228, 8, false, 1); window(G, 334, 8, true, 1);
  window(G, 184, 56, false, 0); window(G, 334, 50, true, 0);
  acUnit(G, 188, 43); acUnit(G, 312, 56);
  fireEscape(G, 216, 48);
  meterBox(G, 206, 96); poster(G, 236, 92, METAL[1], BRICK2[1]); poster(G, 250, 95, CONC[0], CYAN);
  shutter(G, 292, 97, 58, 27);
  drainPipe(G, 372, 0, FOOT);
  // --- すき間(x 392〜420):電線 ---
  gap(G, 392, 40, 28, FOOT);
  for (const [y0, dip] of [[14, 5], [21, 4], [27, 6]]) for (let i = 0; i < 28; i++) G.px(392 + i, y0 + Math.round(Math.sin((i / 27) * Math.PI) * dip), OUTLINE);
  // --- 建物C(紫がかったれんが、x 420〜648、屋上 y=32)---
  bricks(G, 420, 32, 228, H - 32, BRICK2, 2);
  waterTank(G, 470, 3);
  quoins(G, 420, 37, FOOT, 1); quoins(G, 648, 37, FOOT, -1);
  stoneBand(G, 420, 80, 228);
  // 小さなネオン(星)
  const sx = 618, sy = 60;
  neonGlowBrick(G, sx - 9, sy - 9, 19, 19);
  G.rect(sx - 9, sy - 9, 19, 19, BRICK2[3]).outlineRect(sx - 9, sy - 9, 19, 19).rect(sx - 9, sy - 9, 19, 1, BRICK2[0]).rect(sx - 9, sy - 9, 1, 19, BRICK2[1]);
  for (let i = 0; i < 10; i++) {
    const p = (k: number): [number, number] => { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 2.8 : 7; return [sx + Math.cos(a) * r, sy + 0.5 + Math.sin(a) * r]; };
    const [x0, y0] = p(i), [x1, y1] = p(i + 1);
    G.line(x0, y0, x1, y1, CYAN);
  }
  G.px(sx, sy - 7, STAR).px(sx - 1, sy - 4, STAR);
  cornice(G, 420, 31, 228);
  window(G, 436, 42, true, 1); window(G, 482, 42, false, 0); window(G, 570, 42, true, 0);
  window(G, 436, 88, true, 0); window(G, 604, 90, false, 1);
  drainPipe(G, 526, 37, FOOT);
  lampLight(G, 561, 80, 42);
  door(G, 548, 89);
  lamp(G, 561, 79);
  acUnit(G, 486, 88); poster(G, 508, 96, BRICK[0], METAL[0]);
  // 屋上:換気扇の箱と手すり
  G.rect(560, 20, 20, 10, CONC[2]).rect(560, 20, 20, 1, CONC[1]).rect(560, 20, 1, 10, CONC[1]).outlineRect(560, 20, 20, 10).rect(564, 23, 12, 1, CONC[3]).rect(564, 26, 12, 1, CONC[3]);
  G.rect(600, 23, 44, 1, CONC[2]);
  for (let x = 600; x <= 644; x += 11) G.rect(x, 23, 1, 7, CONC[2]);
  // 壁のすそ(地面に隠れる)
  G.rect(0, FOOT, W, H - FOOT, OUTLINE);
  return G.g;
}

/** 水色のネオンの、れんがの壁へかかる光 */
function neonGlowBrick(G: Wrap, x: number, y: number, w: number, h: number): void {
  G.tone(x - 7, y - 5, w + 14, h + 10, { [BRICK2[1]]: CONC[1], [BRICK2[2]]: CONC[2], [BRICK2[0]]: CONC[0], [BRICK2[3]]: CONC[3] }, (px, py) => {
    const dx = Math.max(x - px, px - (x + w - 1), 0), dy = Math.max(y - py, py - (y + h - 1), 0);
    return Math.hypot(dx, dy * 1.3) < 5.5;
  });
}

// =====================================================================
// 地面 648×90(y=124〜214に置く)
// =====================================================================
export function drawGround(): PixelGrid {
  const W = 648, H = 90;
  const G = new Wrap(W, H);
  // 壁ぎわの影
  G.rect(0, 0, W, 6, OUTLINE);
  // 歩道(奥)。板石を2列に並べ、上のふちに光、下のふちに影。板ごとに少し色を変える
  const walkTop = 6, walkBot = 22;
  for (const [y0, y1, off] of [[walkTop, 13, 0], [13, walkBot, 13]] as const) for (let k = 0; k < W / 27; k++) {
    const x = k * 27 + off, h = y1 - y0, slope = (j: number) => -Math.round(j / 4);
    const dark = hash(k, y0, 3) > 0.72;
    for (let j = 0; j < h; j++) {
      const c = j === 0 ? CONC[0] : j === h - 1 ? CONC[3] : dark ? CONC[2] : CONC[1];
      G.rect(x + slope(j), y0 + j, 27, 1, c).px(x + slope(j), y0 + j, CONC[3]);
      if (j > 0 && j < h - 1) G.px(x + slope(j) + 1, y0 + j, CONC[0]);
    }
  }
  G.tone(0, walkTop, W, 2, SHADE);
  // 欠けた板石と、しみ
  for (const [x, y, w] of [[52, 16, 6], [190, 9, 7], [334, 17, 8], [447, 9, 6], [610, 17, 7]] as const) G.rect(x, y, w, 2, CONC[2]).rect(x + 1, y + 2, w - 3, 1, CONC[2]);
  // 扉の電灯が落とす光
  for (const cx of [73, 561]) G.tone(cx - 30, walkTop, 60, walkBot - walkTop, { [CONC[1]]: CONC[0], [CONC[2]]: CONC[1], [CONC[0]]: METAL[0] }, (x, y) => Math.abs(x - cx + (y - walkTop) / 4) < 13 + (y - walkTop) * 0.6);
  // 縁石(上の面は明るく、横の面は暗い)
  G.rect(0, walkBot, W, 1, METAL[0]).rect(0, walkBot + 1, W, 1, CONC[0]).rect(0, walkBot + 2, W, 3, CONC[2]).rect(0, walkBot + 5, W, 1, OUTLINE);
  for (let x = 0; x < W; x += 36) G.rect(x, walkBot, 1, 5, CONC[3]).rect(x + 1, walkBot + 1, 1, 4, CONC[1]);

  // 車道。みぞの影 → 明るい面 → 手前は暗く。境目は横長の筆あと
  const roadTop = walkBot + 6;
  G.rect(0, roadTop, W, H - roadTop, ROAD[1]).rect(0, roadTop, W, 3, ROAD[2]);
  for (let x = 0; x < W; x += 1) if (hash(x >> 4, 1, 9) > 0.45) G.px(x, roadTop + 3, ROAD[2]);
  G.streak(66, 11, ROAD[2], 71, 46).rect(0, 77, W, H - 77, ROAD[2]);
  // タイヤで磨かれた2本のすじ(短く切れる明るい筆あと)
  for (const [y, n] of [[38, 13], [55, 11]] as const) for (let i = 0; i < n; i++) {
    const x = Math.floor(((i + hash(i, y, 4) * 0.7) / n) * W), l = 9 + Math.floor(hash(i, y, 5) * 14);
    G.rect(x, y, l, 1, ROAD[0]).rect(x + 5, y + 1, l - 3, 1, ROAD[0]);
  }
  // ざらつき:小石の粒。奥は小さく、手前は大きく。上が光で下が影
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(hash(i, 3, 31) * W), y = roadTop + 5 + Math.floor(hash(i, 4, 31) * (H - roadTop - 7));
    const near = y > 66, len = y > 50 ? 3 : 2;
    G.rect(x, y, len, 1, near ? ROAD[1] : ROAD[0]).rect(x + 1, y + 1, len, 1, near ? ROAD[3] : ROAD[2]);
  }
  // 掘り返して埋めたあと(ななめの四角。1段暗い面と、継ぎ目のタール)
  const patch = (x: number, y: number, w: number, h: number) => {
    for (let j = 0; j < h; j++) {
      const s = -Math.round(j / 3);
      G.rect(x + s, y + j, w, 1, j === 0 || j === h - 1 ? ROAD[3] : ROAD[2]).px(x + s, y + j, ROAD[3]).px(x + s + w - 1, y + j, ROAD[3]);
      if (j === 1) G.rect(x + s + 1, y + j, w - 3, 1, ROAD[1]);
    }
    G.rect(x - Math.round(h / 3), y + h, w, 1, ROAD[0]);
  };
  patch(210, 36, 46, 11); patch(566, 50, 40, 13); patch(24, 38, 30, 8);
  // 排水の格子(縁石の下)
  for (const gx of [112, 316, 522]) {
    G.rect(gx - 1, roadTop, 22, 6, OUTLINE).rect(gx, roadTop, 20, 1, METAL[2]);
    for (let i = 1; i < 20; i += 4) G.rect(gx + i, roadTop + 1, 2, 4, METAL[2]).rect(gx + i, roadTop + 1, 1, 4, METAL[1]);
  }
  // マンホール(二重の輪と、井げたの模様。左上に光)
  const manhole = (cx: number, cy: number) => {
    G.disc(cx, cy, 16, 6, ROAD[3]).disc(cx, cy, 15, 5, CONC[1]).disc(cx, cy, 12.5, 3.8, CONC[2]);
    G.disc(cx, cy, 15, 5, (x, y) => (y < cy - 2 && x < cx + 4 && G.get(x, y) === CONC[1] ? METAL[1] : null));
    for (let j = -3; j <= 3; j++) for (let i = -11; i <= 11; i++) if (((i + 20) >> 1) % 3 === (j + 6) % 3 && (i / 12) ** 2 + (j / 3.6) ** 2 < 0.9) G.px(cx + i, cy + j, CONC[1]);
    G.rect(cx - 10, cy + 7, 20, 1, ROAD[1]);
  };
  manhole(180, 58);
  manhole(470, 72);
  // 水たまり(空の紫と、ネオンの桃色と水色が縦にのびて映る)。上のふちは影、下のふちは光
  const puddle = (blobs: readonly (readonly [number, number, number, number])[], glints: readonly (readonly [number, string])[]) => {
    const inside = (x: number, y: number) => blobs.some(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1);
    const xs = blobs.flatMap(([cx, , rx]) => [cx - rx, cx + rx]), ys = blobs.flatMap(([, cy, , ry]) => [cy - ry, cy + ry]);
    const x0 = Math.floor(Math.min(...xs)) - 1, x1 = Math.ceil(Math.max(...xs)) + 1, y0 = Math.floor(Math.min(...ys)) - 1, y1 = Math.ceil(Math.max(...ys)) + 1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (!inside(x, y)) { if (inside(x, y - 1)) G.px(x, y, ROAD[0]); continue; }
      let c = y < y0 + 4 ? SKY[1] : SKY[2];
      for (const [gx, gc] of glints) {
        const w = 2 + ((y * 7 + gx) % 3);
        if (x >= gx - w + ((y >> 1) % 2) && x < gx + w && (y - y0) % 3 !== 2) c = Math.abs(x - gx) > 1 && gc === PINK ? BRICK2[0] : gc;
      }
      if (!inside(x, y - 1)) c = ROAD[3];
      G.px(x, y, c);
    }
  };
  puddle([[288, 45, 17, 4], [304, 47, 13, 3], [276, 47, 9, 2.5]], [[286, PINK], [300, CYAN]]);
  puddle([[598, 77, 20, 4.5], [616, 79, 14, 4], [580, 79, 9, 2.6]], [[602, PINK], [618, CYAN]]);
  puddle([[94, 74, 15, 3.6], [82, 76, 9, 2.4]], [[92, LIT_O]]);
  // ひび:折れ線の幹から枝が出る。線の下にだけ光
  const crack = (pts: readonly (readonly [number, number])[]) => {
    for (let i = 1; i < pts.length; i++) G.line(pts[i - 1][0], pts[i - 1][1] + 1, pts[i][0], pts[i][1] + 1, pts[i][1] > 68 ? ROAD[1] : ROAD[0]);
    for (let i = 1; i < pts.length; i++) G.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], ROAD[3]);
  };
  crack([[118, 40], [126, 42], [131, 47], [141, 48], [147, 54]]); crack([[131, 47], [125, 51], [122, 56]]); crack([[141, 48], [150, 45]]);
  crack([[372, 58], [383, 60], [389, 66], [402, 68], [409, 75], [421, 77]]); crack([[389, 66], [380, 71], [377, 78]]); crack([[402, 68], [414, 63], [419, 64]]);
  crack([[4, 58], [14, 62], [20, 60], [30, 66]]); crack([[14, 62], [11, 68], [16, 73]]);
  crack([[534, 38], [541, 42], [552, 42]]); crack([[541, 42], [537, 47]]);
  // 落ちている物(新聞、つぶれた缶)
  G.rect(438, 41, 8, 3, METAL[0]).rect(440, 40, 7, 1, STAR).rect(439, 42, 5, 1, CONC[1]).rect(438, 44, 8, 1, ROAD[3]);
  G.rect(338, 80, 5, 2, BRICK[0]).px(338, 80, STAR).rect(338, 82, 6, 1, ROAD[3]);
  G.rect(236, 14, 4, 2, METAL[0]).rect(236, 16, 5, 1, CONC[3]);
  return G.g;
}
