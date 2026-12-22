# 開発の手引き

ゲームの中身の決まりは`docs/SPEC.md`(ステージ1と全体)、`docs/STAGE2.md`(ステージ2)、`docs/STAGE3.md`(ステージ3)、`docs/STAGE4.md`(ステージ4)、`docs/FREEPLAY.md`(フリープレイ)、絵の決まりは`docs/ART_SPEC.md`にあります。文はステージ3が`docs/STAGE3_TEXT.md`、ステージ4が`docs/STAGE4_TEXT.md`にまとめてあります。手元で動かすコマンド(`npm ci`、`npm run dev`など)は`README.md`の「手元で動かす」にあります。ここには、コードをさわるときに知っておくと早いことを書きます。途中の場面から始めるURL、開発用のページ、ブラウザで確認するスクリプト(`tools/`)は`docs/DEV_TOOLS.md`にあります。

コードの説明は、それぞれのファイルの先頭にくわしく書いてあります。ここはその地図です。

## フォルダの中身

| 場所 | 中身 |
|---|---|
| `index.html` | ゲームのページ。共有されたときの画像や説明、ホーム画面のアイコン、スクリプトを読みこむ間に出す「読みこみ中…」もここに書いてある |
| `src/main.ts` | 入口。Phaserを起動して、場面(シーン)を並べる |
| `src/config.ts` | 画面の大きさ、字のフォント、UIの色、シーンの名前 |
| `src/layout.ts`、`src/hires.ts` | 画面の大きさの決め方と、字を細かく描く仕組み |
| `src/run.ts` | 1回のプレイの状態。シーンの間はこれで受け渡す。波のあとの行き先(`nextAfterStreet`、`nextAfterReview`)もここ。フリープレイを始める`startFreeRun`と、フリープレイの波のあとの行き先`nextAfterFreeStreet`もここ |
| `src/settings.ts` | 一時停止のメニューで切りかえる設定(光と揺れを弱くする、ゆっくりモード)。そのスマホの中に覚える |
| `src/logic/` | ルール、数字、文章、記録。Phaserを使わないので、テストはここに集まっている(どのファイルが何を受け持つかは下の「場面の流れ」の終わり) |
| `src/scenes/` | 場面ごとの画面。大きい場面は小文字のフォルダに部品を分けている(`sort/`、`street/`、`boss/`、`review/`、`result/`、`stageselect/`、`elevator/`)。結果発表のギャング、UFO、タイムセールラッシュ、念力は`street/gang.ts`、`street/ufo.ts`、`street/rush.ts`、`street/psychic.ts`(並べ方は`street/plan.ts`の`planTower`)、フリープレイの流れは`street/free.ts`。高層ビルの仕分けの画面の照明と机ともれは`sort/towerDesk.ts`、波の間の階の数字の場面は`Floor.ts`、エレベーターラッシュは`Elevator.ts`と`elevator/plan.ts` |
| `src/ui/` | ボタン、吹き出し、カットイン、字、一時停止のメニュー(`pause.ts`)、画面の切り替え(`transition.ts`)、光と揺れ(`fx.ts`)、煙や光の粒(`particles.ts`。動きの計算は`flow.ts`)、絵を四角の中だけに見せる切り抜き(`clip.ts`。計算は`clipMath.ts`)などの画面の部品 |
| `src/art/` | 絵。いまは全部コードで描いている。`hero/`がヒーローと顔とエフェクト、`world/`がステージ1、`world2/`がステージ2、`world3/`がステージ3、`world4/`がステージ4、`free/`がフリープレイ。物を描く共通の部品は`world/propKit.ts`、背景を描く共通の部品は`world/wrap.ts`、人の体は`world/figure.ts`、ボスの体は`world/bossKit.ts`。シートの表は`sheets.ts`、「持ち物」の窓の四角は`clueSpots.ts`(高層ビルの照明と机と小物の場所と、もれの見せ方は`towerSpots.ts`)、人の絵の塗り替え(服の色ちがいとステージ2の小物の色)は`recolor.ts`、服の色ちがいの表は`variants.ts` |
| `src/audio/` | 曲と効果音。Web Audioでその場で作る |
| `src/dev/`、`dev/` | 開発用のページ(絵、音、UI、文字の一覧)。公開するゲームには入らない |
| `src/empty.css` | 空のファイル。`npm run build:page`でフォントを入れないときに、フォントの代わりに読む(`vite.config.ts`) |
| `tools/` | ブラウザでゲームを動かして確認するスクリプト(使い方は`docs/DEV_TOOLS.md`) |
| `public/` | そのまま公開するファイル。共有用の画像`og.png`と、差し替える絵の置き場`art/` |
| `.github/workflows/` | pushのたびに動くテスト(`test.yml`)と、公開(`pages.yml`) |
| `.claude/` | Claude Codeの設定。`launch.json`は開発用のサーバーの起動、`settings.json`の`claudeMdExcludes`は、このリポジトリでは使わない全体の執筆の作法(`~/.claude/rules/writing.md`。`.md`を読むと読みこまれる)を外す。ここの`.md`は作品の本文ではないため |

