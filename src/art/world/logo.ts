// タイトルのロゴ「STUPID HERO」200×64。太い斜体の文字に、面取り(左上が光、右下が影)と厚みをつける。
// STUPID は水色の氷、HERO は金属の金(まん中に地平線のような濃い線が映る)。
import { md, OUTLINE, PixelGrid } from '../lib';
import { Mask } from './pix';

/** 文字の形の決め方。w、h は1文字の大きさ、tx は縦の棒の太さ、ty は横の棒の太さ、cut は外の角をななめに落とす大きさ */
interface WordStyle { x: number; y: number; w: number; h: number; tx: number; ty: number; gap: number; cut: number; shear: number }

/** 角を落とした四角。corners は落とす角(左上、右上、右下、左下) */
function plate(x0: number, y0: number, x1: number, y1: number, cut: number, corners: string): (x: number, y: number) => boolean {
  return (x, y) => {
    if (x < x0 || y < y0 || x >= x1 || y >= y1) return false;
    const l = x - x0, r = x1 - 1 - x, t = y - y0, b = y1 - 1 - y;
    return !((corners.includes('a') && l + t < cut) || (corners.includes('b') && r + t < cut) || (corners.includes('c') && r + b < cut) || (corners.includes('d') && l + b < cut));
  };
}

/** 1文字の形。字の左上を (0, 0) として、そのドットが字の中かを答える */
function glyph(ch: string, s: WordStyle): { w: number; has: (x: number, y: number) => boolean } {
  const { w, h, tx, ty, cut } = s, mid = Math.floor((h - ty) / 2), in1 = Math.max(1, cut - 2);
  const all = (corners: string, bottom = h) => plate(0, 0, w, bottom, cut, corners);
  const stem = plate(0, 0, tx, h, 0, '');
  const hole = (y0: number, y1: number, corners: string) => plate(tx, y0, w - tx, y1, in1, corners);
  const bowl = (x: number, y: number) => all('bc', mid + ty)(x, y) && !hole(ty, mid, 'bc')(x, y);
  switch (ch) {
    case 'H': return { w, has: (x, y) => stem(x, y) || stem(w - 1 - x, y) || (x >= 0 && x < w && y >= mid && y < mid + ty) };
    case 'E': return { w, has: (x, y) => stem(x, y) || (y >= 0 && x >= 0 && x < w && (y < ty || (y >= h - ty && y < h))) || (x >= 0 && x < w - 3 && y >= mid && y < mid + ty) };
    case 'T': return { w, has: (x, y) => (x >= 0 && x < w && y >= 0 && y < ty) || (y >= 0 && y < h && x >= (w - tx) / 2 && x < (w + tx) / 2) };
    case 'I': return { w: tx + 4, has: (x, y) => y >= 0 && y < h && ((x >= 2 && x < tx + 2) || (x >= 0 && x < tx + 4 && (y < ty || y >= h - ty))) };
    case 'O': return { w, has: (x, y) => all('abcd')(x, y) && !hole(ty, h - ty, 'abcd')(x, y) };
    case 'D': return { w, has: (x, y) => all('bc')(x, y) && !hole(ty, h - ty, 'bc')(x, y) };
    case 'U': return { w, has: (x, y) => all('cd')(x, y) && !hole(-1, h - ty, 'cd')(x, y) };
    case 'P': return { w, has: (x, y) => stem(x, y) || bowl(x, y) };
    case 'R': return { w, has: (x, y) => stem(x, y) || bowl(x, y) || (y >= mid + ty - 1 && y < h && x >= w - tx - (y < mid + ty + 2 ? 3 : 1) && x < w - 1) };
    // S:角を落とした四角から、右上と左下の切れこみを抜く
    default: return { w, has: (x, y) => all('abcd')(x, y) && !plate(tx, ty, w + 1, mid, in1, 'ad')(x, y) && !plate(-1, mid + ty, w - tx, h - ty, in1, 'bc')(x, y) };
  }
}

/** 文字列を Mask に描く(斜体) */
function word(m: Mask, text: string, s: WordStyle): void {
  let x0 = s.x;
  for (const ch of text) {
    const g = glyph(ch, s);
    for (let y = 0; y < s.h; y++) for (let x = 0; x < g.w; x++) if (g.has(x, y)) m.set(x0 + x + Math.round((s.h - y) * s.shear), s.y + y);
    x0 += g.w + s.gap;
  }
}

/** 文字の塗り。bands は上から下への色、hi は左上のふち、lo は右下のふち、side は厚みの面(明るい、暗い)、rim は外のふち */
interface WordInk { bands: readonly (readonly [number, string])[]; hi: string; lo: string; side: readonly [string, string]; depth: number; rim: string }

