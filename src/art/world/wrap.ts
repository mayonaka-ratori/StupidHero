// 背景とエフェクトを描く道具(ステージ1〜4で共通)。横が折り返す格子 Wrap と、決まった乱数 hash、市松模様の dith。

import { OUTLINE, PixelGrid } from '../lib';

/** 決まった乱数(同じ入力で同じ値) */
export const hash = (x: number, y: number, s = 0): number => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** 市松模様の黒いほうのマスか */
export const dith = (x: number, y: number): boolean => (x + y) % 2 === 0;

/** 塗る色。場所から決めるときは関数(null を返したドットは塗らない) */
export type Ink = string | ((x: number, y: number) => string | null);
/** 色の置きかえの表(影や光を、下の絵の形を残したまま置くのに使う) */
export type Swap = Record<string, string>;

/** 横が折り返す格子(左右がつながる背景用) */
export class Wrap {
  readonly g: PixelGrid;
  constructor(readonly w: number, readonly h: number) { this.g = new PixelGrid(w, h); }
  px(x: number, y: number, c: string | null): this {
    x = ((Math.round(x) % this.w) + this.w) % this.w;
    this.g.px(x, Math.round(y), c);
    return this;
  }
  get(x: number, y: number): string | null { return this.g.get(((Math.round(x) % this.w) + this.w) % this.w, Math.round(y)); }
  rect(x: number, y: number, w: number, h: number, c: string | null): this {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c);
    return this;
  }
  line(x0: number, y0: number, x1: number, y1: number, c: string): this {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.px(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
    return this;
  }
  blit(src: PixelGrid, ox: number, oy: number): this {
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) if (src.cells[y][x]) this.px(ox + x, oy + y, src.cells[y][x]);
    return this;
  }
  /** 塗ったところのまわりにふち */
  outlineRect(x: number, y: number, w: number, h: number, c = OUTLINE): this {
    this.rect(x - 1, y - 1, w + 2, 1, c).rect(x - 1, y + h, w + 2, 1, c).rect(x - 1, y, 1, h, c).rect(x + w, y, 1, h, c);
    return this;
  }
  /** 多角形を塗る(ドットの真ん中が中に入れば塗る) */
  poly(pts: readonly (readonly [number, number])[], c: Ink): this {
    const ys = pts.map((p) => p[1]), xs = pts.map((p) => p[0]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) this.ink(x, y, c);
    }
    return this;
  }
  /** 楕円を塗る */
  disc(cx: number, cy: number, rx: number, ry: number, c: Ink): this {
    for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.02) this.ink(x, y, c);
    }
    return this;
  }
  /** 四角の中の色を、表の通りに置きかえる(表にない色はそのまま) */
  tone(x: number, y: number, w: number, h: number, table: Swap, when: (x: number, y: number) => boolean = () => true): this {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const c = this.get(x + i, y + j);
      if (c && table[c] && when(x + i, y + j)) this.px(x + i, y + j, table[c]);
    }
    return this;
  }
  /** 横長の筆あとで、上の色から下の色 to へ移る帯。下の行ほど筆あとが長い(市松の網目より静かに見える) */
  streak(y0: number, h: number, to: Ink, seed: number, len = 18, x0 = 0, w = this.w): this {
    for (let j = 0; j < h; j++) {
      const t = (j + 1) / (h + 1);
      for (let x = 0, k = 0; x < w; k++) {
        const run = Math.min(w - x, Math.round(len * (0.6 + hash(k, j, seed) * 0.9)));
        const on = Math.round(run * t), at = x + Math.floor(hash(k, j, seed + 1) * (run - on + 1));
        for (let i = 0; i < on; i++) this.ink(x0 + at + i, y0 + j, to);
        x += run;
      }
    }
    return this;
  }
  private ink(x: number, y: number, c: Ink): void {
    const v = typeof c === 'string' ? c : c(x, y);
    if (v) this.px(x, y, v);
  }
}

/** 夜の街のビル1つの色。side は右の横の面、off は消えた窓(省くと描かない)、lit は明かり(多く使う順) */
export interface TowerInk { face: string; side: string; edge: string; off?: string; lit: readonly string[] }

/**
 * 遠くのビルを1つ描く。左に光の当たる正面、右に暗い横の面。窓は階ごとの並びで、明かりは階の中でまとまってつく。
 * cell は窓1つぶんの間かく、win は窓の大きさ、on は明かりのついた窓の割合の目安
 */
export function tower(
  G: Wrap, x: number, top: number, w: number, bottom: number, k: TowerInk,
  o: { seed: number; side?: number; cell?: [number, number]; win?: [number, number]; on?: number }
): void {
  const side = o.side ?? Math.max(1, Math.round(w * 0.22)), fw = w - side;
  const [cw, ch] = o.cell ?? [3, 4], [ww, wh] = o.win ?? [1, 2], on = o.on ?? 0.4;
  G.rect(x, top, fw, bottom - top, k.face).rect(x + fw, top, side, bottom - top, k.side);
  G.rect(x, top, fw, 1, k.edge).rect(x, top, 1, bottom - top, k.edge);
  const n = Math.max(1, Math.floor((fw - 2) / cw)), pad = Math.floor((fw - (n * cw - (cw - ww))) / 2);
  for (let f = 0; top + 3 + f * ch + wh <= bottom; f++) {
    const y = top + 3 + f * ch;
    // 明かりのつく並び:階ごとに始まりと長さを決める。ところどころ1つだけの窓
    const run = hash(f, o.seed, 21) < on * 1.3 ? Math.ceil(hash(f, o.seed, 22) * n) : 0;
    const from = Math.floor(hash(f, o.seed, 23) * (n - run + 1));
    for (let i = 0; i < n; i++) {
      const lit = (i >= from && i < from + run) || hash(i, f, o.seed + 40) < on * 0.18;
      const c = lit ? k.lit[Math.min(k.lit.length - 1, Math.floor(hash(f, i >> 1, o.seed + 60) ** 2 * k.lit.length))] : k.off;
      if (c) G.rect(x + pad + i * cw, y, ww, wh, c);
    }
  }
}