フリープレイのために足したファイル:

| 場所 | 中身 |
|---|---|
| `src/logic/freeplay.ts` | 数字(`FREE`)、波ごとの時間と間(`freeTiming`)、山札の並び(`createFreePlay`)、ルールとヒーローの決めつけ(`ruleAt`、`heroChoice`、`freeRoleOf`)、空押し(`DryPress`)、クリアまでの時間(`clearTimeSec`、`formatClearTime`) |
| `src/logic/freeContent.ts` | セリフ(掛け合い、決めつけ、言い直し、殴りかかる一言と素通りの一言、オペレーターの一言)と、それを選ぶ`createFreeLines` |
| `src/logic/freeNames.ts` | 名前「フリープレイ」、小物の名前、ルールの札の文(`ruleSignText`) |
| `src/scenes/street/free.ts` | 通りの流れ(`FreeStreet`)。決めつけ、待てと行け(素通りの行けも)、空押し、言い直し、悪さ、オペレーターの一言の出し方、時計 |
| `src/scenes/street/ruleSign.ts` | 左上のルールの札と、クリアまでの時間 |
| `src/scenes/street/freeItems.ts` | 波3の小物を人に重ねて動かす |
| `src/scenes/street/common.ts`の`ATTACK_GAP`、`JUDGE_RISE` | `Street.ts`と`street/free.ts`で共通の数字(殴りかかる距離、決めつけの吹き出しの高さ)。取り返しの技の当て方`HitMode`の`recover`もここ |
| `src/scenes/street/plan.ts`の`planFree` | フリープレイの並べ方(悪さの相手、ギャングが集まる場所、置く物) |
| `src/scenes/stageselect/freeButton.ts` | ステージを選ぶ画面の「フリープレイ▶」のボタン(鍵、NEW!、ベストの時間) |
| `src/scenes/result/freeStats.ts` | 結果画面の数字の窓(フリープレイ) |
| `src/scenes/result/stats.ts` | 数字の窓の、ステージとフリープレイで共通の形 |
| `src/art/free/` | 絵(一目で分かるワル、小物、ルールの札、ヒーローの光)。小物を付ける場所は`items.ts`の`itemAnchor` |
| `tools/free_play.mjs` | フリープレイを通しで遊んで確認するスクリプト |

数え方(`stats.ts`)、称号(`titles.ts`)、記録(`records.ts`)、共有の文(`share.ts`)、共有カード(`src/scenes/result/card.ts`)は、ステージと同じファイルにフリープレイの分を足してあります。

結果発表で待てと行けを止めて教える場面(そのスマホで初めてのときだけ。`docs/SPEC.md`の「待てと行けを止めて教える」)のファイル:

| 場所 | 中身 |
|---|---|
| `src/logic/lesson.ts` | 止めて教えるかの決まり(`lessonDue`)と、オペレーターの一言(`LESSON_LINES`、8秒押さないときの`LESSON_HINTS`) |
| `src/logic/records.ts`の`needsLesson`、`markLessonSeen` | 教えたかを記録に残す(`lessonSeen`) |
| `src/scenes/street/lesson.ts` | 止める画面(`LessonPause`)。シーンの時計、動き、アニメの速さを0にして、相手とカットインと押すボタンのほかを網目で暗くする |
| `src/scenes/street/lessonLayout.ts` | 暗くする所の四角の計算(Phaserを使わない。`lessonLayout.test.ts`で確認する) |
| `src/ui/fx.ts`の`holdScene`、`releaseScene`、`isHeld`、`fxNow`、`setSceneSpeed` | 押すまで止めておく仕組み。ヒットストップと重なっても止めを切らず、終わったらふだんの速さ(早送りなら2)に戻す。止めている間は、画面の端の点滅や揺れ、飛び出す数字も止まる |
| `src/scenes/Street.ts`の`dueLesson`、`lessonPressed`、`lessonHole` | マークが出て0.3秒後に止める、押したら戻して記録に残す、明るく残す所を決める |

