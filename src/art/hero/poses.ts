// ヒーローのポーズの数字。行の順番は sheets.ts の hero と同じ。
// 角度は度。腕 a: 0=下 90=前 180=上 -90=後ろ、e: ひじの曲げ(前腕 = a + e)。
// 脚 a: +で前へ上げる、k: ひざの曲げ(すね = a - k)。
// 攻撃は、ためのコマで縮んで(squash を+)後ろへ引き、当たるコマで伸びて(squash を-)前へ出る。
import type { Arm, Cape, Leg, Pose } from './rig';

/** 腰に手を当てる(手前の腕はひじを後ろへ、奥の腕はひじを前へ) */
const HIP_F: Arm = { a: -52, e: 108, hand: 'fist', fs: 0.8 };
const HIP_B: Arm = { a: 56, e: -112, hand: 'fist', fs: 0.8 };
const HANG_F: Arm = { a: -6, e: 10, hand: 'fist' };
const HANG_B: Arm = { a: 10, e: 8, hand: 'fist' };

const capeIdle = (ph: number): Cape => ({ a: -18, len: 29, ph, w: 8.5, bend: -4 });
const capeWind = (ph: number, a = -78): Cape => ({ a, len: 26, ph, w: 8.5, bend: Math.sin(ph) * 12, amp: 1.6 });

const base: Pose = {
  lean: 0,
  face: 'normal',
  af: HIP_F,
  ab: HIP_B,
  lf: { a: -12, k: 0 },
  lb: { a: 14, k: 0 },
  cape: capeIdle(0),
  tail: { a: -40, ph: 0 }
};

const P = (o: Partial<Pose>): Pose => ({ ...base, ...o });

// ---------- 0 待機:胸を張って足踏み ----------
const STAND_F: Leg = { a: -17, k: 0, f: -90 };
const STAND_B: Leg = { a: 19, k: 0 };
const idle: Pose[] = [
  P({ x: 30.5, lf: STAND_F, lb: STAND_B, cape: capeIdle(0), tail: { a: -40, ph: 0 } }),
  P({ x: 30.5, lf: { a: 8, k: 72 }, lb: { a: 15, k: 0 }, cape: capeIdle(1.6), tail: { a: -48, ph: 1.5 } }),
  P({ x: 30.5, face: 'grin', lf: STAND_F, lb: STAND_B, cape: capeIdle(3.1), tail: { a: -40, ph: 3 } }),
  P({ x: 30.5, lf: { a: -8, k: 0, f: -90 }, lb: { a: 48, k: 80 }, cape: capeIdle(4.7), tail: { a: -48, ph: 4.5 } })
];

// ---------- 1 走る ----------
// 着く、体重をのせる、けり出す(つま先立ち)を、左右で3コマずつ
interface RunStep { near: Leg; far: Leg }
const STEPS: RunStep[] = [
  { near: { a: 44, k: 8 }, far: { a: -38, k: 58 } },
  { near: { a: 18, k: 34 }, far: { a: 4, k: 112 } },
  { near: { a: -30, k: 12, f: 48 }, far: { a: 62, k: 88 } }
];
/** 走りの腕振り。k = 1 で前へ振る、-1 で後ろへ引く。前へ振ってもこぶしが顔にかからないようにする */
const runArm = (k: number): Arm => {
  const a = k * 62;
  return { a, e: a > 0 ? 98 - a * 0.55 : 92 };
};
const run: Pose[] = [0, 1, 2, 3, 4, 5].map((i) => {
  const s = STEPS[i % 3];
  const near = i < 3;
  const swing = [1, 0.35, -0.7][i % 3] * (near ? 1 : -1); // 1 = 手前の脚が前
  return P({
    lean: 20,
    face: 'grin',
    af: runArm(-swing),
    ab: runArm(swing),
    lf: near ? s.near : s.far,
    lb: near ? s.far : s.near,
    cape: capeWind(i * 1.05),
    tail: { a: -95, ph: i * 1.05 }
  });
});

