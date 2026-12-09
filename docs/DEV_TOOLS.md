# 動かして確認する手引き

開発用のサーバーやブラウザでゲームを動かして確認するときに読みます。コードの地図は`docs/DEVELOP.md`、手元で動かすコマンドは`README.md`の「手元で動かす」にあります。

## 途中の場面から始める

開発用のサーバー(`npm run dev`)で開いたときだけ、URLの後ろに書いた場面から始められます。公開した版では効きません。

| 書き方 | 意味 |
|---|---|
| `?scene=Sort` | 始める場面。`Intro`、`Sort`、`Street`、`Boss`、`WaveReview`、`Result`、`TitleList`など。`Intro`は見たことがあっても毎回出る |
| `&stage=garage` | ステージ2で始める(鍵が開いていなくてもよい)。`&stage=mall`でステージ3、`&stage=tower`でステージ4(高層ビル)。書かなければ路地裏 |
| `&wave=2` | 始める波(1〜3、高層ビルは1〜4)。書かなければ1、`Boss`と`Result`のときは最後の波、`Elevator`のときはラッシュの次の波(高層ビルなら4) |
| `&seed=123` | 人の並びを決める種。同じ種なら毎回同じ並びになる。書かなければ12345 |
| `&sorts=truth` | 飛ばした波の仕分けの決め方。`truth`全部正しく、`random`でたらめ(書かないときはこれ)、`bad`全員ワル、`civ`全員市民 |
| `&attack=punch` | 結果発表でヒーローがワルを殴るときの技を決める。`charge`、`punch`、`stomp`、`uppercut`、`flykick`、`throw`、`hip`、`special`。ボスが正体を現す場面では`throw`を書いても投げず、ふつうに選ぶ |
| `&free=1` | フリープレイで始める(`Street`か`Result`)。`Street`では`&wave`で始める波を決められる(時計は0から)。ゆっくりモードは一時停止のメニューの設定のまま |
| `&unlocked=alley,garage` | フリープレイで開いているステージ(出てくる人と背景)。書かなければ路地裏だけ |
| `&threat=8` | フリープレイで、モヒカンが逃げるまでの秒数をのばす(行けのマークが2つ出る場面を作るため) |
| `&cards=4` | ステージを選ぶ画面(`?scene=StageSelect`)で、カードを4枚に増やして並べ方とずらし方を見る(足りない分は前のカードをくり返す) |
| `&justunlocked=mall` | ステージを選ぶ画面で、そのステージが開いたばかりの演出をする(自動でずらしてから鍵がこわれる。ページを開いて最初の1回だけ) |

場面の名前は大文字と小文字を区別しません(`?scene=street`でもよい)。

例:

- `http://localhost:5173/?scene=Street&wave=3&sorts=civ`(ボスを市民にした波3の結果発表)
- `http://localhost:5173/?scene=Boss&stage=garage`(女ボスとのボス戦)
- `http://localhost:5173/?scene=WaveReview&wave=2&sorts=random`(波2の答え合わせ)
- `http://localhost:5173/?scene=Street&stage=mall&wave=1&sorts=civ`(宇宙人を見逃して、UFOが来るモールの結果発表)
- `http://localhost:5173/?scene=Street&stage=mall&wave=2&sorts=truth`(波2の結果発表のあとにタイムセールラッシュ)
- `http://localhost:5173/?scene=Boss&stage=mall`(宇宙人の親玉とのボス戦。体力が半分を切ると母艦に乗りこむ)
- `http://localhost:5173/?scene=Elevator&stage=tower`(エレベーターラッシュ。波1〜3の仕分けを埋めて、波4の前から)
- `http://localhost:5173/?scene=Street&free=1&wave=3&unlocked=alley,garage,mall`(フリープレイの波3から。`unlocked`は開いているステージで、書かなければ路地裏だけ)

結果画面には見本の数字があります(`src/scenes/result/sample.ts`)。