ほかに、あとから足した仕組みのファイル:

| 場所 | 中身 |
|---|---|
| `src/logic/titles.ts`の`collectTitles`、`decideTitle`、`titlesAt`、`placesOf` | 当てはまった称号を全部集める、大きく出す1つを決める、場所ごとの称号と称号ごとの場所(一覧の印と「〜だけ」の札)。くわしくは`docs/SPEC.md`の「称号」と「称号の一覧」 |
| `src/scenes/Result.ts` | 結果画面の右の「ほかにも取れた」の枠も出す |
| `src/scenes/TitleList.ts`と`src/logic/records.ts`の`listSeen` | 称号の一覧と、一覧で見た称号(NEWの印を消すため) |
| `src/logic/tells.ts`と`src/art/sheets.ts`の`TELL_SHEETS` | ワルの目印の小物やくずれを、見た目ごとに2〜3通りから選ぶ(ステージ1〜3)。市民の似た小物も。絵のキーは`hoodie_bad_knuckles`のように後ろに名前がつく |
| `src/logic/colorVariants.ts`、`src/art/variants.ts`、`src/art/recolor.ts`の`personSheet` | 服の色ちがい(見た目ごとに4通り)を選ぶ、色の表、塗り替えたシートを作る(`docs/ART_SPEC.md`の「服の色ちがい」) |
| `src/scenes/sort/hudLayout.ts` | 仕分けの画面の左の列の置き方(時間の下の「▲5人ぶん」と「時計ストップ中」、見た小物の並び)。Phaserを使わないので`hudLayout.test.ts`で確認する |
| `src/scenes/Sort.ts`の`slowHint`と`src/logic/records.ts`の`slowHintSeen` | 初めて時間切れになったときに、ゆっくりモードのことを1回だけ言う |
| `public/manifest.webmanifest`と`tools/icons.mjs` | ホーム画面に追加したときの名前とアイコン(下の「公開する」) |

## 場面の流れ

```
Boot→Title→StageSelect→Intro
  →Sort(波1)→Street(波1)→WaveReview(波1)
  →Sort(波2)→Street(波2)→WaveReview(波2)
  →Sort(波3)→Street(波3)→Boss→WaveReview(波3)
  →Result→(もう一回ならIntro、タイトルへならTitle)
```

- まだどのステージも遊んでいない人は、`Title`から`StageSelect`をとばして路地裏へ行く
- そのステージの掛け合いを見たか、一度遊んだことがあれば、`Intro`はとばしてすぐ`Sort`へ行く。`Title`と`StageSelect`は`src/scenes/Intro.ts`の`entrySceneFor`で行き先を決める。`Result`の「もう一回」は`Intro`へ行き、`Intro`が何も出さずに`Sort`へ進む(見たかどうかは記録の`introSeen`)
- `Street`のあとの行き先は`nextAfterStreet`(最後の波(高層ビルは波4、ほかは波3)は`Boss`、それ以外は`WaveReview`)。`WaveReview`のあとは`nextAfterReview`(次の波の`Sort`か`Result`。波を進めるのはここ)
- ショッピングモールの波2では、`Street`の中で結果発表のあとにタイムセールラッシュをする。別のシーンではない(`src/scenes/street/rush.ts`の`stepRush`など)
- 高層ビルでは、波3の`WaveReview`のあと`nextAfterReview`が`Elevator`(エレベーターラッシュ)を返し、`Elevator`が終わると波4の`Sort`へ行く。立つ位置と時間の並びは`src/scenes/elevator/plan.ts`、始まりの帯と説明と▼タップはタイムセールラッシュと同じ`src/scenes/street/rushIntro.ts`
- `Result`、`Title`、`StageSelect`から`TitleList`を開くと、開いた画面は眠らせておき、もどると元のまま起こす