// ---------- 2 光の突撃 ----------
const charge: Pose[] = [
  // ため:低く沈んで、両腕を後ろへ引く
  P({ x: 30, lean: 34, squash: 0.14, face: 'normal',
    af: { a: -105, e: 20 }, ab: { a: -80, e: 40 },
    lf: { a: -26, k: 58 }, lb: { a: 72, k: 116 },
    cape: capeWind(0, -40), tail: { a: -70, ph: 0 } }),
  // 飛び出す:体を伸ばし、拳はまだ胸の横
  P({ ground: false, x: 29, y: 35, lean: 56, face: 'shout', hy: -2,
    af: { a: 20, e: 95, hand: 'fist' }, ab: { a: -60, e: 20, hand: 'fist' },
    lf: { a: -52, k: 8 }, lb: { a: 20, k: 96 },
    cape: { a: -86, len: 26, ph: 0.5, w: 9, bend: 10, amp: 2 }, tail: { a: -96, ph: 0.5 } }),
  P({ ground: false, x: 30, y: 34, lean: 70, face: 'shout', hy: -3,
    af: { a: 80, e: 4, hand: 'fist' }, ab: { a: -62, e: 20, hand: 'fist' },
    lf: { a: -60, k: 14 }, lb: { a: -34, k: 62 },
    cape: { a: -98, len: 26, ph: 1.8, w: 9, bend: -10, amp: 2 }, tail: { a: -108, ph: 1.8 } }),
  // 当たり:いちばん長く伸びる
  P({ ground: false, x: 30.5, y: 34, lean: 76, squash: -0.06, face: 'shout', hy: -3,
    af: { a: 88, e: 0, hand: 'fist' }, ab: { a: -70, e: 10, hand: 'fist' },
    lf: { a: -72, k: 4 }, lb: { a: -56, k: 26 },
    cape: { a: -104, len: 26, ph: 3.1, w: 8, bend: 14, amp: 2 }, tail: { a: -112, ph: 3.1 } }),
  P({ ground: false, x: 30, y: 35, lean: 68, face: 'shout', hy: -3,
    af: { a: 84, e: 6, hand: 'fist' }, ab: { a: -40, e: 40, hand: 'fist' },
    lf: { a: -50, k: 40 }, lb: { a: -60, k: 10 },
    cape: { a: -96, len: 26, ph: 4.4, w: 9, bend: -8, amp: 2 }, tail: { a: -104, ph: 4.4 } })
];

// ---------- 3 光のパンチ(右、左と2発) ----------
const punch: Pose[] = [
  P({ x: 30.5, lean: 4, face: 'normal', af: { a: -60, e: 125 }, ab: { a: 50, e: 80 },
    lf: { a: -22, k: 8 }, lb: { a: 24, k: 20 }, cape: capeIdle(0.5), tail: { a: -50, ph: 0.5 } }),
  // ため:腰を落として体を後ろへ引き、打つ腕を肩の後ろまで引く
  P({ x: 28.5, lean: -12, squash: 0.08, face: 'normal', af: { a: -84, e: 62 }, ab: { a: 62, e: 62 },
    lf: { a: -30, k: 26 }, lb: { a: 38, k: 34 }, cape: capeWind(1, -26), tail: { a: -50, ph: 1 } }),
  // 当たり:前へ大きく踏みこみ、後ろの脚から拳までを1本に伸ばす
  P({ x: 34, lean: 20, squash: -0.05, face: 'shout', af: { a: 91, e: 0 }, ab: { a: -65, e: 115 },
    lf: { a: -50, k: 0, f: 62 }, lb: { a: 44, k: 40 }, cape: capeWind(2, -72), tail: { a: -92, ph: 2 } }),
  P({ x: 33, lean: 10, face: 'shout', af: { a: 58, e: 44 }, ab: { a: -40, e: 120 },
    lf: { a: -36, k: 6 }, lb: { a: 36, k: 28 }, cape: capeWind(3, -48), tail: { a: -72, ph: 3 } }),
  // 2発目のため:今度は奥の拳を引き、手前の腕でかまえる
  P({ x: 30, lean: -8, squash: 0.06, face: 'normal', af: { a: 34, e: 92 }, ab: { a: -70, e: 60 },
    lf: { a: -30, k: 14 }, lb: { a: 36, k: 32 }, cape: capeWind(4, -32), tail: { a: -56, ph: 4 } }),
  P({ x: 34, lean: 20, squash: -0.05, face: 'shout', af: { a: -64, e: 108 }, ab: { a: 92, e: 0 },
    lf: { a: -50, k: 0, f: 62 }, lb: { a: 44, k: 40 }, cape: capeWind(5, -74), tail: { a: -94, ph: 5 } })
];

