---
title: Icon
category: 表示
order: 11
description: アイコン（定義を読み込んで渡すか、登録した名前で選ぶ）
---

`Icon` はアイコンを描きます。色は周りの文字色（`currentColor`）に従い、大きさは `size`（`sm` 16px・`md` 20px・`lg` 24px・`xl` 32px）で指定します。

## 使い方

::example icon/basic

::example icon/usage

::example icon/register

## 読み込み

アイコンの定義は `@hidemikimura/vanji-ui/icons` から、**使うものだけを読み込みます**（使わないアイコンはビルドに入りません）。読み込んだ定義を `icon` に渡します。

```ts
import { Icon } from '@hidemikimura/vanji-ui';
import { check, trash } from '@hidemikimura/vanji-ui/icons';

Icon({ icon: check });
Icon({ icon: trash, size: 'sm' });
```

名前（文字列）で選びたいとき（設定やサーバーから名前が来るときなど）は、先に `registerIcons` で登録し、`name` で選びます。登録の名前は、定義の `name`（`cog6Tooth` なら `'cog-6-tooth'`）です。

```ts
import { Icon, registerIcons } from '@hidemikimura/vanji-ui';
import { home, users } from '@hidemikimura/vanji-ui/icons';

registerIcons([home, users]); // 起動時に 1 回
Icon({ name: 'home' });
```

独自のアイコンは、`IconDef`（`name`・`viewBox`・`fill`・`body`）を作って、そのまま `icon` に渡すか、`registerIcons` で登録します。`body` は `<svg>` の中身で、そのまま HTML として入れるので、**信頼できる固定の文字列だけ**を入れます（利用者の入力やサーバーの値を入れない）。

## 注意

- **意味を持つアイコンには `label` を付けます**（`role="img"` になり、その文字で読み上げられます）。`label` がなければ飾りとして読み上げません。隣に同じ意味の文字があるとき（「追加」ボタンの `+` など）は付けません。
- **アイコンだけのボタンには、ボタンの側に `label` を付けます**（[Button](../button/) の `iconOnly` と `label`）。アイコンの `label` ではありません。
- 色だけ、アイコンだけで意味を伝えません（状態を表すアイコンには、文字も添えます）。アイコンと背景のコントラストは 3:1 以上を確かめます。
- 登録されていない名前は、何も描きません（警告も出ません）。あとから登録すると、その時点で描かれます。
- `icon` と `name` の両方を渡したときは `icon` を使います。
- 同梱のアイコンは 20px の塗りつぶし形式です（[Heroicons](https://github.com/tailwindlabs/heroicons) v2 の一部。MIT）。

## カスタマイズ

`--vj-icon-size` で、`size` に関係なく大きさを決められます（[テーマ](../../guide/theming/)）。

## アイコンの一覧

同梱のアイコンです。書いてある名前で `@hidemikimura/vanji-ui/icons` から読み込みます。

::icons

## Do / Don't

::dos icon

## API

::api IconProps