高層ビル(波が4つで、波ごとに階が変わる。`nextAfterReview`が読む`run.stage.def.floors`)は、波と波の間に階の数字だけの`Floor`をはさみます(波3のあとはラッシュがあるのではさまない)。

```
Boot→Title→StageSelect→Intro
  →Sort(波1)→Street(波1)→WaveReview(波1)→Floor(18F)
  →Sort(波2)→Street(波2)→WaveReview(波2)→Floor(35F)
  →Sort(波3)→Street(波3)→WaveReview(波3)→Elevator
  →Sort(波4)→Street(波4)→Boss→WaveReview(波4)
  →(高層ビルのボスを初めて倒したときだけEnding)→Result→(もう一回ならIntro、タイトルへならTitle)
```

フリープレイ(`run.mode`が`'free'`)は、`Sort`、`WaveReview`、`Boss`を通りません。

```
StageSelect(フリープレイ▶)→Intro(初めてのときだけ)
  →Street(波1)→Street(波2)→Street(波3)
  →Result→(もう一回ならStreet、タイトルへならTitle)
```

- `StageSelect`は`startFreeRun`をしてから、`src/scenes/Intro.ts`の`freeEntryScene`で行き先を決める(掛け合いを見たかは記録の`freeIntroSeen`)
- `Street`の流れは`src/scenes/street/free.ts`の`FreeStreet`が受け持つ(`Street.ts`の`free`)。技と吹っ飛びは`Street.ts`、ギャングの組とUFOは`street/gang.ts`と`street/ufo.ts`の部品を、ステージと同じものを使う
- `Street`のあとの行き先は`nextAfterFreeStreet`(波1と波2は次の波の`Street`、波3は`Result`。波を進めるのはここ)
- 波ごとの背景、ルール、言い直しは`currentFreeWave(run)`で読む。クリアまでの時計は`run.free.clockMs`に積み上げる

| シーン | 画面 |
|---|---|
| Boot | 読み込み。絵を用意して、字を読み込む |
| Title | タイトル。ここで音を鳴らし始める |
| StageSelect | ステージを選ぶ |
| Intro | ステージ前の掛け合い |
| Sort | 仕分け |
| Street | 結果発表(ヒーローが仕分け通りに動く)。モールの波2はタイムセールラッシュも。フリープレイの通りもこのシーン |
| Boss | ボス戦。高層ビルの念力の選択、窓のひび、朝日は`boss/choice.ts`と`boss/sunrise.ts` |
| WaveReview | 波ごとの答え合わせ |
| Floor | 高層ビルの波の間の、階の数字だけの短い場面(波1と2、波2と3の間) |
| Elevator | エレベーターラッシュ(高層ビルの波3の答え合わせのあと、波4の仕分けの前) |
| Ending | 終わりの場面。高層ビルのボスを初めて倒したときだけ、最後の答え合わせと結果画面の間に出す(行き先は`run.ts`の`sceneAfterLastReview`) |
| Result | 結果画面と共有 |
| TitleList | 称号の一覧(結果画面、タイトル、ステージを選ぶ画面から開く) |

ほかのシーンの上に重ねて出すシーンが2つあります。

| シーン | 中身 |
|---|---|
| `UiPause` | 一時停止のメニュー。掛け合い、仕分け、結果発表、ボス戦の上に出す(`src/ui/pause.ts`) |
| `UiWipe` | 画面の切り替えのワイプ(`src/ui/transition.ts`の`goto`) |

画面の担当は、数字や文章を自分で書かずに`src/logic/`から読みます。

- 数字:`rules.ts`(ステージごとの違いは`stages.ts`)
- 文章:`content.ts`(ステージ2の文は`garageContent.ts`、ステージ3の文は`mallContent.ts`、ステージ4の文は`towerContent.ts`)
- 人の並び:`stage.ts`(ステージ2は`garage.ts`、ステージ3は`mall.ts`、ステージ4は`tower.ts`)。ワルの目印の出し分けは`tells.ts`、服の色ちがいは`colorVariants.ts`
- ステージ2のギャングの組:`gang.ts`。ステージ3のUFO:`ufo.ts`。ステージ4の念力(時間の流れ、並べ方、落ちた所で何が壊れるか):`psychic.ts`。UFOと念力の段階の進め方と順番待ちは`timedCall.ts`で共通
- ボス戦:`boss.ts`。ステージ4の念力の選択(3秒、待てと行け、押さなかった分の数え方):`bossChoice.ts`
- 称号:`titles.ts`(全部集めるのは`collectTitles`、大きく出す1つは`decideTitle`)
- 待てと行けを止めて教える場面:`lesson.ts`
- 数え方:`stats.ts`
- フリープレイの数字と並び:`freeplay.ts`、文:`freeContent.ts`と`freeNames.ts`
- 答え合わせの決め手:`reasons.ts`
- 金額の書き方と被害額のたとえ:`format.ts`
- 共有の文:`share.ts`
- 記録:`records.ts`