// ---------- 4 踏みつぶし ----------
const stomp: Pose[] = [
  P({ lean: 22, squash: 0.18, face: 'normal', af: { a: -62, e: 16 }, ab: { a: -40, e: 20 },
    lf: { a: 66, k: 112 }, lb: { a: 40, k: 106 }, cape: { a: -62, len: 20, ph: 0.3, w: 7 }, tail: { a: -60, ph: 0 } }),
  // 跳ぶ:つま先まで体を伸ばす
  P({ ground: false, y: 33, lean: 4, squash: -0.05, face: 'grin', af: { a: -128, e: -8 }, ab: { a: 142, e: 14 },
    lf: { a: -14, k: 10, f: 30 }, lb: { a: 34, k: 70, f: 40 }, cape: { a: -6, len: 27, ph: 1, w: 7, amp: 2 }, tail: { a: -14, ph: 1 } }),
  P({ ground: false, y: 34, lean: 10, squash: 0.06, face: 'grin', af: { a: -112, e: 20 }, ab: { a: 118, e: 26 },
    lf: { a: 98, k: 150 }, lb: { a: 78, k: 140 }, cape: { a: -30, len: 25, ph: 2, w: 11, amp: 2 }, tail: { a: -30, ph: 2 } }),
  // 落ちる:手前の足のかかとを下へ突き出す。マントと髪は上へ流れる
  P({ ground: false, y: 34, lean: -6, squash: -0.04, face: 'shout', af: { a: -122, e: -24, hand: 'fist' }, ab: { a: 138, e: 14 },
    lf: { a: 14, k: 0, f: 96 }, lb: { a: 76, k: 134 }, cape: { a: -154, len: 15, ph: 3, w: 10, amp: 2 }, tail: { a: -112, ph: 3, len: 7 } }),
  P({ x: 31, lean: 24, squash: 0.16, face: 'shout', af: { a: 40, e: 6 }, ab: { a: -78, e: 14 },
    lf: { a: 70, k: 108 }, lb: { a: -40, k: 76 }, cape: { a: -70, len: 23, ph: 4, w: 10, amp: 2 }, tail: { a: -84, ph: 4 } }),
  P({ lean: -4, face: 'grin', af: HIP_F, ab: { a: 142, e: 18, hand: 'fist' },
    lf: { a: -20, k: 0, f: -90 }, lb: { a: 22, k: 4 }, cape: capeIdle(5), tail: { a: -40, ph: 5 } })
];

// ---------- 5 必殺技 ----------
// 両手を頭の上に上げて光をためる。ためるほど沈んで、体を反らす
// 手前の腕は頭より奥に描く(顔を腕で隠さない)
const hold = (i: number): Pose => P({
  x: 30.5 - i * 0.5, lean: -8 - i * 3, squash: 0.03 + i * 0.04, face: i ? 'shout' : 'normal',
  af: { a: -154, e: -34, hand: 'open' }, ab: { a: 152, e: 36, hand: 'open' }, afBehindHead: true,
  lf: { a: -30, k: 20 + i * 7 }, lb: { a: 34, k: 38 + i * 8 },
  cape: capeWind(0.8 + i * 1.4, -34 + i * 9), tail: { a: -34 + i * 8, ph: 1 + i }
});
const special: Pose[] = [
  P({ lean: 8, squash: 0.05, face: 'normal', af: { a: -44, e: 34, hand: 'open' }, ab: { a: 40, e: 24, hand: 'open' },
    lf: { a: -28, k: 16 }, lb: { a: 32, k: 36 }, cape: capeIdle(0) }),
  hold(0), hold(1), hold(2),
  // 腰の横まで両手を引き下ろす
  P({ x: 31, lean: 4, squash: 0.06, face: 'shout', af: { a: -30, e: 112, hand: 'open' }, ab: { a: 24, e: 62, hand: 'open' },
    lf: { a: -34, k: 14 }, lb: { a: 38, k: 38 }, cape: capeWind(4.4, -56), tail: { a: -66, ph: 4 } }),
  // 発射:踏みこんで両手を前へ突き出す
  P({ x: 32, lean: 18, squash: -0.04, face: 'shout', af: { a: 91, e: 0, hand: 'open', ha: 90 }, ab: { a: 87, e: 0, hand: 'open', ha: 90 },
    lf: { a: -46, k: 0, f: 66 }, lb: { a: 44, k: 38 }, cape: capeWind(5.2, -95), tail: { a: -100, ph: 5 } }),
  P({ x: 31.5, lean: 12, face: 'shout', af: { a: 92, e: -2, hand: 'open', ha: 90 }, ab: { a: 88, e: -2, hand: 'open', ha: 90 },
    lf: { a: -46, k: 0, f: 66 }, lb: { a: 42, k: 44 }, cape: capeWind(6.4, -92), tail: { a: -96, ph: 6 } }),
  P({ lean: 2, face: 'grin', af: { a: 52, e: 24, hand: 'open' }, ab: { a: 50, e: 28, hand: 'open' },
    lf: { a: -30, k: 0 }, lb: { a: 30, k: 20 }, cape: capeWind(7.4, -45), tail: { a: -60, ph: 7 } })
];