| 書き方 | 出る称号 |
|---|---|
| `?scene=Result&sample=granny` | おばあちゃんの敵(書かないときはこれ) |
| `?scene=Result&sample=demolition` | 歩く解体工事 |
| `?scene=Result&sample=flawless` | 完全無欠のヒーロー |
| `?scene=Result&sample=runaway` | 正義の暴走機関車 |
| `?scene=Result&sample=kind` | やさしすぎるヒーロー |
| `?scene=Result&sample=roundup&stage=garage` | 一網打尽 |
| `?scene=Result&sample=driver&stage=garage` | ギャングの見送り係 |
| `?scene=Result&sample=guide&stage=mall` | 宇宙人の案内係 |
| `?scene=Result&sample=sale&stage=mall` | タイムセールの守り神 |
| `?scene=Result&sample=hunter&stage=mall` | UFOハンター |
| `?scene=Result&sample=top&stage=tower` | 最上階のヒーロー(高層ビルのボスを初めて倒した。記録はまだ倒していないことにする) |

- `&stage=garage`、`&stage=mall`、`&stage=tower`をつけて`sample`を書かないときは、そのステージのふつうの見本になる(モールは買い物客が1人さらわれた数字、高層ビルは念力で運ばれた物が市民に落ちた数字)
- 路地裏の見本に`&unlock=1`を足すと、「地下駐車場が開いた」の知らせも出ます。地下駐車場の見本に足すと「モールが開いた」、モールの見本に足すと「高層ビルが開いた」です(例:`?scene=Result&sample=roundup&stage=garage&unlock=1`)
- 見本は本当の記録を書きかえません(その場かぎりの記録に書く)。前の記録を入れてあるので、NEWの印が出る。`&new=0`で前の記録を入れない
- `?scene=Result&free=1`でフリープレイの結果画面の見本(`&sample=sitter`、`interp`、`letitbe`でフリープレイだけの3つの称号。`&more=1`で「ステージを進めると、出てくる人が増えるよ」も出る)

開発用のサーバーでは、ブラウザの開発ツールからゲームの中身をさわれます(`tools/`のスクリプトが使う)。

| 名前 | 中身 |
|---|---|
| `window.__game` | ゲーム全体 |
| `window.__sh` | タイトル、ステージを選ぶ画面、掛け合い、仕分け、階の数字の場面(`Floor`)、終わりの場面(`Ending`)の中身 |
| `window.streetDev` | 結果発表のシーン(フリープレイの通りの中身は`streetDev.free`) |
| `window.bossScene` | ボス戦のシーン(途中の場面から始めたときだけ) |
| `window.liftDev` | エレベーターラッシュのシーン(`src/scenes/Elevator.ts`) |
| `window.reviewDev` | 答え合わせ |
| `window.resultDev` | 結果画面 |
| `window.titleListDev` | 称号の一覧 |
| `window.pauseDev` | 一時停止のメニューのボタン |

そのスマホの中に覚えるもの(localStorage):

| キー | 中身 |
|---|---|
| `stupidhero.settings.v1` | 設定 |
| `stupidhero.records.v2` | 記録(称号、掛け合いを見たか`introSeen`、ラッシュを見たか`rushSeen`、結果発表で待てと行けを止めて教えたか`lessonSeen`(`['stop', 'go']`)も。フリープレイの記録`free`、フリープレイの掛け合いを見たか`freeIntroSeen`、「ステージを進めると、出てくる人が増えるよ」を出したか`freeMoreHintShown`、最後に遊んだステージ`lastStage`、称号の一覧で見た称号`listSeen`、高層ビルの終わりの場面を見たか`endingSeen`、時間切れでゆっくりモードのことを教えたか`slowHintSeen`(一時停止のメニューでゆっくりモードをオンにしたときも残す)も) |
| `stupidHero.muted` | 音を切ったか |

初めての人の流れ(ステージ選びをとばす、掛け合いを出す、結果発表で待てと行けを止めて教える)を見直すときは、記録を消してから開きます(古い`stupidhero.records.v1`が残っていれば、それも消す。あると読みこんで遊んだことになる)。

## 開発用のページ

開発用のサーバーで開きます。

