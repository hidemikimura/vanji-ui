# Tooltip

`Tooltip` は、第 2 引数に渡した要素（トリガー）にマウスを重ねる、またはフォーカスすると、短い補足の説明を出します。

```ts
Tooltip({ text: 'CSV で書き出します' }, Button({ iconOnly: true, label: '書き出し' }, Icon({ icon: arrowDownTray })));
```

```ts
import { Tooltip } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

ツールチップは説明です。アイコンだけのボタンの名前は、ボタンの `label` で付けます。

## よくある誤り

### 囲む相手を props に入れる

誤り（型エラーになる）:

```ts
Tooltip({ content: '削除', children: Button({}, '削除') });
```

正しい:

```ts
Tooltip({ text: '元に戻せません' }, Button({}, '削除'));
```

## 例

### アイコンだけのボタンに補足を添える

```ts
import { Button, Icon, Stack, Tooltip } from '@hidemikimura/vanji-ui';
import { arrowDownTray, pencilSquare, trash } from '@hidemikimura/vanji-ui/icons';

export default () =>
  Stack({ direction: 'horizontal', gap: 2 }, [
    // ボタンの名前は label（aria-label）。ツールチップは補足の説明（aria-describedby）
    Tooltip({ text: '注文の内容を変えます' }, Button({ iconOnly: true, variant: 'ghost', label: '編集' }, Icon({ icon: pencilSquare }))),
    Tooltip({ text: 'CSV で書き出します' }, Button({ iconOnly: true, variant: 'ghost', label: '書き出し' }, Icon({ icon: arrowDownTray }))),
    Tooltip({ text: '削除すると元に戻せません' }, Button({ iconOnly: true, variant: 'ghost', label: '削除' }, Icon({ icon: trash }))),
  ]);
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Tooltip(props: TooltipProps, trigger: Content): Renderable // 補足の説明を、マウスを重ねる・フォーカスしたときに出す。`Tooltip({ text: '削除' }, Button({ iconOnly: true, … }))`
```

### TooltipProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `text` | `MaybeReactive<string>` | 追従 | **必須** 出す文字（空なら出さない）。 |
| `placement` | `'top' \| 'bottom' \| 'left' \| 'right'` | 作成時 | 出る位置（既定 top）。入らなければ反対側に出る。 |
| `delay` | `number` | 作成時 | マウスを重ねてから出るまでのミリ秒（既定 300）。フォーカスではすぐに出る。 |
| `disabled` | `MaybeReactive<boolean>` | 追従 | 出さない。 |
| `multiline` | `boolean` | 作成時 | 改行を保って折り返す。 |

### そのほかの型

```ts
type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';
```

## 注意

- **トリガーは、キーボードでフォーカスできるもの（ボタン・リンクなど）にします。** 文字だけの `span` などでは、キーボードの利用者に表示されません。
- 説明は支援技術に伝わります。トリガーの要素に `aria-describedby` を付けます（もとの値は残します）。囲めるのは 1 つの要素で、その先頭の要素に付きます。
- 出る位置は `placement`（`'top'`・既定、`'bottom'`・`'left'`・`'right'`）。画面に収まらないときは反対側に出ます。
- マウスを重ねてから出るまでは `delay`（既定 300 ミリ秒）。フォーカスでは待たずに出ます。
- `text` にシグナルを渡すと、出ている間も文字が変わります。空の文字のときと `disabled` のときは出しません。
- `multiline: true` で、改行（`\n`）を保って折り返します（最大の幅 20rem）。付けなければ 1 行です。
- WCAG 1.4.13 に沿って、**Esc で消せ**、ポインターをツールチップの上へ移しても消えず、フォーカスかホバーが残る間は出続けます。
- タッチ操作では、ホバーがないので、タップしてフォーカスしたときに出ます。
- **大事な情報や操作を入れません。** ツールチップは補足です（リンクやボタンは置けません）。入力欄の説明は [Field](./field.md) の `hint` を使います。
- **アイコンだけのボタンの名前は、ツールチップではなく `label` で付けます**（上の例）。
- 色と角の丸みは `--vj-tooltip-bg`・`--vj-tooltip-text`・`--vj-tooltip-radius` で変えられます。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Tab | トリガーにフォーカスすると出る。離れると消える |
| Esc | 消す |

## CSS 変数

- `--vj-tooltip-bg`: ツールチップの背景（既定 `var(--vj-color-surface-inverse)`）
- `--vj-tooltip-text`: ツールチップの文字（既定 `var(--vj-color-text-on-primary)`）
- `--vj-tooltip-radius`: ツールチップの角丸（既定 `var(--vj-radius-md)`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 使い分け

**する**

- アイコンだけのボタンなどに、短い補足を添える。
- フォーカスできる要素（[Button](./button.md)、リンク）を 1 つだけ囲む。
- 補足が長いときは `multiline: true`。

**しない**

- 入力欄の説明に使う。それは [Field](./field.md) の `hint`。
- ボタンの名前の代わりにする（アイコンだけのボタンの名前は `label`）。
- 操作や重要な情報を、ツールチップの中だけに置く（マウスを重ねないと見えない）。