// ---------- 6 素通り:笑顔で手を振る ----------
const walkLegs: [number, number, number, number][] = [
  [24, 5, -20, 22], [4, 8, 10, 48], [-20, 22, 24, 5], [10, 48, 4, 8]
];
const pass: Pose[] = walkLegs.map(([fa, fk, ba, bk], i) => P({
  lean: 2,
  face: (['grin', 'happy', 'grin', 'wink'] as const)[i],
  tilt: i % 2 ? 1 : -1,
  // 手を頭の横で左右に振る
  ab: { a: 124, e: i % 2 ? 8 : 54, hand: 'open' },
  af: { a: -24 + i * 10, e: 22, hand: 'fist' },
  lf: { a: fa, k: fk }, lb: { a: ba, k: bk },
  cape: capeIdle(i * 1.6), tail: { a: -45, ph: i * 1.5 }
}));

// ---------- 7 待てで止まる:急ブレーキ → 敬礼 ----------
/** 敬礼は奥の腕で。ひじを前に張り、手の先を額の前に出す(手前の腕だと顔が隠れる) */
const SALUTE: Arm = { a: 100, e: 90, hand: 'flat', ha: 250 };
const stop: Pose[] = [
  P({ lean: -24, face: 'shock', af: { a: -112, e: -16, hand: 'open' }, ab: { a: 128, e: 22, hand: 'open' },
    lf: { a: -22, k: 28 }, lb: { a: 50, k: 0, f: 125 }, cape: { a: 95, len: 22, ph: 0, w: 8, amp: 2 }, tail: { a: -70, ph: 0 } }),
  P({ x: 30.5, lean: -32, squash: 0.08, face: 'shock', af: { a: -100, e: -28, hand: 'open' }, ab: { a: 116, e: 34, hand: 'open' },
    lf: { a: -26, k: 38 }, lb: { a: 56, k: 0, f: 130 }, cape: { a: 105, len: 24, ph: 1.5, w: 9, amp: 2 }, tail: { a: -75, ph: 1 } }),
  P({ lean: 0, face: 'normal', af: HANG_F, ab: HANG_B,
    lf: { a: -4, k: 0 }, lb: { a: 6, k: 0 }, cape: { a: 0, len: 30, ph: 3, w: 9 }, tail: { a: -25, ph: 2 } }),
  P({ lean: -4, squash: -0.03, face: 'grin', af: HANG_F, ab: SALUTE,
    lf: { a: -3, k: 0 }, lb: { a: 4, k: 0 }, cape: { a: -4, len: 30, ph: 4.5, w: 9 }, tail: { a: -30, ph: 3 } }),
  P({ lean: -4, face: 'wink', af: HANG_F, ab: SALUTE,
    lf: { a: -3, k: 0 }, lb: { a: 4, k: 0 }, cape: capeIdle(6), tail: { a: -40, ph: 4 } })
];