| ページ | 中身 |
|---|---|
| `/dev/art.html` | 絵の一覧。`?keys=hero,fx_aura`で絞りこみ、`?scale=3`で拡大。ゲームと同じく`public/art/`のPNGを読み、PNGで差し替わった絵はキーの横に「PNG」と出す。いちばん下に、フリープレイの人に波3の小物を重ねた見本(`itemAnchor`の場所。右向きと左向き)を並べる(`?keys=`で`fp_`のキーを選んだときも出る) |
| `/dev/audio.html` | 曲と効果音を1つずつ鳴らす。「数字で確認する」で音の大きさを表にする |
| `/dev/ui.html` | UIの部品。`?page=sort`、`result`、`parts`、`swipe`、`text` |
| `/dev/text.html` | ゲームに出る文を並べる。`?set=check`で禁則のまちがいだけを並べる |

## ブラウザで確認するスクリプト(tools/)

Playwrightで、スマホの大きさのブラウザを開いて指で操作します。CIでは動かさないので、手元で動かします。

動かし方:

1. 先に開発用のサーバーを立てる(`npm run dev`。ふつうは`http://localhost:5173/`で開く)
2. 別の窓でスクリプトを動かす(例:`node tools/textcheck.mjs`、`node tools/playthrough.mjs - - 5 mall truth`)

どのスクリプトも、ふつうは`http://localhost:5173/`のサーバーを開き、撮った画像を`shots/`に置きます(`shots/`はgitに入れません)。ほかのポートやほかの場所のサーバーを使うときは、環境変数`DEV_URL`に入れるか、引数で渡します(数字だけならポートとして読む)。画像の置き場所は、環境変数`SHOTS_DIR`か引数で変えられます。引数を省くかわりに`-`と書くと、ふつうの値になります。

使い方の引数は、各ファイルの先頭にくわしく書いてあります。NGが1つでもあると、終了コード1で終わります。

結果発表で待てと行けを止めて教える場面は、記録が空の端末(スクリプトが開くブラウザはいつも空)で、市民に待てのマークが出たときと、悪さのワルに行けのマークが出たときに出ます。止めている間は、教えているボタンを押すまで動きません。そのため、スクリプトは次のどちらかをします。`lib.mjs`に部品があります。

- 止めて教える場面をとばす:`skipLessons(page)`を`page.goto`の前に呼ぶ(記録に`lessonSeen`を足す)。`street_tap.mjs`は、止めて教える場面を試すところのほかはこうする
- 出たら押す:`lessonButton(page)`で押すボタンを調べて押す。`playthrough.mjs`はこうする(撮ってから押す)

`timeshots.mjs`は、オプションに`lesson`を書かなければとばします。`streetDev.stopHandler()`や`goHandler()`をじかに呼んでも、止めている場面は終わります(ボタンを押したのと同じ)。フリープレイ(`free_play.mjs`)とボス戦(`boss_test.mjs`)では出ません。

ブラウザの場所は`tools/lib.mjs`の`CHROME`で決まります。ふだんはClaude Codeのクラウドの環境に入っているChromiumを使います。ほかの場所で動かすときは、環境変数`CHROME`にブラウザの場所を入れて動かします(例:`CHROME=/usr/bin/chromium node tools/uitest.mjs`)。どちらもなければ、playwright-coreが自分でブラウザを探します。

`playwright-core`は1.56に止めています。クラウドの環境に入っているChromiumの版(1194)に合わせているためです。上げるときは、そのブラウザも合わせて変えます。