呼ぶ順番の例は`src/logic/index.ts`の先頭にあります。

## テスト

```sh
npm test            # vitest。src/の*.test.tsを全部動かす
npm run typecheck   # tsc
```

pushするたびに、GitHub Actions(`.github/workflows/test.yml`)で同じ2つが動きます。

`npm test`は、変換したファイルを`node_modules/.vite/vitest-fs`(環境変数`VITE_CACHE_DIR`があればその下の`vitest-fs`)に残し、2回目からはそれを使います。テストの結果がコードと合わないように見えたら、このフォルダを消してから動かし直します。

`src/art/artRules.test.ts`は、コードで描いた絵の全部(ヒーロー、ステージ1〜4、フリープレイ)が`docs/ART_SPEC.md`の色の決まりを守っているかを見るテストです。1枚15色まで、8段階の色だけ、明るい緑なし、赤紫はステージ2の人の小物だけ、黄緑の3色はステージ3だけ(フリープレイの宇宙人はよい)、超能力の紫はステージ4のもれと念力と親玉の光(と、仕分けの画面の紛らわしい市民の理由)だけ、背景は奥の絵1枚と組む壁と床で45色まで、奥の背景に透明なし、を確認します。ステージ4の絵は`src/art/world4/world4.test.ts`でも見ます(照明と小物の紫、紫のセロハンの照明、手品師のつえの先)。絵を描き足したり直したりしたら、これが通るかを見ます。フリープレイの絵は、`src/art/free/free.test.ts`でも見ます(小物と札の色、紙袋の大きさ、小物を付ける場所が絵と合うか、小物でワルの目印が隠れないか、ヒーローの光の形)。服の色ちがいの表は`src/art/variants.test.ts`で見ます(手がかりの色を使わないか、色ちがいのあとも1枚15色までか。くわしくは`docs/ART_SPEC.md`の「服の色ちがい」)。

`src/logic/published.test.ts`は、公開した版とステージ1の中身が変わっていないかを比べるテストです。答えは`src/logic/fixtures/`のJSONに入っています。このJSONは作り直さないでください。ステージ1の中身をわざと変えたときだけ、理由を書いて作り直します。仕分けの見直しで、波の時間、プロフィールの一文、オペレーターの一言はわざと変えたので、JSONは作り直さずに、それらを比べる項目から外してあります。外した文と一言が正しい一覧から出ているかは、ボスをのぞいて`src/logic/stage.test.ts`で見ます。

## 開発のダッシュボード

開発の様子を1枚のページにまとめます。開発用のサーバーはいりません。

```sh
npm run dashboard              # テストと型の確認も動かす
npm run dashboard -- --quick   # テストと型の確認をとばす
```

Node 22.18以上なら`node tools/dashboard.mjs`でも動きます。それより前だと`src/`の`.ts`を読めずに止まるので、`npm run dashboard`を使います。

`dashboard/index.html`に書き出します(gitに入れません)。出るのは、公開していない変更の数(`pages.yml`の公開の版のあとで、遊べるページに入るファイルを変えたコミットを数える。テスト、テスト用の部品、開発用のページ、ドキュメント、ボードだけのコミットは、公開してもページが変わらないので別に数える)、テストと型の確認の結果、コミットとClaudeのセッションの数、PNGにした絵の数、やることと質問、最近のコミットです。

やることと質問は`docs/BOARD.md`と`docs/BOARD_ARCHIVE.md`の表から読み、両方を合わせて数えます。作業をする人(AIも)は、作業を始めるときと終わるときに`docs/BOARD.md`を直し、人に決めてほしいことは「質問」に足します。作業の始めに読むのは`docs/BOARD.md`だけです。読む量が増えないように、`done`の行はやることと質問のそれぞれで新しい3行だけ残し、それより古い行は`docs/BOARD_ARCHIVE.md`の同じ表へIDを変えずに移します。2つのファイルの表の形は同じです。Claude Codeのセッションでは、終わるときにダッシュボードを作り直し、決まったURLのArtifactに公開し直します。人はそれをスマホで見ます。手順とURLは`CLAUDE.md`にあります。

