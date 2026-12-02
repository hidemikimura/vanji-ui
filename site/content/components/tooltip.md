---
title: Tooltip
category: オーバーレイ
order: 5
description: マウスを重ねる・フォーカスしたときに出す、短い補足の説明
---

`Tooltip` は、第 2 引数に渡した要素（トリガー）にマウスを重ねる、またはフォーカスすると、短い補足の説明を出します。

```ts
Tooltip({ text: 'CSV で書き出します' }, Button({ iconOnly: true, label: '書き出し' }, Icon({ icon: arrowDownTray })));
```

## 使い方

::example tooltip/basic

::example tooltip/placement

::example tooltip/multiline

## 注意

- **トリガーは、キーボードでフォーカスできるもの（ボタン・リンクなど）にします。** 文字だけの `span` などでは、キーボードの利用者に表示されません。
- 説明は支援技術に伝わります。トリガーの要素に `aria-describedby` を付けます（もとの値は残します）。囲めるのは 1 つの要素で、その先頭の要素に付きます。
- 出る位置は `placement`（`'top'`・既定、`'bottom'`・`'left'`・`'right'`）。画面に収まらないときは反対側に出ます。
- マウスを重ねてから出るまでは `delay`（既定 300 ミリ秒）。フォーカスでは待たずに出ます。
- `text` にシグナルを渡すと、出ている間も文字が変わります。空の文字のときと `disabled` のときは出しません。
- `multiline: true` で、改行（`\n`）を保って折り返します（最大の幅 20rem）。付けなければ 1 行です。
- WCAG 1.4.13 に沿って、**Esc で消せ**、ポインターをツールチップの上へ移しても消えず、フォーカスかホバーが残る間は出続けます。
- タッチ操作では、ホバーがないので、タップしてフォーカスしたときに出ます。
- **大事な情報や操作を入れません。** ツールチップは補足です（リンクやボタンは置けません）。入力欄の説明は [Field](../field/) の `hint` を使います。
- **アイコンだけのボタンの名前は、ツールチップではなく `label` で付けます**（上の例）。
- 色と角の丸みは `--vj-tooltip-bg`・`--vj-tooltip-text`・`--vj-tooltip-radius` で変えられます。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Tab | トリガーにフォーカスすると出る。離れると消える |
| Esc | 消す |

## Do / Don't

::dos tooltip

## API

::api TooltipProps
