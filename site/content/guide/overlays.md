---
title: オーバーレイ
order: 4
description: ダイアログ・ドロワー・ポップオーバー・メニュー・ツールチップ・通知の選び方と、共通の決まり
---

画面の上に重ねて出す部品は、ブラウザの標準の仕組みを使っています。モーダル（Dialog・Drawer・CommandPalette）はネイティブの `<dialog>` の `showModal()`、それ以外（Popover・DropdownMenu・Tooltip・通知、Combobox・DateInput・ColorInput の候補やカレンダー）は Popover API の最上位レイヤーです。`z-index` を合わせたり、親の `overflow: hidden` で切れたりすることはありません。

::example guide-overlays/together

## 選び方

| 部品 | 何に使うか | モーダル | 閉じ方 |
| --- | --- | --- | --- |
| [Dialog](../../components/dialog/) | 確認・短い入力。先へ進む前に答えが要るもの（削除の確認は `alert: true`） | はい | Esc・背景のクリック・閉じるボタン |
| [Drawer](../../components/drawer/) | 画面の端から出す、詳細の表示・長めの編集・絞り込みの一式 | はい | Dialog と同じ |
| [Popover](../../components/popover/) | ボタンの近くに出す、操作できる小さなパネル（絞り込み・表示の設定） | いいえ | Esc・外側のクリック・フォーカスが外へ出る |
| [DropdownMenu](../../components/dropdown-menu/) | 操作の一覧（複製・書き出し・削除）。選ぶと実行して閉じる | いいえ | Esc・外側のクリック・Tab・項目を選ぶ |
| [Tooltip](../../components/tooltip/) | アイコンだけのボタンなどの、短い補足。操作できるものは置けない | いいえ | Esc・マウスやフォーカスが離れる |
| [toast](../../components/toast/) | 操作の結果の知らせ（保存しました） | いいえ | 時間で消える（危険の知らせとボタン付きは残る）・閉じるボタン |
| [CommandPalette](../../components/command-palette/) | どこからでも、ページや操作を名前で探して実行する（`hotkey: 'mod+k'`） | はい | Esc・背景のクリック・選ぶ |

- 中で入力させるなら Dialog か Drawer、選んで実行するだけなら DropdownMenu、設定を変えながら画面も見たいなら Popover です。
- Tooltip に大事な情報だけを書かないでください。タッチの画面では出ません（重ねる操作がないため）。
- 選択肢から値を選ぶのはメニューではなく、[フォーム](../forms/)の部品（Select・Combobox など）です。

## 開閉

Dialog・Drawer・CommandPalette は `open` が必須です。Popover は `open` を省けて、トリガーを押すと開閉します。

```ts
const open = signal(false);
Button({ onClick: () => open.set(true) }, '開く');
Dialog({ open, heading: '名前を変える' }, body);
```

- `open` に**書き込めるシグナル**を渡すと、Esc・背景のクリック・閉じるボタンで、部品が `false` を書きます。読み取り専用の getter を渡したときは、閉じる操作で `onCloseRequest` が呼ばれるだけなので、自分で値を変えます。
- Dialog・Drawer の `onCloseRequest` で `false` を返すと閉じません（保存していない変更があるときなど）。
- 中の要素に `data-dialog-close`（Popover は `data-popover-close`）を付けると、それを押したときに閉じます。
- DropdownMenu の `onSelect` で `false` を返すと、メニューを閉じません。

## フォーカス

| 部品 | 開いたとき | 閉じたとき |
| --- | --- | --- |
| Dialog / Drawer | `autofocus` の付いた要素、なければブラウザの既定（最初の操作できる要素） | 開く前にフォーカスのあった要素に戻る |
| Popover | 中の最初の操作できる要素（`autofocus` を優先）、なければパネル | Esc・閉じるボタンではトリガーに戻る。外側のクリック・Tab ではそのまま |
| DropdownMenu | 最初の項目（トリガーで ↑ を押して開くと最後の項目） | Esc・Tab・項目を選んだときはトリガーに戻る（外側のクリックではそのまま） |
| CommandPalette | 検索欄 | 開く前の要素に戻る |
| Tooltip | 動かない（トリガーに `aria-describedby` で結ぶ） | — |

モーダルのあいだは背後が操作できず（inert）、Tab はモーダルの中だけを回ります。ページのスクロールも止まります（入れ子にしても、すべて閉じたら戻ります）。

## Esc と外側のクリック

- **Esc** は、いちばん上のものだけを閉じます。ダイアログの中のメニューで Esc を押すと、メニューだけが閉じます。
- **IME の変換中の Esc は閉じません。** 変換の取り消しとして扱います。変換中の Enter や文字の頭での移動も、メニュー・候補の一覧では無視します。
- **背景のクリック**で Dialog を閉じるのは、押したときと離したときの両方が背景のときだけです（中で文字を選んで外で離しても閉じません）。`alert: true` と `staticBackdrop: true` では閉じません。
- Popover・DropdownMenu は、外側をクリックすると閉じます（Popover API の light dismiss）。

## 重なり順と通知

あとから開いたものが上に出ます。ダイアログの中で開いたメニュー・ポップオーバー・カレンダーは、自然にダイアログの上に出ます。

モーダルが開いているあいだ、その外側は inert になり、外に置いた通知は読み上げも操作もできなくなります。そのため**通知の置き場所は、いちばん上のモーダルの中へ移ります**。閉じると `<body>` に戻ります。上の見本で、ダイアログを開いたまま「通知を試す」を押すと確かめられます。

## 位置

Popover・DropdownMenu・Tooltip・候補の一覧は、トリガーの隣に JavaScript で位置を計算して置きます（CSS Anchor Positioning は使いません）。

- `placement` で `'bottom-start'`・`'top'`・`'right-end'` のように側と揃えを選びます。
- 画面に入らなければ反対側へ出し、どちらにも入らなければ画面の中へ寄せます。
- 開いているあいだは、スクロールと画面の大きさの変化に合わせて位置を直します。
- メニューと一覧は、高さの上限を超えるとスクロールします。

## 知らせ方の選び方

通知は、操作の結果を短く知らせるためのものです。ほかの知らせ方との使い分けです。

| 伝えたいこと | 部品 |
| --- | --- |
| 操作の結果（保存した・削除した） | `toast.success(…)`。失敗は `toast.danger(…)`（自動では消えない） |
| 入力の誤り（項目ごと） | [Field](../../components/field/) の `error` |
| 画面の一部への注意・誤りの要約 | [Alert](../../components/alert/) |
| アプリ全体に関わること（保守・期限） | [Banner](../../components/banner/) |
| 先へ進む前に答えが要ること | Dialog の `alert: true` |
| データがない | [EmptyState](../../components/empty-state/) |

- 1 回の操作で、通知とアラートとダイアログを同時に出さないでください。
- 読み終える前に消えては困る情報を、時間で消える通知だけで伝えないでください。重要なものは画面の中にも Alert で出すか、`duration: 0` にします。
- 通知は、`danger`・`warning` はすぐ読み上げ（`role="alert"`）、`info`・`success` は読み上げ中の内容のあとに読み上げます（`role="status"`）。マウスを重ねるかフォーカスがあるあいだは、消えるまでの時間が止まります。
