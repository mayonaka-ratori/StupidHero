// タイトルの大きな絵:ヒーローの決めポーズを、ふつうのコマの2倍の細かさで描く(128×128ドット、4コマ)。
// 体はリグ(rig.ts)の数字のまま細かい格子で描き、頭だけは2倍の大きさで手で打った絵(KEY_HEAD)を使う。
// ゲームの中では等倍で出す(2倍に引きのばさない)ので、背景と同じ大きさのドットになる。
import type { PixelGrid } from '../lib';
import { type Pose, renderPoseHi } from './rig';

/**
 * 2倍の頭(右向き、ふちなし。ふちは重ねるときに付ける)。28×24ドット。
 * 文字は heads.ts と同じ(H,1,2,3 = 髪、a,b,c = 肌、N = マスク、B = マスクのつや、w = 白目、o = 黒目と口、d = 口の中)
 */
export const KEY_HEAD: string[] = [
  '..........11HHHH11..........',
  '.......111HHHHHHHH111.......',
  '.....11111HHHH1HHHHH111.....',
  '....211111HH1111HHHHH111....',
  '...2211HH1111111111HHH11....',
  '..32211HHH111121111HHH111...',
  '.332211HH1111221111HH11112..',
  '.33221HH1111221111211111H2..',
  '3332211H111221111221111HH2..',
  '333221111122111112211111122.',
  '33322111122a1111221a1111a22.',
  '3332211122aab1122aab112ab2..',
  '3322NNNBBBBBBNNNNNNNNNNNNN..',
  '3322NNBBBNNNNwwNNNNNNwwNNN..',
  '332NNNNNNNNNwwwoNNNNwwwoNN..',
  '332bNNNNNNNNwwooNNNNwwooNN..',
  '33bbaNNNNNNNwwooNNNNwwooNN..',
  '33bbbaNNNNNNNwoNNNNNNwoNNNa.',
  '33cbbbbaaaaaaaaaaaaaaaaaaaa.',
  '.33cbbbbaaaaaaaaaaaaaaaaaa..',
  '.33ccbbbaaaaaaaaoooooooaa...',
  '...3ccbbaaaaaaaaowwwwwo.....',
  '.....33ccbbaaaaaaodddo......',
  '.......33ccbbaaaaaooo.......'
];

/** 決めポーズ:奥の手は腰、手前の手で前(悪党のいる右)を指さす。マントと髪は風になびく */
const keyPose = (i: number): Pose => ({
  x: 30.5, lean: -5, face: 'grin', hy: -1,
  af: { a: 100, e: -4, hand: 'point' },
  ab: { a: 60, e: -110, hand: 'fist', fs: 0.8 },
  lf: { a: -17, k: 0, f: -90 },
  lb: { a: 19, k: 0 },
  cape: { a: -48, len: 30, ph: i * 1.6, w: 10, bend: Math.sin(i * 1.6) * 2, amp: 1.8 },
  tail: { a: -60, ph: i * 1.6 }
});

/** 足の裏のふちのすぐ下の行(置くときは、ここを地面の高さに合わせる) */
export const KEY_FEET_Y = 119;

/** タイトルの大きな絵の4コマ */
export function buildKeyArt(): PixelGrid[] {
  const v = [0, 1, 2, 3].map(keyPose);
  return v.map((p) => renderPoseHi(p, 2, { rows: KEY_HEAD }));
}
