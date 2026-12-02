# @hidemikimura/vanji-ui

管理画面向けの UI コンポーネントライブラリです。[jimble-ui](https://www.npmjs.com/package/@hidemikimura/jimble-ui)（Lit の Web Components）と同じデザイン・トークンを、[vanji](https://www.npmjs.com/package/@hidemikimura/vanji)（`html` テンプレート + シグナル）の**関数コンポーネント**で作り直したものです。

- 部品は関数です。`Button({ variant: 'primary', onClick }, '保存')` のように、props と中身を渡すと DOM を返します
- 変わる値はシグナル（または getter）で渡します。**書き込めるシグナルを渡すと双方向**になります（`Input({ value: name })`）
- スタイルは Tailwind CSS v4 でビルド済みの CSS を 1 つ読み込むだけ（利用側に Tailwind は不要）
- 見た目は jimble-ui と同じ（密度を詰めた 36px のコントロール、インディゴのアクセント、ライト / ダーク）
- 日本語が既定。`setLocale(en)` で英語

## 使い方

```sh
npm install @hidemikimura/vanji-ui @hidemikimura/vanji
npm install -D vite
```

```js
// vite.config.js — 自分のテンプレートのために vanji のプラグインが必要（このパッケージはコンパイル済み）
import vanji from '@hidemikimura/vanji/vite';
export default { plugins: [vanji()] };
```

```ts
import '@hidemikimura/vanji-ui/style.css';
import { computed, html, mount, signal } from '@hidemikimura/vanji';
import { Button, Field, Input, toast } from '@hidemikimura/vanji-ui';

const App = () => {
  const name = signal('');
  const error = computed(() => (name().trim() ? '' : '名前を入力してください'));
  return html`<form @submit=${(e: Event) => { e.preventDefault(); toast.success('保存しました'); }}>
    ${Field({ label: '名前', required: true, error }, f => Input({ ...f, value: name }))}
    ${Button({ type: 'submit', variant: 'primary', disabled: () => !!error() }, '保存')}
  </form>`;
};
mount(App, document.getElementById('app')!);
```

## 部品

| 部品 | 例 |
| --- | --- |
| `Button` | `Button({ variant: 'danger', loading: saving, onClick }, '削除')`。`href` でリンク、`iconOnly` + `label` でアイコンだけ |
| `Badge` | `Badge({ variant: 'success', dot: true }, '公開中')` |
| `Card` | `Card({ header, footer, stickyHeader }, body)` |
| `Stack` / `Grid` | `Stack({ direction: 'horizontal', gap: 2 }, [a, b])`、`Grid({ minColumnWidth: '14rem' }, items)`（gap は 4px の何倍か） |
| `Icon` | `Icon({ icon: home })`、または `registerIcons([home])` のあと `Icon({ name: 'home' })`。アイコンは `@hidemikimura/vanji-ui/icons`（Heroicons 105 個） |
| `Spinner` | `Spinner({ size: 'lg', variant: 'primary' })` |
| `Alert` | `Alert({ variant: 'warning', title, actions, dismissible: true }, body)` |
| `Field` | `Field({ label, hint, error, required }, f => Input({ ...f, value }))`。ラベル・説明・誤りを `for` / `aria-describedby` / `aria-invalid` で結び付ける |
| `Input` / `Textarea` | `Input({ value, type: 'email', prefix, suffix })`、`Textarea({ value, autosize: true })` |
| `Select` | `Select({ value, options: [{ value, label }], placeholder: true })`（ネイティブの `<select>`） |
| `Checkbox` / `Switch` | `Checkbox({ checked, indeterminate }, '同意する')`、`Switch({ checked }, '通知')` |
| `RadioGroup` | `RadioGroup({ value, options, orientation: 'horizontal', appearance: 'segmented' })` |
| `Tabs` | `Tabs({ value, items: [{ value, label, panel }] })`。矢印キー・Home / End、`activation: 'manual'` |
| `Table` | `Table({ columns, rows, sort, selectable: true, selected })`。並べ替えは `sortRows(rows, sort)` |
| `Dialog` | `Dialog({ open, heading, footer, onCloseRequest }, body)`。ネイティブの `<dialog>`。Esc・背景・閉じるボタンで `open` に false が書かれる |
| `toast` | `toast.success('保存しました')`、`toast({ message, action: { label: '元に戻す', onClick } })` |
| `Tooltip` | `Tooltip({ text: '削除' }, Button({ iconOnly: true, label: '削除' }, icon))` |

### 規約

- **props の値は「固定値」か「シグナル / getter」**（`MaybeReactive<T>`）。シグナルを渡すと、その部分だけが更新されます。部品の関数は 1 回しか実行されません（vanji の規則どおり）
- **双方向**: `value` / `checked` / `open` / `selected` / `sort` に `signal()` を渡すと、操作に合わせて部品が書き換えます。読み取り専用の getter を渡したときは、`onInput` / `onChange` などで自分で書き換えます
- イベントは `onClick` / `onInput(value)` / `onChange(value)` のような**コールバック**です（jimble-ui の `jimble-*` イベントの代わり）
- jimble-ui のスロットは props（`header` / `footer` / `prefix` / `title` / `actions`）になりました

## カスタマイズ

トークンは jimble-ui と同じ値で、接頭辞が `--vj-` です。

```css
:root {
  --vj-color-primary-600: #0f766e;
  --vj-radius-scale: 1.5;
}
.round { --vj-button-radius: 9999px; }
```

- ダーク: `<html data-vj-theme="dark">`（または `color-scheme: dark`）
- 余白の段階: `<html data-vj-density="comfortable">`（`compact` / `default` / `comfortable` / `spacious`）
- 言語: `import { setLocale, en } from '@hidemikimura/vanji-ui'; setLocale(en)`
- 部品ごとに `class` を足せます

`style.css` には Tailwind の preflight（リセット）が `@layer base` で入っています。レイヤーの外に書いた利用側の CSS は常にこちらより優先されます。

## jimble-ui との違い（v0.1）

- まだない部品: app-shell / sidebar-nav / page-header / breadcrumb / router / pagination / combobox / dual-listbox / date-input / color-input / file-input / dropdown-menu / drawer / popover / stepper / tree / kanban / code-editor / command-palette / avatar / tag / banner / progress / skeleton / empty-state / description-list
- `Select` は独自のリストボックスではなくネイティブの `<select>` です
- `Field` の `validate`（非同期の検証）はなく、`error` に computed を渡します
- `Table` は仮想スクロールなし。並べ替えは `sortRows` で利用側が行います
- Custom Elements ではないので、素の HTML から `<script>` 1 行では使えません（vanji のビルドが前提）

## 開発

```sh
npm install
npm run dev        # デモ（demo/）を http://localhost:5173 で起動
npm test           # Vitest + jsdom
npm run coverage
npm run build      # dist/（JS・CSS・型定義）
```

## ライセンス

MIT。アイコンは [Heroicons](https://github.com/tailwindlabs/heroicons)（MIT）です。