## 文章を書くときの決まり

`src/logic/content.ts`の先頭に書いてある決まりを守ります。

- 1行は全角12文字まで、1つのセリフは2行まで(改行は`\n`)
- 半角スペースとエムダッシュは使わない
- 2人の名前はまだ決まっていないので、文の中で名前を呼ばない
- ヒーローは元気で大げさで自信満々、オペレーターはため口でツッコむ幼なじみ
- 小さい子にも読めるように、むずかしい漢字の言葉はやさしい言葉にする(「貫禄」は「オーラ」、「給仕」は「料理を運ぶ」、「新調」は「今日のために買った」など)

セリフ、プロフィール、一言、答え合わせの決め手では、同じ言葉を次の書き方にそろえます(画面の見出しやボタンの言葉は対象にしない)。

| 言葉 | この書き方にする | 使わない書き方 |
|---|---|---|
| あやしい | あやしい | 怪しい |
| ひとめ | 一目 | ひと目 |
| ぶっとばす | ぶっ飛ばす | ぶっとばす |
| おつかれさま | お疲れさま | おつかれさま |
| てをふる | 手を振る | 手をふる(「手をふく」は拭くなので、ひらがなのまま) |
| さがす | 探す | さがす |
| 人数を数えるとき | 1人 | 一人 |
| 1人きりのとき | ひとり | 一人 |
| まちがえる | 間違える、間違い | まちがえる |
| はで | 派手 | ハデ |
| ぱんぱん | パンパン | ぱんぱん |
| ねむそう | 眠そう | ねむそう |
| まわり | 周り | まわり |
| 高層ビルの照明 | 明かり | 照明(絵の名前やコードのコメントでは照明のままでよい) |
| 高層ビルの敵 | ヴィラン | 超能力者 |
| 仕分けの印 | ハンコ | 札(札はフリープレイのルールの札のこと) |
| フリープレイの行けで決めたこと | 倒す | 止める(止めるは待てで使う) |

文を足したり直したりしたら、`tools/textcheck.mjs`で禁則を確認します。

## 絵を差し替える

いまの絵は全部コードで描いています。PNGを用意すれば、そのキーだけ差し替わります。

1. `docs/ART_SPEC.md`の決まり(大きさ、色、並べ方)に合わせてPNGを作る
2. `public/art/<キー>.png`に置く(例:`public/art/hero.png`)
3. `public/art/manifest.json`に、そのキーを書き足す。コマに分かれた絵は`sheets`、1枚の絵(背景とロゴ)は`images`に入れる

```json
{ "sheets": ["hero", "face_hero"], "images": ["logo"] }
```

キーとコマの大きさは`src/art/sheets.ts`の表で決まっています(`SHEETS`と`IMAGES`)。表にないキーは読み込みません。読み込みは`src/scenes/Boot.ts`がします(読み方は`src/art/index.ts`の`loadArtPngs`)。

置いたら、まず`/dev/art.html`で確認します。差し替わった絵は、キーの横に緑で「PNG」と出ます。PNGの大きさが決まりとちがうときは赤で大きさが出て、読めなかったときは「PNGが読めない」と出ます。どちらのときも、ゲームではそのPNGを使わずにコードで描いた絵にもどります(ブラウザのコンソールにも出ます)。コマの区切りの線も出るので、コマがずれていないかも見ます。そのあとゲームの画面でも確認します(例:`?scene=Sort&stage=mall`や`?scene=Street&wave=1&sorts=civ`)。

## 煙と光の粒を足す、変える

煙、火の粉、UFOの光の粒は、コードで点を打って描いています(`src/ui/particles.ts`)。絵の決まり(色、大きさ、重なりの順)は`docs/ART_SPEC.md`の「コードで描く粒(煙と光の粒)」にあります。

