// いくつものシーン(タイトル、掛け合い、仕分け、結果発表、ボス戦、答え合わせ、結果など)で使う小さな道具。
//   drawStageBg(this, def.bg)  ステージの背景(遠く、壁、地面)を置く。bg を省くと路地裏
//   spotlightDim(this, ..., bg) スポットライトの形に穴のあいた、背景を暗い色の段で描き直したテクスチャ
//   edgeGlow(g, side, level)   画面の左右の端を光らせる帯を描く
//   flicker(this, obj)         1コマおきに見えたり消えたりさせる(半透明の代わり)
//   devHook(this, extra)       開発中だけ window.__sh に中身を出す(自動テスト用)
//   setAllVisible(objs, on)    いくつかの絵や字を、まとめて見せる/隠す
//   goldFractions(text)        文の中の「3/5」のような分数を金色にする(PixelText の {gold} の印を付ける)

import Phaser from 'phaser';
import { UI } from '../../config';
import { layout } from '../../layout';
import { audio } from '../../audio';
import { MuteButton, goto, type GotoOptions } from '../../ui';
import { STAGES, type StageDef } from '../../logic/stages';

/** 背景の重なり(ゲームの絵は 900 より下) */
export const Z = {
  far: 0,
  sky: 1,
  wall: 2,
  ground: 3,
  dim: 5,
  glow: 6,
  shadow: 8,
  aura: 9,
  actor: 10,
  actorFront: 11,
  stamp: 20
} as const;

export interface StageBgLayers {
  far: Phaser.GameObjects.TileSprite;
  wall: Phaser.GameObjects.TileSprite;
  ground: Phaser.GameObjects.TileSprite;
}

/** 遠くの背景は、壁と地面の1/4だけ動かす */
const FAR_PARALLAX = 0.25;

/**
 * ステージの背景(遠く、壁、地面)を置く。bg を省くと路地裏。
 * y はアクション部分の上端(ふつう0)。depth を省くと Z の far、wall、ground
 */
export function drawStageBg(
  scene: Phaser.Scene, bg: StageDef['bg'] = STAGES.alley.bg, scrollX = 0,
  opt: { y?: number; depth?: { far: number; wall: number; ground: number } } = {}
): StageBgLayers {
  const { W, actionH } = layout;
  const y = opt.y ?? 0;
  const d = opt.depth ?? Z;
  const layers = {
    far: scene.add.tileSprite(0, y, W, actionH, bg.far).setOrigin(0).setDepth(d.far),
    wall: scene.add.tileSprite(0, y, W, 130, bg.wall).setOrigin(0).setDepth(d.wall),
    ground: scene.add.tileSprite(0, y + 124, W, 90, bg.ground).setOrigin(0).setDepth(d.ground)
  };
  scrollStageBg(layers, scrollX);
  return layers;
}

/** 背景を横にずらす(壁と地面は scrollX、遠くは FAR_PARALLAX 倍) */
export function scrollStageBg(l: StageBgLayers, scrollX: number): void {
  l.far.tilePositionX = Math.round(scrollX * FAR_PARALLAX);
  l.wall.tilePositionX = Math.round(scrollX);
  l.ground.tilePositionX = Math.round(scrollX);
}

/** 色の段(0〜255 の値を、いちばん近い0〜7の段に) */
const levelOf = (v: number): number => Math.max(0, Math.min(7, Math.round((v * 7) / 255)));
const LEVEL_VALUE = [0, 36, 73, 109, 146, 182, 219, 255];