| スクリプト | ステージ | すること |
|---|---|---|
| `playthrough.mjs` | `alley`、`garage`、`mall`、`tower` | タイトルから結果画面まで自動で通しで遊び、エラーが出ないか見る。結果発表で待てと行けを止めて教える場面が出たら、撮ってから教えているボタンを押す(同じ種類が2回出たらNG)。場面ごとに画面を撮る。答え合わせでは次へを押して進み、全部の波の答え合わせを通ったかも見る。高層ビルでは、ステージを選ぶ画面でNEW!のカードが見えているか、階の数字(18Fと35F)、エレベーターラッシュ(市民にだけ待て)、念力の選択(待てと行け)、終わりの場面も見る。仕分けの決め方(`random`、`truth`、宇宙人を見逃してUFOを呼ぶ`ufo`、ボスを市民にする`bossciv`。`ufo+bossciv`のようにつなげられる)を選べる。地下駐車場、モール、高層ビルは、前のステージを倒した記録を入れてからステージを選ぶ画面で選ぶ。結果画面の共有カードと、いちばんひどい場面の写真も書き出す |
| `sort_drive.mjs` | URLで決める | 手順を並べて指で動かし、撮ったり式を調べたりする |
| `street_tap.mjs` | `alley`、`garage`、`mall`、`tower` | 結果発表で、中断と「つづける」(一時停止のメニュー)、早送り、待て、行けが効くか試す。地下駐車場は仲間が集まったところとワゴンに乗ったところの行け、モールはUFOを行けで落とす、押さずにさらわれる、タイムセールラッシュ(市民にだけ待て。エスカレーターが壊れないまま始まるか、長さが約16秒か)、高層ビルは念力で運ぶ物を早く行けで落とす(ヴィランを倒す)、ソファの上で行けを押す(何も壊れない)、押さずに市民に落ちるところを試す。`alley`では最後に、記録が空の端末で待てと行けを止めて教える場面を試す(止まっている間は時計も動きも進まない、ほかのボタンやタップでは進まない、8秒で押す所を言う一言に替わる、押すとふつうに効いて記録に残る、読みこみ直すと2回目は出ない)。ほかのところは止めて教える場面をとばす |
| `lift_test.mjs` | `tower` | エレベーターラッシュを画面の高さ384と468で、市民にだけ待て、何も押さない、全員に待ての3通りで遊ぶ。数、ほかの数字が変わらないか、長さが約17秒か、定員オーバーと見逃したヴィランの紫の光、波4の`Sort`へ続くかを見る。波3の答え合わせから`Elevator`へ来るか、2回目の説明が1つになるか、一時停止と画面を離れたときに止まるかも見る |
| `boss_test.mjs` | `alley`、`garage`、`mall`、`tower`(5つ目の引数。引数はサーバー、出力フォルダ、倍率、mode、ステージ、画面の高さ) | ボス戦を連打で試す。modeは`rush`(ふつう。書かなければこれ)、`idle`(何も押さない)、`pause`(一時停止)、`civ`(ボスを市民に仕分けたあと)、`nochoice`(高層ビルだけ。念力の選択で何も押さない)。始まりのセリフの間に行けのボタンが押せる見た目で「行けを連打!」と出ていて、押しても連打に数えず、連打が始まると「行け!」に戻るかも見る。放っておいても15秒で終わるか、一時停止で時計が止まるか、倒したあと答え合わせ(WaveReview)へ行くかも見る。地下駐車場とモールは、体力が半分を切ると車(母艦)に乗りこむところと、手が止まったときの被害額(乗る前¥50万、車¥100万、母艦¥150万が1秒ごと)、モールは倒すと噴水の¥150万が足されるかも見る。高層ビルは、念力の選択で時計が止まるか、待てと行けを押すと両方助かるか、押さないと客が落ちてシャンデリアの¥3,000万が足されるか(modeが`nochoice`)、戻ってから倒れるまで1.5秒より早くないか、倒すとシャンパンタワーの¥1,000万が足されるかも見る。端末が重くて確認したい瞬間に間に合わなかったものは、NGではなくSKIPと出す(ほかのものを止めて動かし直す) |
| `free_play.mjs` | 開いているステージを5つ目の引数で渡す(書かなければ3つとも。引数はサーバー、出力フォルダ、押し方、種、開いているステージ) | フリープレイの3つの波を通しで遊び、落ちないか、結果画面まで行くか、数が合うかを見る。場面ごとに画面を撮る。押し方を選べる(書かなければ`both`)。`good`は市民への待てとワルへの行けのマークが出たらすぐ押し、素通りしかけたワルをどれも悪さの前に倒すかを見る。`civgo`は`good`に加えて素通りしかけた市民に1回だけ行けを押し、市民のけがと3秒の足し分に数えるかを見る。`none`は何も押さない。`late`は待てをギリギリに押してワルにも1回待てを押し、行けは悪さのマークだけに押す。`two`は行けのマークが2つ出る場面と光の拳を試す。`early`は行けを悪さの前ぶれ(モヒカンが走り出す、ギャングの口笛、UFOへの合図)で押し、覚えた行けがマークが出た瞬間に全部効いて空押しが0かを見る。`gang1`はギャングの組の1人目にだけ行けを押し、1人で口笛を吹いた2人目はそのマークで押す。`gang1x`は2人目にも押さず、組を「行けで決めた」に数えないかを見る。`wavego`は素通りしかけたワルへの行けを、ヒーローが手を振り始めてから押す。`both`は`good`と`none`、`all`は9つとも。環境変数`SLOW=1`でゆっくりモード、`REDUCE=1`で「光と揺れを弱くする」をオンにして始める |
| `result_sharetest.mjs` | `alley`、`garage`、`mall`、`tower`、`free` | 結果画面の共有ともう一回を試す(共有メニューがあるとき、ないとき、キャンセルされたとき、失敗したとき、パソコン)。共有の文が見出し、#StupidHero、URLの3行か、「画像を保存」でPNGを保存できるかも見る。`free`はフリープレイの結果画面で、もう一回で掛け合いを出さずに`Street`へ行くかも見る |
| `result_shot.mjs` | URLの後ろに`stage=`を書く | 結果画面と共有カードの画像を書き出す |
| `result_og.mjs` | | 共有用の画像`public/og.png`をゲームの絵で作り直す |
| `textcheck.mjs` | | ゲームの全部の文を折り返して、禁則のまちがいがないか見る |
| `audioCheck.mjs` | | 曲と効果音の音の大きさを測り、音が割れていないか、無音でないかを見る。フリープレイの曲(`free1`〜`free3`)の切りかえと、決めつけと空押しの音も見る。高層ビルの曲(`street4`、`boss4`、`lift4`)は、平均の大きさがほかの曲とそろっているか、`lift4`の速くなっていく前奏が17〜20秒かも見る |
| `uitest.mjs` | | UIの部品(`/dev/ui.html`)をタッチで試す |
| `stageselect_scroll.mjs` | | ステージを選ぶ画面を高さ384と468で開いて撮り、4枚のカードがあるか、NEW!のカードが見えているか、指で上下にずらせるか、はじくとすべって端で止まるか、8ドットまでの動きならカードを選ぶか、開いたばかりの高層ビルまで自動でずれるかを見る |
| `timeshots.mjs` | URLで決める | 決めた時間ごとに画面を撮る。`w=`で幅、`full`でページ全体を撮る(1枚だけ撮るときもこれを使う)。結果発表で待てと行けを止めて教える場面は、`lesson`を書かなければとばす |
| `dashboard.mjs` | | 開発のダッシュボードを作る(`npm run dashboard`。`--quick`でテストと型の確認をとばす。`docs/DEVELOP.md`の「開発のダッシュボード」) |
| `artsheet.mjs` | | コードで描いた絵のシートと背景を、ブラウザもサーバーもなしでPNGに書き出す(例:`node tools/artsheet.mjs hero 4`で`shots/art/hero.png`。引数はキー、倍率、出力フォルダ。`tw_`のように表にない頭を書くと、それで始まるキーを全部)。コマの境目に線を入れる。絵を描き直すときに見比べる用。`node tools/artsheet.mjs variants 3`で、服の色ちがいの見本を見た目ごとに書き出す(`shots/art/variants_<見た目>.png`。`variants:hoodie,guard`で見た目を絞る) |
| `icons.mjs` | | ホーム画面のアイコン(`public/icon-192.png`、`public/icon-512.png`、`public/apple-touch-icon.png`と、Androidが丸や角丸に切りぬく用の`public/icon-maskable-192.png`、`public/icon-maskable-512.png`。maskableは頭をまん中の丸に入れる)を、ヒーローの顔のカットインの絵から、ブラウザもサーバーもなしで書き出す。顔の絵を描き直したら動かす(`node tools/icons.mjs`) |
| `lib.mjs` | | 上のスクリプトで共通に使う部品 |
| `png.mjs` | | PNGを書き出す部品(`artsheet.mjs`と`icons.mjs`が使う) |

引数の順はスクリプトによってちがいます。多くはサーバーが先で出力フォルダが次ですが、`result_sharetest.mjs`、`result_shot.mjs`、`uitest.mjs`は出力フォルダが先、`result_og.mjs`は出力PNGが先です。迷ったら各ファイルの先頭を見ます。
