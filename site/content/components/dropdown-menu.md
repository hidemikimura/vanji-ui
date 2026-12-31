---
title: Dropdown Menu
category: オーバーレイ
order: 4
description: ボタンから開く、操作のメニュー（サブメニュー・文字の頭で移動）
---

`DropdownMenu` は、ボタンから開くメニューです（WAI-ARIA の menu button パターン）。開くボタンは `trigger` に、項目は `items` に配列で渡します。

```ts
DropdownMenu({
  trigger: Button({}, '操作'),
  items: [
    { value: 'edit', label: '編集' },
    { separator: true },
    { value: 'delete', label: '削除', variant: 'danger' },
  ],
  onSelect: value => console.log(value),
});
```

メニューはトップレイヤーに出るので、親の `overflow: hidden` や `z-index` に隠れません。画面に収まらないときは反対側に出ます。

## 使い方

::example dropdown-menu/basic

::example dropdown-menu/link

::example dropdown-menu/submenu

## 注意

- 項目が選ばれると、項目の `onSelect` と、メニューの `onSelect(value, item)` が呼ばれ、メニューが閉じてフォーカスはトリガーに戻ります。メニューの `onSelect` で `false` を返すと閉じません。
- `href` を付けた項目はリンク（`<a>`）になり、選ぶとそのページへ移動します（`target: '_blank'` なら別のタブ）。
- メニューの名前は `label`、なければトリガーの `aria-label`、それもなければトリガーの文字です。アイコンだけのトリガーは、`Button({ iconOnly: true, label: '行の操作' }, Icon(…))` のようにボタン自身に名前を付けます（メニューの名前にも使われます）。トリガーに名前がないと、メニューにも名前が付きません。
- **サブメニュー**: 項目に `items` を渡すと、その項目は右に矢印が付き、→ / Enter / Space・クリック・マウスを重ねると、右にサブメニューが開きます（入らなければ左）。サブメニューの中で、さらに入れ子にできます。
- サブメニューの項目を選んでも、メニューの `onSelect` が呼ばれます。サブメニューを開く項目そのものでは呼ばれません（`value`・`href` も使いません）。
- 文字の頭で探すときは、`label` が文字列ならそれ、ノードなら `text` を使います。漢字の名前は、`text` に読みを書いておくと探せます。
- `items` は最初の 1 回だけ読みます。チェック付きの項目はありません。
- トリガーには `aria-haspopup="menu"` と `aria-expanded` が付きます。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Enter / Space | （トリガーで）開いて最初の項目へ |
| ↓ / ↑ | （トリガーで）開いて最初 / 最後の項目へ |
| ↓ / ↑ | 次 / 前の項目へ（無効な項目は飛ばす。端は循環） |
| Home / End | 最初 / 最後の項目へ |
| 文字 | その文字で始まる項目へ（IME の変換中は無効） |
| Enter / Space | 項目を実行（サブメニューのある項目では、開く） |
| → | サブメニューを開いて、最初の項目へ |
| ← | サブメニューを閉じて、親の項目に戻る |
| Esc | 閉じてトリガーに戻る（サブメニューの中では、そのサブメニューだけを閉じて親に戻る） |
| Tab | 閉じて、トリガーの次の要素へ進む |

## Do / Don't

::dos dropdown-menu

## API

::api DropdownMenuProps

### MenuItem

::api MenuItem
