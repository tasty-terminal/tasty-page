<!-- source-hash: 0aaab4f6e125 -->
# 複数のコンピューターにタスクを分配する

Tasty のネットワークを使うと、ノート PC からタスクを送信し、ビルドツールのあるデスクトップ PC で実行できます。Tasty 0.18.0 から利用できます。ネットワークの構成は CLI でのみ行えます。

- **マスター**（`master`）はネットワークを構成し、タスクを割り当てます。自分でもタスクを実行できます。
- **ハブ**（`hub`）は自分のリストにあるコンピューターを接続し、リクエストと結果を中継します。
- **リーフ**（`leaf`）は受け取ったリクエストを処理します。ほかのコンピューターには接続しない既定の役割です。

## おすすめの作業手順

あらかじめネットワークを構成し、マスターを AI エージェントの司令塔として使うのがおすすめです。マスターでランナーを起動してから、そこで AI エージェントを起動し、作業を依頼してください。エージェントがタスクを作成して Tasty に送信すると、マスターが各タスクの条件に合うコンピューターに割り当てます。

別のコンピューターを使うときは、[マスターにリモートで接続（attach）](../remote/attach.md)して、同じワークスペースで作業を続けてください。

## 1 台だけで使う

そのコンピューターをマスターに設定してください。ネットワークを別途構成する必要はありません。[タスクを送信する](#タスクを送信する) に進んでください。

```sh
tasty tool network role master
```

## 2 台を接続する

### 1. 接続先を登録する

両方のコンピューターで Tasty 0.18.0 以降を起動してください。ノート PC からデスクトップ PC に SSH で接続できることを確認し、[リモート接続プロファイルの作成手順](../remote/attach.md) に従って `tasty-attach` プロファイルを保存してください。ここではプロファイル名を `desk-ssh`、マシン一覧での名前を `desk` とします。

ノート PC でデスクトップ PC を登録してください。構成時には一覧にあるすべてのリモートコンピューターへの接続を試みるので、一覧も確認してください。

```sh
tasty tool machine add desk --profile desk-ssh
tasty tool machine list
```

### 2. 役割を決める

デスクトップ PC で次のコマンドを実行してください。

```sh
tasty tool network role leaf
```

ノート PC をマスターに設定してください。

```sh
tasty tool network role master
```

### 3. ネットワークを構成して確認する

ノート PC でネットワークを構成し、保存された結果を確認してください。

```sh
tasty tool network configure
tasty tool network show
```

`desk` の役割（`role`）が `leaf`、状態（`state`）が `connected` であることを確認してください。デスクトップ PC では次のコマンドでマスターのデバイス ID を確認できます。どのネットワークにも属していない場合は `null` が返ります。

```sh
tasty tool network membership
```

### ハブを経由して接続する

デスクトップ PC からしか 3 台目に接続できない場合は、手順 1 と同様にデスクトップ PC で 3 台目を登録してください。次のコマンドでデスクトップ PC をハブに変更し、ノート PC で手順 3 を繰り返してください。

```sh
tasty tool network role hub
```

## タスクを送信する

マスターでランナーを起動し、コンピューター名を出力するタスクを送信してください。この例では各コンピューターで `hostname` コマンドが使えることを前提とします。

```sh
tasty agent task-run --action start
tasty agent task-create --name where --command '{"kind":"run","command":["hostname"]}'
tasty agent task-list --json
```

`tasks` から作成したばかりの `where` を探してください。`state.kind` は実行状態、`placed_on.machine` はタスクを引き受けたコンピューターです。デバイス ID（`placed_on.device_id`）を構成結果と照合してください。まだ割り当てられていない場合は、もう一度一覧を確認してください。

### ラベルで実行先を選ぶ

デスクトップ PC で現在のラベルを確認し、`build` を付けてください。`set` は一覧全体を置き換えます。残したいラベルは `build` の後にスペースで区切って指定してください。

```sh
tasty tool network labels
tasty tool network labels set build
```

マスターでラベルを再取得し、タスクを送信してください。`build` がデスクトップ PC にしかなければ、このタスクはそこでのみ実行されます。`--label` を複数回指定すると、すべてのラベルが必要になります。

```sh
tasty tool network labels refresh
tasty agent task-create --name where-build --label build --command '{"kind":"run","command":["hostname"]}'
tasty agent task-list --json
```

### 送信元だけで実行する

このコンピューターにしかないファイルを使う場合は、タスクに `--local` を付けてください。`--label` とは併用できません。[ワークフロー](tasks.md) 全体をここで実行するには、定義の最上位に `"local": true` を指定してください。

```sh
tasty agent task-run --action start
tasty agent task-create --name here --local --command '{"kind":"run","command":["hostname"]}'
```

### ハブやリーフから送信する

`local` を指定しない場合は、マスターが送信内容を取得して実行先を選びます。送信元がネットワークに属していない場合は警告が表示され、参加するまで自動実行が保留されます。

送信元でタスクの送信履歴を確認し、結果を問い合わせてください。`3` は送信時の応答にある `handed_over.seq` の値に置き換えてください。

```sh
tasty tool network handed-over
tasty tool network handed-over 3
```

## 電源を切る、またはネットワークから外す

**新しいタスクの受け付けを停止するか、ネットワークから離脱してから電源を切ってください。**

- **引き受けたタスクを終えてから電源を切る場合**は、そのコンピューターで次のコマンドを実行してください。ネットワークに残り、すでに引き受けたタスクは続行します。完了したら電源を切ってください。

```sh
tasty tool network decline-new on
```

Tasty を再起動すると新しいタスクを受け付けます。再起動せずに受け付けを再開するには、次のコマンドを実行してください。

```sh
tasty tool network decline-new off
```

- **引き受けたタスクも停止して離脱する場合**は、ハブかリーフで次のコマンドを実行してください。ハブは配下のコンピューターにも切断を要求します。

```sh
tasty tool network membership leave
```

そのまま電源を切ると、マスターはそのコンピューターが戻るまで待ちます。再起動すると元のタスクの再開を試みます。切断を受けてマスターが別のコンピューターを選び、最初からやり直すのは、明示的に離脱した場合だけです。マスターに離脱が伝わる前に電源を切ると、再起動まで待つことがあります。

**タスクの実行先で Tasty が終了すると、実行中だった `run` コマンドがもう一度実行されることがあります。** 2 回実行しても問題のないコマンドにしてください。たとえばファイルに行を追加する場合は、先に内容を確認して足りない行だけを追記します。

## うまくいかないとき

マスターで現在の構成と最後に失敗した構成を確認してください。

```sh
tasty tool network show
tasty tool network show --failed
```

問題のあるコンピューターで役割、所属、拒否したマスター、新しいタスクの受け付け状況、送信待ちの項目を確認してください。

```sh
tasty tool network role
tasty tool network membership
tasty tool network reject list
tasty tool network decline-new
tasty tool network pending
```

- **接続できません。** 接続先で Tasty が起動しているか、直上のコンピューターのマシン一覧に SSH 接続用の正しい `tasty-attach` プロファイルが登録されているかを確認し、マスターで再構成してください。
- **参加が拒否されます。** `rejected` の場合は拒否リストでマスターのデバイス ID を探してください。`other_network` の場合はすでに別のネットワークに属しています。所属したまま新しいタスクだけを受け付けない場合は `decline-new` を確認してください。
- **ラベルに合うコンピューターがありません。** 接続中のコンピューターに必要なラベルがすべてそろったものがない場合、送信が拒否されるかタスクが失敗します。つづりを確認し、マスターでラベルを再取得してから送信してください。
- **結果を待っています。** `pending` で送信内容が残っているか確認してください。番号を指定して問い合わせると、最後の応答が `answer` に表示されます。`question.expected_at_ms` があれば、その予定時刻を過ぎてから同じ番号でもう一度問い合わせてください。応答がさらに遅れることもあります。