function paintWord(g: PixelGrid, m: Mask, y0: number, ink: WordInk): void {
  const NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
  // 厚み(右下へ)
  const ext = new Mask(m.w, m.h);
  for (let d = 1; d <= ink.depth; d++) m.each((x, y) => ext.set(x + Math.ceil(d / 2), y + d));
  ext.subtract(m);
  const grow = (a: Mask): Mask => { const o = new Mask(a.w, a.h); a.each((x, y) => { for (const [dx, dy] of NEAR) if (!a.has(x + dx, y + dy)) o.set(x + dx, y + dy); }); return o; };
  const all = ext.clone().union(m), dark = grow(all), rim = grow(all.clone().union(dark));
  rim.each((x, y) => g.px(x, y, ink.rim));
  dark.each((x, y) => g.px(x, y, OUTLINE));
  // 厚みの面:下を向いた所は暗く、右を向いた所は明るく
  ext.each((x, y) => g.px(x, y, m.has(x - 1, y) || m.has(x - 1, y - 1) && !m.has(x, y - 1) ? ink.side[0] : ink.side[1]));
  m.each((x, y) => {
    let c = ink.bands[0][1];
    for (const [from, col] of ink.bands) if (y - y0 >= from) c = col;
    if (!m.has(x, y + 1) || !m.has(x + 1, y)) c = ink.lo;
    if (!m.has(x, y - 1) || !m.has(x - 1, y)) c = ink.hi;
    g.px(x, y, c);
  });
}

function sparkle(g: PixelGrid, x: number, y: number, r: number, c: string): void {
  for (let i = -r; i <= r; i++) { g.px(x + i, y, c); g.px(x, y + i, c); }
  const w = md(7, 7, 7), n = Math.max(1, r - 2);
  for (let i = -n; i <= n; i++) g.px(x + i, y, w).px(x, y + i, w);
  if (r > 3) g.px(x - 1, y - 1, c).px(x + 1, y - 1, c).px(x - 1, y + 1, c).px(x + 1, y + 1, c);
}

export function drawLogo(): PixelGrid {
  const W = 200, H = 64;
  const g = new PixelGrid(W, H);
  const white = md(7, 7, 7), yellow = md(7, 6, 1), cyan = md(4, 7, 7);
  const pink = md(7, 2, 5), plum = md(4, 0, 4);
  // 後ろの稲妻(桃色。上のふちが白く、下の半分が濃い)
  const bolt = new Mask(W, H);
  bolt.poly([[1, 46], [40, 22], [36, 31], [120, 12], [112, 20], [199, 14], [158, 32], [170, 33], [60, 56], [68, 47]]);
  bolt.each((x, y) => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!bolt.has(x + dx, y + dy)) g.px(x + dx, y + dy, OUTLINE); });
  bolt.each((x, y) => g.px(x, y, !bolt.has(x, y - 1) ? white : !bolt.has(x, y + 1) || !bolt.has(x, y + 2) || !bolt.has(x, y + 3) ? plum : pink));

  // STUPID(水色、小さめ)
  const m1 = new Mask(W, H);
  word(m1, 'STUPID', { x: 24, y: 2, w: 21, h: 20, tx: 6, ty: 5, gap: 5, cut: 4, shear: 0.22 });
  paintWord(g, m1, 2, {
    bands: [[0, cyan], [8, md(3, 5, 7)], [11, md(2, 3, 6)], [12, md(3, 5, 7)], [15, cyan]],
    hi: white, lo: md(2, 3, 6), side: [md(2, 3, 6), md(2, 0, 4)], depth: 2, rim: md(2, 0, 4)
  });
  // HERO(金、大きく)
  const m2 = new Mask(W, H);
  word(m2, 'HERO', { x: 12, y: 25, w: 36, h: 34, tx: 11, ty: 7, gap: 6, cut: 7, shear: 0.22 });
  paintWord(g, m2, 25, {
    bands: [[0, md(7, 7, 4)], [6, yellow], [14, md(7, 4, 0)], [18, md(5, 1, 0)], [20, md(7, 4, 0)], [23, yellow], [29, md(7, 7, 4)]],
    hi: white, lo: md(7, 4, 0), side: [md(5, 1, 0), plum], depth: 3, rim: plum
  });
  // まわりのキラキラ
  sparkle(g, 189, 8, 4, yellow);
  sparkle(g, 8, 20, 3, cyan);
  sparkle(g, 190, 52, 2, yellow);
  sparkle(g, 18, 7, 2, yellow);
  return g;
}
