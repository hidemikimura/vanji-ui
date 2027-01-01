---
title: はじめに
order: 1
description: vanji-ui の導入方法と、部品の書き方の決まり
---

## 入れる

vanji-ui は [vanji](https://www.npmjs.com/package/@hidemikimura/vanji) の上で動きます。vanji のテンプレートはビルドのときに変換されるので、Vite とプラグインが要ります。

```bash
npm install @hidemikimura/vanji @hidemikimura/vanji-ui
npm install -D vite
```

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import vanji from '@hidemikimura/vanji/vite';

export default defineConfig({ plugins: [vanji()] });
```

vanji-ui 自身はビルド済みなので、プラグインが要るのは、アプリの側のテンプレートのためです。

## 使う

スタイルを 1 回読み込み、部品の関数を呼びます。

```ts
import '@hidemikimura/vanji-ui/style.css';
import { computed, html, mount, signal } from '@hidemikimura/vanji';
import { Button, Field, Input, toast } from '@hidemikimura/vanji-ui';

const App = () => {
  const name = signal('');
  const error = computed(() => (name().trim() ? '' : '名前を入力してください'));
  return html`<form @submit=${(e: Event) => (e.preventDefault(), toast.success('保存しました'))}>
    ${Field({ label: '名前', required: true, error }, f => Input({ ...f, value: name }))}
    ${Button({ type: 'submit', variant: 'primary', disabled: () => !!error() }, '保存')}
  </form>`;
};
mount(App, document.getElementById('app')!);
```

アイコンは `@hidemikimura/vanji-ui/icons` から、使うものだけを読み込みます（[Icon](../../components/icon/)）。コードエディタは CodeMirror を使うので、`@hidemikimura/vanji-ui/code-editor` という別の入口です。

フォームの状態管理・検索条件・表の拡張・離脱の確認・権限の表示も、`@hidemikimura/vanji-ui/form` のような別の入口です（[業務機能の見本](../business/)）。使わないアプリの JS は増えません。

## 部品の書き方の決まり

- **部品は関数です。** 第 1 引数が props、第 2 引数が中身（文字・ノード・配列）です。中身のない部品は props だけです。
- **props の値は、固定値か、シグナル・getter です**（型は `MaybeReactive<T>`）。シグナルを渡すと、その部分だけが更新されます。部品の関数は 1 回しか実行されません（vanji の決まりどおり）。
- **双方向**: `value`・`values`・`checked`・`open`・`selected`・`sort`・`page`・`expanded`・`files`・`cards` に `signal()` を渡すと、操作に合わせて部品が書き換えます。読み取り専用の getter を渡したときは、部品はその値に追従し、操作の結果は `onChange` などで受け取ります。
- **イベントはコールバックです。** `onClick`・`onInput(value)`・`onChange(value)` のように、値を引数で受け取ります。
- **中身も getter で渡せます**（`Badge({}, () => \`${count()} 件\`)`）。
- 見た目は CSS 変数（`--vj-*`）で変えます。部品ごとの `class` も足せます。部品の内側の形（中の要素や Tailwind のクラス）は公開の API ではないので、それに頼った CSS は更新で壊れることがあります（[テーマ](../theming/)）。

## AI に書かせるとき

パッケージに、インストールした版の実装から作った AI 向けの仕様が入っています。`node_modules/@hidemikimura/vanji-ui/` の `llms.txt`（共通の決まりと部品の一覧）、`llms/<部品>.md`（部品ごとの props・誤りと正しい例）、`skills/vanji-ui/`（Skill・管理画面の見本・操作テストの手本）です。`AGENTS.md` や `CLAUDE.md` に、次のように書いておきます。

```text
UI は @hidemikimura/vanji-ui で作る。書く前に node_modules/@hidemikimura/vanji-ui/skills/vanji-ui/SKILL.md を読み、その手順に従う。
```

## 対応ブラウザ

Chrome / Edge / Firefox / Safari の最新 2 バージョンです。`<dialog>`、Popover API、`light-dark()`、Navigation API（ルーター）を使います。
