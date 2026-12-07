// 絵を四角の中だけに見せる(切り抜き)。
// Phaser 3 では図形の切り抜き(GeometryMask)を使っていたが、Phaser 4 の WebGL では使えない。
// Phaser 4 の Mask フィルターは、高解像度の仕組み(hires.ts)のカメラの拡大と合わず位置がずれるうえ、
// 絵ごとに描き直す手間がかかる。そこで、絵ごとに見せる範囲(crop)を決めて、四角からはみ出した所を描かない。
//
// 使い方:const clip = makeClip(scene); clip.rect(x, y, w, h); clip.apply(obj);
// 四角は、切り抜く絵の親(Container)の中の座標で渡す。親がなければ画面の論理座標。
// 絵が動いても、毎コマ見せる範囲を計算し直す。
// 切り抜けるのは Image と Sprite だけ。Container を渡すと中の Image と Sprite を切り抜く。
// Graphics などは切り抜かない(はみ出さないように置く)。

import Phaser from 'phaser';
import { cropFor, type Box } from './clipMath';

type Croppable = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;

export interface Clip {
  /** 見せる四角を決める(親の中の座標) */
  rect(x: number, y: number, w: number, h: number): void;
  /** obj を四角の中だけに見せる */
  apply<T extends Phaser.GameObjects.GameObject>(obj: T): T;
}

export function makeClip(scene: Phaser.Scene): Clip {
  let r: Box = { x: 0, y: 0, w: 0, h: 0 };
  const objs = new Set<Croppable>();
  const last = new WeakMap<Croppable, string>();

  const update = (o: Croppable): void => {
    const c = cropFor(o, r);
    const k = c ? `${c.x},${c.y},${c.w},${c.h},${o.frame.name}` : '';
    if (last.get(o) === k) return;
    last.set(o, k);
    if (c) o.setCrop(c.x, c.y, c.w, c.h); else o.setCrop();
  };
  const tick = (): void => { for (const o of objs) update(o); };
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, tick);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { scene.events.off(Phaser.Scenes.Events.POST_UPDATE, tick); objs.clear(); });

  const add = (obj: Phaser.GameObjects.GameObject): void => {
    if (obj instanceof Phaser.GameObjects.Container) { for (const c of obj.list) add(c); return; }
    if (!(obj instanceof Phaser.GameObjects.Image) && !(obj instanceof Phaser.GameObjects.Sprite)) return;
    objs.add(obj);
    obj.once(Phaser.GameObjects.Events.DESTROY, () => objs.delete(obj));
    update(obj);
  };

  return {
    rect(x, y, w, h) {
      r = { x, y, w, h };
      tick();
    },
    apply(obj) {
      add(obj);
      return obj;
    }
  };
}
