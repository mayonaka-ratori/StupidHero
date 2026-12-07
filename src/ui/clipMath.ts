// 切り抜き(clip.ts)の計算。Phaser を使わないので、clipMath.test.ts で確かめる

export interface Box { x: number; y: number; w: number; h: number }

/** 絵 o のうち、四角 r に入る所を、絵の中の座標で返す(全部入るなら null) */
export function cropFor(o: { x: number; y: number; displayOriginX: number; displayOriginY: number; scaleX: number; scaleY: number; frame: { realWidth: number; realHeight: number } }, r: Box): Box | null {
  const W = o.frame.realWidth, H = o.frame.realHeight;
  const sx = Math.abs(o.scaleX) || 1, sy = Math.abs(o.scaleY) || 1;
  const left = o.x - o.displayOriginX * sx, top = o.y - o.displayOriginY * sy;
  const clamp = (v: number, max: number): number => Math.min(max, Math.max(0, v));
  const x0 = clamp((r.x - left) / sx, W), x1 = clamp((r.x + r.w - left) / sx, W);
  const y0 = clamp((r.y - top) / sy, H), y1 = clamp((r.y + r.h - top) / sy, H);
  if (x0 === 0 && y0 === 0 && x1 === W && y1 === H) return null;
  return { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
}