// ---------- 8 やっちまったー:両手で頭を抱えてのけぞる ----------
// 手前の手は頭の後ろ、奥の手は額の前。どちらも顔にはかけない
const HOLD_F: Arm = { a: -122, e: -70, hand: 'open', ha: 140 };
const HOLD_B: Arm = { a: 118, e: 64, hand: 'open', ha: 236 };
const oops: Pose[] = [
  P({ lean: -8, squash: -0.05, face: 'shock', af: { a: -125, e: -20, hand: 'open' }, ab: { a: 125, e: 20, hand: 'open' },
    lf: { a: -20, k: 10 }, lb: { a: 25, k: 10 }, cape: { a: 10, len: 28, ph: 0, w: 11, amp: 2 }, tail: { a: -20, ph: 0 } }),
  P({ lean: 6, squash: 0.08, face: 'oops', abFront: true, af: HOLD_F, ab: HOLD_B,
    lf: { a: 4, k: 34 }, lb: { a: 30, k: 40 }, cape: { a: -8, len: 28, ph: 1, w: 10 }, tail: { a: -25, ph: 1 } }),
  P({ lean: -14, face: 'oops', abFront: true, af: HOLD_F, ab: HOLD_B,
    lf: { a: -16, k: 8 }, lb: { a: 26, k: 18 }, cape: { a: -20, len: 30, ph: 2, w: 10 }, tail: { a: -20, ph: 2 } }),
  // のけぞったまま、片足を上げて頭を振る
  ...[0, 1, 2].map((i) => P({
    lean: i === 1 ? -8 : -18, hx: i === 1 ? 0 : 1, face: 'oops', tilt: i === 1 ? 1 : -1, abFront: true,
    af: HOLD_F, ab: HOLD_B,
    lf: { a: -20, k: 10 }, lb: i === 1 ? { a: 52, k: 74 } : { a: 72, k: 90 },
    cape: { a: -24, len: 27, ph: 3 + i * 1.5, w: 8 }, tail: { a: i === 1 ? -28 : -42, ph: 3 + i * 1.5 }
  }))
];

// ---------- 9 まあいいか:ケロッと立ち直ってガッツポーズ ----------
const okay: Pose[] = [
  // がっくりうつむく
  P({ lean: 14, squash: 0.08, face: 'blank', tilt: 2, af: { a: 6, e: 4 }, ab: { a: 16, e: 4 },
    lf: { a: 4, k: 22 }, lb: { a: 14, k: 22 }, cape: { a: -8, len: 27, ph: 0, w: 8 }, tail: { a: -12, ph: 0 } }),
  // 両手のひらを上に向けて肩をすくめる
  P({ lean: -2, face: 'smug', tilt: -1, af: { a: -34, e: -62, hand: 'open' }, ab: { a: 34, e: 62, hand: 'open' },
    lf: { a: -8, k: 0 }, lb: { a: 10, k: 0 }, cape: capeIdle(1.5) }),
  // 拳を引いて力をためる
  P({ lean: 10, squash: 0.08, face: 'grin', af: { a: -56, e: 112, hand: 'fist' }, ab: { a: 46, e: 84, hand: 'fist' },
    lf: { a: -14, k: 20 }, lb: { a: 34, k: 48 }, cape: capeIdle(3) }),
  P({ lean: -6, squash: -0.03, face: 'happy', af: { a: -62, e: 118, hand: 'fist' }, ab: { a: 112, e: 62, hand: 'fist' },
    lf: { a: -12, k: 0 }, lb: { a: 62, k: 96 }, cape: { a: -35, len: 29, ph: 4.5, w: 11, amp: 2 }, tail: { a: -60, ph: 4 } })
];

