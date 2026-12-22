// 共通の動き(待機、歩く、驚く、吹っ飛ぶ、のびている)の関節の位置。
import type { PixelGrid } from '../lib';
import { type Face, type Look, type Pose, clonePose, drawPerson, movePose, moveUpper } from './figure';
import { bbox, rotateGrid } from './pix';

/** 立っているときの基本の形。足を開き、腕は胴から少し離して垂らす */
export const STAND: Pose = {
  head: [33, 18], face: 'normal',
  neck: [32, 19], hip: [32, 37],
  aB: { e: [41, 30], h: [41, 36] },
  aF: { e: [22, 30], h: [24, 37] },
  lB: { k: [37, 46], a: [37, 56] },
  lF: { k: [28, 47], a: [27, 56] }
};

export const withFace = (p: Pose, face: Face, extra: Partial<Pose> = {}): Pose => ({ ...clonePose(p), face, ...extra });

export function idleFrames(base: Pose): Pose[] {
  return [clonePose(base), moveUpper(base, 0, 1)];
}

/**
 * 歩く4コマ。足がつくコマで体が1ドット下がり、片足で立つコマで1ドット上がる。
 * swing は歩幅、armSwing は腕の振り、lean は前のめり
 */
export function walkFrames(base: Pose, opts: { swing?: number; armSwing?: number; lean?: number } = {}): Pose[] {
  const s = opts.swing ?? 1, as = opts.armSwing ?? 1, lean = opts.lean ?? 1;
  const hx = base.hip[0];
  const body = (dy: number): Pose => moveUpper(movePose(base, 0, dy), lean, 0);
  const swing = (p: Pose, f: [number, number], b: [number, number]): void => {
    p.aF.h = [p.aF.h[0] + f[0] * as, p.aF.h[1] + f[1] * as]; p.aF.e = [p.aF.e[0] + f[0] * 0.4 * as, p.aF.e[1]];
    p.aB.h = [p.aB.h[0] + b[0] * as, p.aB.h[1] + b[1] * as]; p.aB.e = [p.aB.e[0] + b[0] * 0.4 * as, p.aB.e[1]];
  };
  // 手前の足が前へつく。手前の腕は後ろ、奥の腕は前
  const f0 = body(1);
  f0.lF = { k: [hx + 5 * s, 47], a: [hx + 7 * s, 56], toe: -0.25 };
  f0.lB = { k: [hx + 1, 48], a: [hx - 6 * s, 54], toe: 0.6 };
  swing(f0, [-5, -2], [4, -4]);
  // 手前の足で立ち、奥の足が前へ抜ける
  const f1 = body(-1);
  f1.lF = { k: [hx, 46], a: [hx - 1, 56] };
  f1.lB = { k: [hx + 6 * s, 45], a: [hx + 2 * s, 52], toe: 0.5 };
  // 奥の足が前へつく。手前の腕は前
  const f2 = body(1);
  f2.lB = { k: [hx + 6 * s, 47], a: [hx + 8 * s, 56], toe: -0.25 };
  f2.lF = { k: [hx, 48], a: [hx - 7 * s, 54], toe: 0.6 };
  swing(f2, [7, -4], [-4, -1]);
  // 奥の足で立ち、手前の足が前へ抜ける
  const f3 = body(-1);
  f3.lB = { k: [hx + 2, 46], a: [hx + 2, 56] };
  f3.lF = { k: [hx + 4 * s, 45], a: [hx - 1 * s, 52], toe: 0.5 };
  swing(f3, [2, -1], [0, 0]);
  return [f0, f1, f2, f3];
}

/** 奥の腕を力を抜いて垂らした形(腰に手を当てて立つ人が歩くとき) */
export const armDown = (p: Pose): Pose => ({ ...clonePose(p), aB: { e: [p.neck[0] + 10, p.neck[1] + 11], h: [p.neck[0] + 10, p.neck[1] + 18] } });

/** 驚く:のけぞって両手を上げ、片足がはね上がる */
function surprisedPose(base: Pose, skirt: boolean): Pose {
  const p = clonePose(base);
  const hx = base.hip[0], ny = Math.min(base.neck[1], 20);
  p.neck = [hx - 3, ny];
  p.head = [hx - 4, ny - 1];
  p.hip = [hx + 1, 37];
  p.look = 1; p.down = false;
  p.face = 'surprised';
  p.sweat = true;
  p.aF = { e: [p.neck[0] - 13, ny + 5], h: [p.neck[0] - 12, ny - 3], hand: 'open' };
  p.aB = { e: [p.neck[0] + 13, ny + 6], h: [p.neck[0] + 14, ny - 1], hand: 'open' };
  p.lF = { k: [hx - 3, 47], a: [hx - 3, 56] };
  p.lB = skirt ? { k: [hx + 5, 45], a: [hx + 6, 53], toe: -0.4 } : { k: [hx + 8, 43], a: [hx + 9, 51], toe: -0.5 };
  return p;
}

