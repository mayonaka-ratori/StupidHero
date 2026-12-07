import { describe, expect, it } from 'vitest';
import { cropFor } from './clipMath';

// 幅20、高さ30の絵。原点は足もと(真ん中の下)
const sprite = (x: number, y: number, scale = 1) => ({
  x, y, scaleX: scale, scaleY: scale, displayOriginX: 10, displayOriginY: 30, frame: { realWidth: 20, realHeight: 30 }
});
const R = { x: 0, y: 0, w: 100, h: 50 };

describe('cropFor', () => {
  it('四角に全部入るなら切り抜かない', () => {
    expect(cropFor(sprite(50, 40), R)).toBeNull();
  });
  it('上にはみ出した所だけを切る(ボスの頭)', () => {
    expect(cropFor(sprite(50, 20), R)).toEqual({ x: 0, y: 10, w: 20, h: 20 });
  });
  it('右にはみ出した所だけを切る', () => {
    expect(cropFor(sprite(95, 40), R)).toEqual({ x: 0, y: 0, w: 15, h: 30 });
  });
  it('四角の外にいるなら何も見せない', () => {
    expect(cropFor(sprite(200, 40), R)).toMatchObject({ w: 0 });
  });
  it('拡大した絵は、絵の中の座標(拡大前)で返す', () => {
    // 2倍で幅40、高さ60。足もとが y=50 なので、上の10ドット(絵の中では5ドット)が切れる
    expect(cropFor(sprite(50, 50, 2), R)).toEqual({ x: 0, y: 5, w: 20, h: 25 });
  });
});