// ---------- 10〜13 勝利ポーズ ----------
const winPose: Pose[] = [0, 1].map((i) => P({
  lean: -6, face: 'grin', hy: -1, af: { a: 92, e: 6, hand: 'point' }, ab: HIP_B,
  lf: { a: -26, k: 0, f: -90 }, lb: { a: 28, k: 8 },
  cape: { a: -46, len: 28, ph: i * 3, w: 9.5, amp: 2 }, tail: { a: -70, ph: i * 3 }
}));
const winArms: Pose[] = [0, 1].map((i) => P({
  lean: -6, face: 'smug', tilt: -1,
  folded: true,
  lf: { a: -20, k: 0, f: -90 }, lb: { a: 22, k: 0 },
  cape: { a: -34, len: 30, ph: i * 3, w: 11, amp: 1.6 }, tail: { a: -55, ph: i * 2 }
}));
const winFist: Pose[] = [0, 1].map((i) => P({
  lean: -4, squash: -0.02, face: 'shout', af: HIP_F, ab: { a: 146, e: 16, hand: 'fist' },
  lf: { a: -22, k: 0, f: -90 }, lb: { a: 24, k: 4 },
  cape: { a: -40, len: 29, ph: i * 3, w: 10, amp: 2 }, tail: { a: -60, ph: i * 3 }
}));
const winShy: Pose[] = [0, 1].map((i) => P({
  lean: -3, face: 'happy', tilt: 1, af: { a: -140, e: -58 - i * 12, hand: 'open', ha: 140 + i * 20 }, afBehindHead: true, ab: HIP_B,
  lf: { a: -8, k: 0 }, lb: { a: 18, k: 24 },
  cape: capeIdle(i * 3), tail: { a: -40, ph: i * 3 }
}));

// ---------- 14 蹴り:ひざを上げてから前へまっすぐ蹴る ----------
const GUARD_F: Arm = { a: 14, e: 100, hand: 'fist' };
const GUARD_B: Arm = { a: 56, e: 84, hand: 'fist' };
const kick: Pose[] = [
  P({ x: 30, lean: 6, squash: 0.06, face: 'normal', af: GUARD_F, ab: GUARD_B,
    lf: { a: 88, k: 104 }, lb: { a: 2, k: 14 }, cape: capeWind(0.5, -30), tail: { a: -50, ph: 0.5 } }),
  P({ x: 30.5, lean: -8, face: 'shout', af: { a: -30, e: 80, hand: 'fist' }, ab: { a: 75, e: 80, hand: 'fist' },
    lf: { a: 98, k: 72 }, lb: { a: -4, k: 6 }, cape: capeWind(1.5, -50), tail: { a: -70, ph: 1.5 } }),
  P({ x: 32, lean: -24, squash: -0.04, face: 'shout', af: { a: -64, e: 40, hand: 'fist' }, ab: { a: 80, e: 74, hand: 'fist' },
    lf: { a: 99, k: 0 }, lb: { a: -14, k: 0 }, cape: capeWind(2.5, -75), tail: { a: -90, ph: 2.5 } }),
  P({ x: 31, lean: -8, face: 'shout', af: GUARD_F, ab: GUARD_B,
    lf: { a: 72, k: 100 }, lb: { a: -4, k: 8 }, cape: capeWind(3.5, -45), tail: { a: -65, ph: 3.5 } }),
  P({ lean: 6, face: 'grin', af: GUARD_F, ab: GUARD_B,
    lf: { a: -24, k: 6 }, lb: { a: 28, k: 22 }, cape: capeIdle(4.5), tail: { a: -50, ph: 4.5 } })
];

// ---------- 15 アッパー:しゃがんで、跳び上がりながら奥の拳を突き上げる ----------
const uppercut: Pose[] = [
  P({ x: 30.5, lean: 26, squash: 0.18, face: 'normal', af: { a: -56, e: 80, hand: 'fist' }, ab: { a: 24, e: 50, hand: 'fist' },
    lf: { a: 50, k: 98 }, lb: { a: -14, k: 74 }, cape: capeWind(0.5, -35), tail: { a: -60, ph: 0.5 } }),
  P({ x: 31, lean: 12, face: 'shout', af: { a: -46, e: 70, hand: 'fist' }, ab: { a: 62, e: 78, hand: 'fist' },
    lf: { a: 26, k: 44 }, lb: { a: -16, k: 26 }, cape: capeWind(1.5, -30), tail: { a: -50, ph: 1.5 } }),
  // 当たり:つま先から拳までを縦に伸ばす
  P({ ground: false, y: 34, lean: 4, squash: -0.08, face: 'shout', tilt: -1, af: { a: -58, e: 40, hand: 'fist' }, ab: { a: 158, e: 4, hand: 'fist' },
    lf: { a: 46, k: 96 }, lb: { a: -8, k: 30, f: 14 }, cape: { a: -12, len: 27, ph: 2.5, w: 8, amp: 2 }, tail: { a: -14, ph: 2.5 } }),
  P({ ground: false, y: 34, lean: -8, face: 'grin', af: { a: -52, e: 74, hand: 'fist' }, ab: { a: 146, e: 8, hand: 'fist' },
    lf: { a: 44, k: 88 }, lb: { a: 4, k: 44 }, cape: { a: 5, len: 24, ph: 3.5, w: 11, amp: 2 }, tail: { a: -34, ph: 3.5 } }),
  P({ lean: 4, squash: 0.08, face: 'grin', af: HIP_F, ab: { a: 132, e: 26, hand: 'fist' },
    lf: { a: -20, k: 26 }, lb: { a: 32, k: 40 }, cape: capeIdle(4.5), tail: { a: -45, ph: 4.5 } })
];