/** 吹っ飛ぶ1コマ目:腹を打たれて、頭と肩が後ろへ持っていかれる */
function knockedPose0(base: Pose, skirt: boolean): Pose {
  const p = clonePose(base);
  const hx = base.hip[0];
  p.face = 'hurt'; p.look = 1; p.down = false;
  p.hip = [hx + 2, 37];
  p.neck = [hx - 7, 22];
  p.head = [hx - 9, 21];
  p.aF = { e: [p.neck[0] + 1, p.neck[1] + 12], h: [p.neck[0] + 8, p.neck[1] + 9], hand: 'open' };
  p.aB = { e: [p.neck[0] + 13, p.neck[1] + 6], h: [p.neck[0] + 19, p.neck[1] + 2], hand: 'open' };
  p.lF = { k: [hx + 3, 47], a: [hx - 1, 56] };
  p.lB = skirt ? { k: [hx + 7, 45], a: [hx + 11, 53], toe: -0.4 } : { k: [hx + 10, 42], a: [hx + 14, 50], toe: -0.4 };
  return p;
}

/** 吹っ飛ぶ2コマ目:手足を投げ出して宙を舞う(あとで回す) */
function knockedPose1(base: Pose, skirt: boolean): Pose {
  const p = clonePose(base);
  p.face = 'ko'; p.look = 1; p.down = false;
  p.neck = [31, 20]; p.head = [31, 19]; p.hip = [33, 37];
  p.aF = { e: [p.neck[0] - 2, p.neck[1] + 11], h: [p.neck[0] + 6, p.neck[1] + 13], hand: 'open' };
  p.aB = { e: [p.neck[0] + 13, p.neck[1] + 4], h: [p.neck[0] + 18, p.neck[1] - 1], hand: 'open' };
  p.lF = { k: [p.hip[0] + 3, 46], a: [p.hip[0] + 1, 54], toe: 0.5 };
  p.lB = skirt ? { k: [p.hip[0] + 7, 45], a: [p.hip[0] + 11, 52], toe: 0.1 } : { k: [p.hip[0] + 10, 42], a: [p.hip[0] + 15, 49], toe: 0.1 };
  return p;
}

/** のびている:あおむけ(あとで回す)。片ひざを立てて、手前の腕は頭の方へ投げ出す */
function downPose(base: Pose): Pose {
  const p = clonePose(base);
  p.face = 'ko'; p.look = 1; p.down = false;
  p.neck = [32, 19]; p.head = [33, 18]; p.hip = [32, 37];
  p.aF = { e: [p.neck[0] - 9, p.neck[1] + 1], h: [p.neck[0] - 5, p.neck[1] - 6], hand: 'open' };
  p.aB = { e: [p.neck[0] + 8, p.neck[1] + 10], h: [p.neck[0] + 4, p.neck[1] + 15] };
  p.lF = { k: [p.hip[0] + 9, 44], a: [p.hip[0] + 3, 53], toe: 0.1 };
  p.lB = { k: [p.hip[0] + 1, 47], a: [p.hip[0] + 1, 56], toe: 0.3 };
  return p;
}

/** 立ち姿を回して、宙に浮いたコマにする(体の真ん中を (32, 33) にそろえる) */
function airborne(g: PixelGrid, angle: number): PixelGrid {
  return rotateGrid(g, angle, 32, 33, 32, 33);
}

/** あおむけに倒す:左へ90度回して、体の下側を足の裏の線(y=59)にそろえる */
function lieDown(g: PixelGrid): PixelGrid {
  const r = rotateGrid(g, -Math.PI / 2, 32, 32, 32, 32);
  const b = bbox(r);
  if (!b) return r;
  const out = rotateGrid(g, -Math.PI / 2, 32, 32, 32 - Math.round((b.x0 + b.x1) / 2 - 32), 32 + (59 - b.y1));
  return out;
}

/** 行0〜5(市民と同じ動き)を描く。rows[2] は sortIdle */
export function civRows(look: Look, base: Pose, sortIdle: Pose[], opts: { walk?: Pose[]; lookFor?: (p: Pose, row: number) => Look } = {}): PixelGrid[][] {
  const L = (p: Pose, row: number) => (opts.lookFor ? opts.lookFor(p, row) : look);
  const draw = (p: Pose, row: number) => drawPerson(L(p, row), p);
  const idle = idleFrames(base).map((p) => draw(p, 0));
  const walk = (opts.walk ?? walkFrames(base)).map((p) => draw(p, 1));
  const sort = sortIdle.map((p) => draw(p, 2));
  // スカートの人は、布が横へ張り出しすぎないように、上げる足を低くする
  const skirt = look.legs === 'skirt';
  const surprised = [draw(surprisedPose(base, skirt), 3)];
  const k0 = draw(knockedPose0(base, skirt), 4);
  const k1 = airborne(draw(knockedPose1(base, skirt), 4), -1.15);
  const down = [lieDown(draw(downPose(base), 5))];
  return [idle, walk, sort, surprised, [k0, k1], down];
}