/** 背景のタイル(tileSprite)を、絵の通りにキャンバスへ描く */
function drawTileSprite(ctx: CanvasRenderingContext2D, ts: Phaser.GameObjects.TileSprite): void {
  const f = ts.frame;
  const src = f.source.image as CanvasImageSource;
  const fw = f.cutWidth, fh = f.cutHeight;
  const ox = -(((Math.round(ts.tilePositionX) % fw) + fw) % fw);
  const oy = -(((Math.round(ts.tilePositionY) % fh) + fh) % fh);
  ctx.save();
  ctx.beginPath();
  ctx.rect(ts.x, ts.y, ts.width, ts.height);
  ctx.clip();
  for (let y = ts.y + oy; y < ts.y + ts.height; y += fh) {
    for (let x = ts.x + ox; x < ts.x + ts.width; x += fw) ctx.drawImage(src, f.cutX, f.cutY, fw, fh, x, y, fw, fh);
  }
  ctx.restore();
}

/**
 * アクション部分を暗くする絵。真ん中にスポットライトの形の穴があいている。
 * 下の背景(bg)の色を、光から遠いほど暗い段に置きかえて描く(半透明も網目も使わない)。
 * 穴のまわりは3段に分けて、光の輪のふちから少しずつ暗くする。
 * @param cx 光の真ん中、@param feetY 光の輪の中心(足もと)
 */
export function spotlightDim(scene: Phaser.Scene, cx: number, feetY: number, bg: StageBgLayers): string {
  const { W, actionH } = layout;
  const key = `sort_spot_dim:${bg.far.texture.key}:${bg.wall.texture.key}:${bg.ground.texture.key}:${W}x${actionH}`;
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, W, actionH)!;
  const ctx = tex.context;
  ctx.imageSmoothingEnabled = false;
  // 背景を重なりの順に描き写す
  for (const ts of [bg.far, bg.wall, bg.ground].sort((a, b) => a.depth - b.depth)) drawTileSprite(ctx, ts);
  const img = ctx.getImageData(0, 0, W, actionH);
  const d = img.data;
  // 光の形:上から差す円すい(上が細く、下が太い)と、足もとの楕円
  const topY = -10;
  const topHalf = 18;
  const botHalf = 58;
  for (let y = 0; y < actionH; y++) {
    const t = Math.max(0, Math.min(1, (y - topY) / (feetY - topY)));
    const half = topHalf + (botHalf - topHalf) * t;
    for (let x = 0; x < W; x++) {
      const dx = Math.abs(x - cx);
      let r = dx / half; // 円すいの中なら1より小さい
      if (y > feetY) {
        // 足もとの楕円
        const ex = (x - cx) / botHalf;
        const ey = (y - feetY) / 12;
        r = Math.sqrt(ex * ex + ey * ey);
      }
      const i = (y * W + x) * 4;
      // 光の中は穴(何も描かない)。外は、光から遠いほど色の段を下げる
      const keep = r < 0.92 ? -1 : r < 1.08 ? 0.7 : r < 1.25 ? 0.45 : 0.25;
      if (keep < 0) { d[i + 3] = 0; continue; }
      for (let c = 0; c < 3; c++) d[i + c] = LEVEL_VALUE[Math.round(levelOf(d[i + c]) * keep)];
      // 青だけは少し残して、夜の暗さにする
      if (keep <= 0.25 && d[i + 2] === 0) d[i + 2] = LEVEL_VALUE[1];
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  tex.refresh();
  return key;
}

/** 足もとの光の輪(明るい点を網目に並べる)を Graphics に描く */
export function drawLightPool(g: Phaser.GameObjects.Graphics, cx: number, cy: number, rx: number, ry: number, color = 0xfff2b8): void {
  g.fillStyle(color, 1);
  for (let y = -ry; y <= ry; y++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
    for (let x = -half; x <= half; x++) {
      const inner = (x * x) / (rx * rx) + (y * y) / (ry * ry) < 0.35;
      const on = inner ? (x + y) % 2 === 0 : (x % 2 === 0 && (y % 2 === 0));
      if (on) g.fillRect(cx + x, cy + y, 1, 1);
    }
  }
}

/**
 * 画面の端を光らせる帯。level は0〜1(大きいほど太く明るい)。
 * 内側ほど網目を粗くして、光がにじんでいるように見せる。
 */
export function edgeGlow(g: Phaser.GameObjects.Graphics, side: 'left' | 'right', color: number, level: number): void {
  const { W } = layout;
  // 帯はアクション部分の上から下まで
  const top = 0;
  const bottom = layout.actionH;
  const solid = 2 + Math.round(level * 4);
  const soft = 3 + Math.round(level * 8);
  const xAt = (i: number): number => (side === 'left' ? i : W - 1 - i);
  g.fillStyle(color, 1);
  for (let i = 0; i < solid; i++) g.fillRect(xAt(i), top, 1, bottom - top);
  for (let k = 0; k < soft; k++) {
    const i = solid + k;
    const step = k < soft / 3 ? 2 : k < (soft * 2) / 3 ? 3 : 4;
    for (let y = top + (k % 2); y < bottom; y += step) g.fillRect(xAt(i), y, 1, 1);
  }
  // 明るい芯
  g.fillStyle(0xffffff, 1);
  if (level > 0.5) g.fillRect(xAt(0), top, 1, bottom - top);
}

/** 1コマおきに見えたり消えたりさせる。止めるときは返り値を呼ぶ */
export function flicker(scene: Phaser.Scene, obj: { setVisible(v: boolean): unknown; active?: boolean }): () => void {
  let n = 0;
  const tick = (): void => {
    if (obj.active === false) { scene.events.off(Phaser.Scenes.Events.UPDATE, tick); return; }
    n++;
    obj.setVisible(n % 2 === 0);
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, tick);
  const stop = (): void => { scene.events.off(Phaser.Scenes.Events.UPDATE, tick); };
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, stop);
  return stop;
}