// ---------- 16 飛び蹴り:跳んで、脚を伸ばして突っこむ ----------
const flyKick: Pose[] = [
  P({ x: 30, lean: 28, squash: 0.16, face: 'normal', af: { a: -70, e: 30, hand: 'fist' }, ab: { a: -30, e: 60, hand: 'fist' },
    lf: { a: 54, k: 104 }, lb: { a: -8, k: 74 }, cape: capeWind(0.5, -40), tail: { a: -60, ph: 0.5 } }),
  P({ ground: false, y: 31, lean: 6, face: 'shout', af: { a: -50, e: 60, hand: 'fist' }, ab: { a: 118, e: 24, hand: 'fist' },
    lf: { a: 88, k: 130 }, lb: { a: 20, k: 92 }, cape: { a: -40, len: 26, ph: 1.5, w: 10, amp: 2 }, tail: { a: -40, ph: 1.5 } }),
  P({ ground: false, y: 34, lean: -26, face: 'shout', af: { a: -80, e: 30, hand: 'fist' }, ab: { a: 110, e: 30, hand: 'fist' },
    lf: { a: 94, k: 14 }, lb: { a: 40, k: 115 }, cape: capeWind(2.5, -115), tail: { a: -98, ph: 2.5, len: 8 } }),
  // 当たり:蹴り足をいちばん遠くまで伸ばす
  P({ ground: false, x: 32, y: 34, lean: -34, squash: -0.05, face: 'shout', af: { a: -96, e: 24, hand: 'fist' }, ab: { a: 118, e: 22, hand: 'fist' },
    lf: { a: 98, k: 0 }, lb: { a: 52, k: 126 }, cape: capeWind(3.5, -118), tail: { a: -100, ph: 3.5, len: 8 } }),
  P({ ground: false, y: 31, lean: -6, face: 'grin', af: { a: -60, e: 50, hand: 'fist' }, ab: { a: 84, e: 40, hand: 'fist' },
    lf: { a: 40, k: 70 }, lb: { a: 10, k: 60 }, cape: { a: -20, len: 27, ph: 4.5, w: 10, amp: 2 }, tail: { a: -30, ph: 4.5 } }),
  P({ lean: 14, squash: 0.12, face: 'grin', af: GUARD_F, ab: GUARD_B,
    lf: { a: -24, k: 40 }, lb: { a: 40, k: 62 }, cape: capeIdle(5.5), tail: { a: -45, ph: 5.5 } })
];

