// ヒーローの頭(右向き、ふちなし。ふちは重ねるときに付ける)。
// 14×12ドット。ふちを入れて16×13ドットくらい。いちばん下の行はあご(首のつけ根)。
// 元は承認されたモック(mocks/hero_art_src/idle2.py。消したが git の 5180bdd にある)の頭。ポニーテールは rig.ts で描く。
// H,1,2,3 = 髪(つや→影)、a,b,c = 肌、N = マスク、B = マスクのつや、w = 白目、o = 黒目と口、d = 口の中
import { patch } from './sprite';

export type FaceId = 'normal' | 'grin' | 'shout' | 'wink' | 'shock' | 'oops' | 'happy' | 'smug' | 'blank';

//            0123456789ABCD
// 頭を大きく、あごを短くした形(髪6行、マスク3行、鼻と口とあご3行)。目は白目と黒目を見せる
const BASE = [
  '....11HH1.....', // 0
  '..1HHH1H112...', // 1
  '.31HH1HH11H1..', // 2
  '32H1H11H11212.', // 3
  '321H211121H12.', // 4
  '321112ab21ab2.', // 5
  '322NBBNNNNNNN.', // 6 マスクの上
  '32NNNNwwoNwoN.', // 7 目(上)
  '3baNNNwwoNwoN.', // 8 目(下)
  '3cbbaaaaaaaaa.', // 9 ほおと鼻
  '.3cbaaaaaaoa..', // 10 口
  '...3cbbaab....'  // 11 あご
];

// 目と口の形で表情を出す('_' は元のまま)
const FACES: Record<FaceId, Record<number, string>> = {
  normal: {},
  grin: {
    10: '________owwo',
    11: '_________oo'
  },
  shout: {
    10: '________odoa',
    11: '_________oo'
  },
  wink: {
    7: '______NNN',
    8: '______wwN',
    10: '________owwo',
    11: '_________oo'
  },
  shock: {
    7: '______wwwNww',
    8: '______wwwNww',
    10: '_________oo',
    11: '_________o'
  },
  oops: {
    // ぎゅっとつぶった目(手前は >、奥は <)
    6: '______wNNNNw',
    7: '______NwNNwN',
    8: '______wNNNNw',
    10: '________oddo',
    11: '_________oo'
  },
  happy: {
    7: '______NwNNww',
    8: '______wNwNNN',
    10: '________owwo',
    11: '_________oo'
  },
  smug: {
    7: '______NNNNNN',
    10: '_________cco'
  },
  blank: {
    7: '______NNNNNN',
    8: '______NwNNwN',
    10: '_________oa'
  }
};

export const HEADS: Record<FaceId, string[]> = Object.fromEntries(
  (Object.keys(FACES) as FaceId[]).map((k) => [k, patch(BASE, FACES[k])])
) as Record<FaceId, string[]>;

/** 首の芯がつく点(頭の表の中の位置、ドットのふち基準)。ここを胴の首の点に合わせる */
export const HEAD_NECK = { x: 7, y: 11.5 };
/** ポニーテールの付け根(髪ゴムの位置) */
export const HEAD_TAIL = { x: 0.3, y: 1.8 };