| 部品 | すること | 使っている所 |
|---|---|---|
| `CurlSmoke` | 煙。渦を巻く流れに乗せて上らせる。出たばかりはまっすぐ上り、古くなるほどうねる | ボス戦のボンネットと燃える車(母艦)、結果発表の壊れたワゴンと落ちたUFO |
| `HermiteSparks` | 光の粒。出る所から、横へふくらんでから行き先へ吸いこまれる | UFOの吸い上げる光 |

動きの計算(エルミート曲線、なめらかな乱数、渦の流れ)は`src/ui/flow.ts`にまとめてあります。Phaserを使わないので、`src/ui/flow.test.ts`で確認しています。

```ts
// 車について行く煙。3秒たったら出すのをやめる(出ている粒は消えるまで流れて、全部消えたら自分で片づく)
new CurlSmoke(this, {
  x: () => car.frontX + 6, y: () => car.smokeY, depth: DEPTH_OF.car - 0.1,
  colors: SMOKE_LIGHT, rate: 35, wind: -16
}).stopAfter(3000);
```

- `x`と`y`は、数か、数を返す関数。関数にすると毎コマ読むので、動くものについて行く
- 濃さは`rate`(1秒に出す粒の数)、高さは`life`(消えるまでの秒)と`rise`(上る速さ)、横の流れは`wind`で変える
- 煙を出すものより奥(`depth`を小さく)に置くと、後ろから立ちのぼって見える
- シーンの時計の速さに合わせて動くので、ヒットストップの間は止まり、早送りの間は速くなる。一時停止の間は止まる。シーンが終わると片づく
- 見た目だけの乱数なので`Math.random`を使う。ゲームの中身の乱数(`rng`)は使わない(遊ぶたびの並びが変わってしまうため)

ブラウザで確認するときは、開発ツールから場面を早く進められます。

| 見たいもの | 開くURLと、開発ツールですること |
|---|---|
| ボンネットの煙 | `?scene=Boss&stage=garage`(母艦は`stage=mall`)。連打が始まったら`bossScene.boardCar()`で車に乗せ、`Object.defineProperty(bossScene.fight, 'hpRatio', { get: () => 0.2 })`で体力を3割より少なく見せる |
| 燃える車、噴水に落ちた母艦 | 上のあとに`bossScene.onDefeated()`。煙が見えるのは、次の画面に変わるまでの2秒ほど |
| UFOの光の粒と、落ちたUFOの煙 | `?scene=Street&stage=mall&wave=1&sorts=civ&seed=3`。UFOが光で吸い上げ始めたら`streetDev.goHandler()`で行けを押す |

Playwrightで撮るときは、コンテナの中などで1秒に数コマしか動かないと、粒が少なく、動きもゆっくりに見えます(1コマで進める時間は0.05秒までにしているため)。濃さや動きは、スマホの実機でも見ます。

## 公開する

公開は`.github/workflows/pages.yml`で、GitHub Pagesに出します。作りかけが出ないように、手で動かしたときだけ公開します。

1. GitHubのActionsの画面で「Pages」を選び、「Run workflow」を押す
2. 「公開する版」に、公開したいコミット(かタグかブランチ)を入れる。コミットは40文字の完全な番号で入れる(短い番号だとコードを取り出すところで失敗する)。最初から入っているのは、いま公開している版
3. テスト(`npm test`)と組み立て(`npm run build`。型の確認もする)が通ると公開される

公開したら、`pages.yml`の`default`を公開した版のコミットに書きかえてコミットします(次に動かすときの既定になり、いまどの版を公開しているかも分かる)。いまどの版を公開しているかと、その版に何が入っているかは、`pages.yml`の`default`と、その上のコメントに書きます(ダッシュボードもこのコメントを読んで出す)。

新しいリポジトリで初めて動かすときだけ、GitHubの Settings → Pages → Source を「GitHub Actions」にしておきます。

共有されたときに出る画像`public/og.png`は、絵を変えたら`tools/result_og.mjs`で作り直します。

ホーム画面に追加したときの名前とアイコンは`public/manifest.webmanifest`に書いてあります(iPhoneは`index.html`の`apple-touch-icon`を使う)。アイコンは`tools/icons.mjs`で作ります。ページの中の場所はどれも相対の書き方なので、GitHub Pagesの`/StupidHero/`の下でもそのまま使えます(`vite.config.ts`の`base`が`./`)。オフラインで遊ぶための仕組み(サービスワーカー)はまだ入れていません。