// ---------- 17 投げ:つかんで頭の上へ持ち上げ、前へ放り投げる ----------
const throwMove: Pose[] = [
  P({ lean: 28, squash: 0.08, face: 'grin', af: { a: 74, e: 14, hand: 'open' }, ab: { a: 66, e: 20, hand: 'open' },
    lf: { a: 30, k: 60 }, lb: { a: -20, k: 40 }, cape: capeWind(0.5, -30), tail: { a: -55, ph: 0.5 } }),
  P({ lean: 6, squash: 0.12, face: 'shout', afBehindHead: true, af: { a: 156, e: 20, hand: 'open' }, ab: { a: 134, e: 24, hand: 'open' },
    lf: { a: 28, k: 58 }, lb: { a: -14, k: 50 }, cape: capeWind(1.5, -25), tail: { a: -45, ph: 1.5 } }),
  P({ lean: -8, squash: 0.03, face: 'shout', afBehindHead: true, af: { a: -156, e: -22, hand: 'open' }, ab: { a: 152, e: 20, hand: 'open' },
    lf: { a: -20, k: 6 }, lb: { a: 26, k: 16 }, cape: capeIdle(2.5), tail: { a: -35, ph: 2.5 } }),
  P({ lean: -24, squash: 0.08, face: 'shout', afBehindHead: true, af: { a: -146, e: -24, hand: 'open' }, ab: { a: 176, e: 34, hand: 'open' },
    lf: { a: 14, k: 30 }, lb: { a: 34, k: 48 }, cape: capeIdle(3.5), tail: { a: -25, ph: 3.5 } }),
  P({ x: 32, lean: 30, squash: -0.03, face: 'shout', af: { a: 84, e: 2, hand: 'open' }, ab: { a: 92, e: 4, hand: 'open' },
    lf: { a: -40, k: 6, f: 58 }, lb: { a: 46, k: 48 }, cape: capeWind(4.5, -84), tail: { a: -90, ph: 4.5 } }),
  P({ lean: -2, face: 'wink', af: HIP_F, ab: { a: 64, e: 34, hand: 'thumb' },
    lf: { a: -18, k: 0, f: -90 }, lb: { a: 22, k: 10 }, cape: capeIdle(5.5), tail: { a: -45, ph: 5.5 } })
];

// ---------- 18 ヒップアタック:後ろ向きに跳び、空中で座った形のままお尻で当たって、はね返ってしりもち ----------
// シーンでは左向きにして出す(お尻が右の相手に向く)。ここでは右向きのまま描く
const hipAttack: Pose[] = [
  P({ lean: 24, squash: 0.16, face: 'grin', af: { a: -70, e: 24, hand: 'fist' }, ab: { a: -40, e: 40, hand: 'fist' },
    lf: { a: 58, k: 104 }, lb: { a: 34, k: 98 }, cape: capeIdle(0.5), tail: { a: -50, ph: 0.5 } }),
  P({ ground: false, y: 33, lean: 6, face: 'shout', afBehindHead: true, af: { a: -140, e: -20, hand: 'open' }, ab: { a: 132, e: 20, hand: 'open' },
    lf: { a: 70, k: 110 }, lb: { a: 55, k: 100 }, cape: { a: -20, len: 26, ph: 1.5, w: 9, amp: 2 }, tail: { a: -20, ph: 1.5 } }),
  // 当たり:座った形で、お尻をいちばん後ろへ突き出す
  P({ ground: false, x: 29.5, y: 38, lean: 8, face: 'shout', tilt: -1, af: { a: 62, e: 18, hand: 'open' }, ab: { a: 84, e: 20, hand: 'open' },
    lf: { a: 88, k: 10 }, lb: { a: 76, k: 24 }, cape: { a: 18, len: 24, ph: 2.5, w: 10, amp: 2 }, tail: { a: -6, ph: 2.5 } }),
  P({ ground: false, x: 29, y: 40, lean: 16, squash: 0.14, face: 'smug', tilt: 0, af: { a: 70, e: 16, hand: 'open' }, ab: { a: 92, e: 24, hand: 'open' },
    lf: { a: 98, k: 6 }, lb: { a: 86, k: 18 }, cape: { a: 34, len: 22, ph: 3.5, w: 10, amp: 2 }, tail: { a: -150, ph: 3.5, len: 7 } }),
  P({ ground: false, y: 32, lean: -16, face: 'shock', afBehindHead: true, af: { a: -132, e: -20, hand: 'open' }, ab: { a: 126, e: 14, hand: 'open' },
    lf: { a: 48, k: 36 }, lb: { a: 16, k: 50 }, cape: { a: -40, len: 26, ph: 4.5, w: 9, amp: 2 }, tail: { a: -30, ph: 4.5 } }),
  P({ ground: false, y: 47, lean: -22, face: 'grin', af: { a: -30, e: 10, hand: 'open' }, ab: { a: -20, e: 10, hand: 'open' },
    lf: { a: 86, k: 14 }, lb: { a: 76, k: 30 }, cape: { a: -70, len: 20, ph: 5.5, w: 9 }, tail: { a: -60, ph: 5.5 } })
];

export const HERO_ROWS: Pose[][] = [
  idle, run, charge, punch, stomp, special, pass, stop, oops, okay, winPose, winArms, winFist, winShy, kick, uppercut, flyKick,
  throwMove, hipAttack
];
