// ヒーローの頭(右向き、ふちなし。ふちは重ねるときに付ける)。
// 17×14ドット(右の2列は、はねた毛先)。ふちを入れて19×16ドット。いちばん下の行はあご(首のつけ根)。
// 顔のカットイン(faces.ts)と同じ人の、ななめ右を向いた顔。
// ポニーテールは rig.ts で描く。
// H,1,2,3 = 髪(つや→影)、a,b,c = 肌、L,B,N = マスク、w = 白目と歯、o = 黒目と口、d = 口の中
import { patch } from './sprite';

export type FaceId = 'normal' | 'grin' | 'shout' | 'wink' | 'shock' | 'oops' | 'happy' | 'smug' | 'blank';

//            0123456789ABCDEFG
// 髪7行、マスク4行、口とあご3行。前髪は横へ流し、右の端の房の毛先を外へはねさせる。耳の前にも髪をひと房たらす
const BASE = [
  '......11111......', // 0
  '...11111111211...', // 1
  '..11HH1HH111221..', // 2
  '.21HHH1HHH111222.', // 3
  '.21HH121HH121122.', // 4
  '221H1121H1122122.', // 5
  '321111221122a122.', // 6 前髪の先
  '3211LLa2LBa2BB22.', // 7 マスクの上(光)
  '3211BBwwoBBwwo22.', // 8 目
  '3221BBwwoBBwwo322', // 9
  '3221NNNNNBaNNN.2.', // A マスクの下(影)
  '.322aaaaaaaaaa...', // B ほおと鼻
  '..32baaaaaaaa....', // C 口
  '....cbaaaaab.....'  // D あご
];

// 目と口の形で表情を出す('_' は元のまま)
const FACES: Record<FaceId, Record<number, string>> = {
  normal: {
    11: '___________d',
    12: '_______dddd'
  },
  grin: {
    11: '___________d',
    12: '_______wwww',
    13: '_______ddd'
  },
  shout: {
    // 目を大きく開け、口を縦に大きく開ける
    7: '____LBwwwBBww',
    11: '_______wwww',
    12: '_______dRRd',
    13: '________dd'
  },
  wink: {
    8: '____BBoooB',
    9: '____BoBBBo',
    11: '___________d',
    12: '_______wwww',
    13: '_______ddd'
  },
  shock: {
    7: '_____wwwBBwww',
    8: '_____wowBBwowN',
    9: '_____wwwBBwwwN',
    12: '________dd',
    13: '________dd'
  },
  oops: {
    // ぎゅっとつぶった目(手前は >、奥は <)
    7: '____LooBBBBoo',
    8: '____BBBoBBoBBN',
    9: '____BooBBBBooN',
    11: '_______dddd',
    12: '______ddRRdd',
    13: '______dwwwwd'
  },
  happy: {
    8: '____BBooBBBoo',
    9: '____BoBBoBoBBo',
    11: '___________d',
    12: '_______wwww',
    13: '_______dRd'
  },
  smug: {
    8: '____ooooBoooo',
    11: '___________dd',
    12: '_______dddd'
  },
  blank: {
    8: '____BBBBBBBBBB',
    9: '____BBooBBBooN',
    12: '________ddd'
  }
};

export const HEADS: Record<FaceId, string[]> = Object.fromEntries(
  (Object.keys(FACES) as FaceId[]).map((k) => [k, patch(BASE, FACES[k])])
) as Record<FaceId, string[]>;

/** 首の芯がつく点(頭の表の中の位置、ドットのふち基準)。ここを胴の首の点に合わせる */
export const HEAD_NECK = { x: 7.5, y: 13 };
/** ポニーテールの付け根(髪ゴムの位置) */
export const HEAD_TAIL = { x: 1.4, y: 2.6 };

/**
 * 頭をかしげる。前髪とマスクとあごの境目で1ドットずつ横へずらす(目の形はくずさない)。
 * tilt は +でうつむく、-で上を向く。-2〜2
 */
export function tiltShift(row: number, tilt: number): number {
  const s = Math.sign(tilt);
  if (row < 7) return s;
  return row > 11 && Math.abs(tilt) > 1 ? -s : 0;
}
