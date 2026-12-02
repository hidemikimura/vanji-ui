---
title: Switch
category: 入力
order: 9
description: オン・オフのスイッチ（押してすぐに効く設定）
---

`Switch` は、押してすぐに反映される設定のオン・オフに使います（`role="switch"` のチェックボックス）。フォームで「送信して確定する」項目には [Checkbox](../checkbox/) が向いています。ラベルは第 2 引数に書き、`checked` に書き込めるシグナルを渡すと双方向です。

## 使い方

::example switch/basic

::example switch/sizes

## 注意

- 読み上げでは「スイッチ」と、オン・オフの状態が伝わります。
- フォームでは、オンのときだけ `name` と `value`（既定 `on`）が送られます。
- ラベルの文字を置かないときは、`label`（`aria-label`）で名前を付けます。
- つまみの色は `--vj-switch-thumb-bg` で変えられます。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Space | オン・オフの切り替え |

## Do / Don't

::dos switch

## API

::api SwitchProps