/** 音のオン/オフのボタン(音のエンジンとつなぐ) */
export function addMute(scene: Phaser.Scene, x: number, y: number): MuteButton {
  return new MuteButton(scene, x, y, {
    isMuted: () => audio.isMuted(),
    toggle: () => { audio.unlock(); return audio.toggleMuted(); }
  });
}

/** どこをタップしても音を鳴らせるようにする(iPhoneはタップのあとでないと鳴らない) */
export function unlockOnTap(scene: Phaser.Scene): void {
  scene.input.on('pointerdown', () => audio.unlock());
}

/**
 * 次のシーンへ(ワイプ)。ui の goto は、シーンの更新中(タイマーや tween の中)に初めて呼ぶと
 * ワイプのシーンの登録が保留になり、直後の start が「Scene key not found」で失敗して止まってしまう。
 * ゲームの更新の外(setTimeout)から呼んで避ける。
 */
export function gotoSafe(
  scene: Phaser.Scene, to: string, data?: object, opt: GotoOptions = {}, onResult?: (accepted: boolean) => void
): void {
  // 切り替えの途中だと goto は受け付けない。そのときは onResult(false) で知らせる
  window.setTimeout(() => { onResult?.(goto(scene, to, data, opt)); }, 0);
}

/** 開発中だけ、自動テストから中身をさわれるようにする */
export function devHook(scene: Phaser.Scene, extra: Record<string, unknown> = {}): void {
  if (!import.meta.env.DEV) return;
  (window as unknown as { __sh: unknown }).__sh = { scene, game: scene.game, key: scene.scene.key, ...extra };
}

/** いくつかの絵や字を、まとめて見せる/隠す */
export function setAllVisible(objs: readonly Phaser.GameObjects.GameObject[], on: boolean): void {
  for (const o of objs) (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(on);
}

/** 文の中の「3/5」のような分数を、金色の印({gold}〜{/})で囲む(ラッシュのまとめの数) */
export function goldFractions(text: string): string {
  return text.replace(/(\d+\/\d+)/g, '{gold}$1{/}');
}

/** 色の文字列 */
export const RED = UI.bad;
export const BLUE = UI.civ;
/** 暗い背景の上でも見える青 */
export const BLUE_LIGHT = 0x5c9cff;
