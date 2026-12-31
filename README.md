# @hidemikimura/vanji-ui

管理画面向けの UI コンポーネントライブラリです。[jimble-ui](https://www.npmjs.com/package/@hidemikimura/jimble-ui)（Lit の Web Components）と同じデザイン・トークンを、[vanji](https://www.npmjs.com/package/@hidemikimura/vanji)（`html` テンプレート + シグナル）の**関数コンポーネント**で作り直したものです。

- 部品は関数です。`Button({ variant: 'primary', onClick }, '保存')` のように、props と中身を渡すと DOM を返します
- 変わる値はシグナル（または getter）で渡します。**書き込めるシグナルを渡すと双方向**になります（`Input({ value: name })`）
- スタイルは Tailwind CSS v4 でビルド済みの CSS を 1 つ読み込むだけ（利用側に Tailwind は不要）
- 見た目は jimble-ui と同じ（密度を詰めた 36px のコントロール、インディゴのアクセント、ライト / ダーク）
- 日本語が既定。`setLocale(en)` で英語

ドキュメントとすべての見本: <https://hidemikimura.github.io/vanji-ui/>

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

jimble-ui のすべての部品（46 種）があります。

### 枠組み・ナビゲーション

| 部品 | 例 |
| --- | --- |
| `AppShell` | `AppShell({ header, sidebar: ({ compact }) => SidebarNav({ items, compact }), banner, sidebarCollapsible: true }, main)`。48rem 未満ではサイドバーがドロワーになる |
| `SidebarNav` | `SidebarNav({ items: [{ label, href, icon }, { label, items: [...] }], current: () => location.pathname })` |
| `createRouter` / `RouterView` | `const router = createRouter({ routes: [{ path: '/users/:id', load, render, title }] })`、`RouterView(router)`。Navigation API。同じオリジンのリンク・戻る・進むをアプリの中の移動にし、`load` の中止・タイトル・フォーカス・スクロールの復元（戻る・進む・リロード）、`setQuery`、`scrollContainer`、古いチャンクの自動復旧 |
| `PageHeader` / `Breadcrumb` | `PageHeader({ heading, description, breadcrumb: Breadcrumb({ items }), actions })` |
| `Tabs` | `Tabs({ value, items: [{ value, label, panel }] })`。矢印キー・Home / End、`activation: 'manual'` |
| `Pagination` | `Pagination({ page, total, pageSize })`。`hrefTemplate: '?page={page}'` でリンク。`disabled` で操作を止める |
| `Stepper` | `Stepper({ steps, value, navigable: true, onChange })`（狭いと縦に並ぶ） |
| `Stack` / `Grid` | `Stack({ direction: 'horizontal', gap: 2 }, [a, b])`、`Grid({ minColumnWidth: '14rem' }, items)`（gap は 4px の何倍か） |

### 表示

| 部品 | 例 |
| --- | --- |
| `Card` | `Card({ header, footer, stickyHeader }, body)` |
| `Badge` / `Tag` | `Badge({ variant: 'success', dot: true }, '公開中')`、`TagGroup({ label }, tags.map(t => Tag({ removable: true, onRemove }, t)))` |
| `Avatar` / `AvatarGroup` | `Avatar({ name: '山田 太郎', src })`、`AvatarGroup({ people, max: 3 })` |
| `Alert` / `Banner` | `Alert({ variant: 'warning', title, actions, dismissible: true }, body)`、`Banner({ variant: 'danger' }, '障害が発生しています')` |
| `toast` | `toast.success('保存しました')`、`toast({ message, action: { label: '元に戻す', onClick } })` |
| `Progress` / `Spinner` / `Skeleton` | `Progress({ value, label, showValue: true })`（value なしで不確定）、`Skeleton({ lines: 3 })` |
| `EmptyState` | `EmptyState({ heading, description, icon, actions })` |
| `DescriptionList` | `DescriptionList({ items: [{ label: '名前', value: '山田' }] })` |
| `Table` | `Table({ columns, rows, sort, selectable: true, selected })`。並べ替えは `sortRows(rows, sort)`。Shift + クリックで範囲を選ぶ。操作を止めるのは `disabled`（`loading` は表示だけ）。`rowHeight: 40` で仮想スクロール（見えている行とその前後だけを描くので、数万行でも軽い。見出しは固定、表の高さは `maxHeight` か `--vj-table-max-height`） |
| `Tree` | `Tree({ nodes, selection: 'multiple', values, onExpand })`（WAI-ARIA tree。`lazy` の子は `onExpand` で読み込む）。`checkedValues: 'leaves'` で子の無い項目だけを値にする |
| `Kanban` | `Kanban({ columns, cards, renderCard, onMove })`。ドラッグ（タッチは長押し）・移動ボタン・Alt + 矢印キー |
| `Icon` | `Icon({ icon: home })`、または `registerIcons([home])` のあと `Icon({ name: 'home' })`。アイコンは `@hidemikimura/vanji-ui/icons`（Heroicons 105 個） |

### 入力

| 部品 | 例 |
| --- | --- |
| `Field` | `Field({ label, hint, error, required }, f => Input({ ...f, value }))`。ラベル・説明・誤りを `for` / `aria-describedby` / `aria-invalid` で結び付ける |
| `Button` | `Button({ variant: 'danger', loading: saving, onClick }, '削除')`。`href` でリンク、`iconOnly` + `label` でアイコンだけ |
| `Input` / `Textarea` | `Input({ value, type: 'email', prefix, suffix })`、`Textarea({ value, autosize: true })` |
| `Select` | `Select({ value, options, placeholder: true })`（ネイティブの `<select>`） |
| `Combobox` | `Combobox({ value, options: [{ value, label, keywords, group }], clearable: true })`。`multiple`・`maxItems`・`creatable`・`load`（サーバー検索）。`reorderable` でチップを並べ替え（ドラッグ・Alt + ← →）。かな・全角半角を区別しない |
| `Checkbox` / `Switch` / `RadioGroup` | `Checkbox({ checked, indeterminate }, '同意する')`、`RadioGroup({ value, options, appearance: 'segmented' })` |
| `DateInput` | `DateInput({ value })`・`range: true`・`time: true`・`months: 2`・`min` / `max`。`2026/9/29`・`20260929`・`2026年9月29日` でも入力できる。カレンダーの見出しで年・月を直接選べる。`Calendar` 単体もある |
| `ColorInput` | `ColorInput({ value, alpha: true, presets })`（`#rrggbb`。色相・彩度・明度のスライダー） |
| `FileInput` | `FileInput({ files, multiple: true, accept: '.pdf,image/*', maxSize, preview: true, upload })`。`upload` で進捗・中止・再試行。`multiple` ならフォルダーのドロップで中のファイルを `docs/a.pdf` のような相対パスで追加（隠しファイルは除く） |
| `DualListbox` | `DualListbox({ options, values, moveAll: true, reorderable: true })`。右の一覧はドラッグ・Alt + ↑↓・「上へ」「下へ」で並べ替え |
| `CodeEditor` | `import { CodeEditor } from '@hidemikimura/vanji-ui/code-editor'`。`CodeEditor({ value, language: 'json', variables: [{ name }] })`。CodeMirror 6（`@codemirror/*` を別に入れる） |

### オーバーレイ

| 部品 | 例 |
| --- | --- |
| `Dialog` / `Drawer` | `Dialog({ open, heading, footer, onCloseRequest }, body)`、`Drawer({ open, placement: 'start' }, body)`。ネイティブの `<dialog>` |
| `Popover` | `Popover({ trigger: Button({}, '絞り込み'), heading }, body)` |
| `DropdownMenu` | `DropdownMenu({ trigger, items: [{ value, label }, { separator: true }, { label, items: [...] }], onSelect })`（サブメニュー・文字の頭で移動） |
| `Tooltip` | `Tooltip({ text: '削除' }, Button({ iconOnly: true, label: '削除' }, icon))` |
| `CommandPalette` | `CommandPalette({ open, commands, hotkey: 'mod+k', navigate: href => router.navigate(href) })` |

### 業務機能（別の入口。使わなければ JS は増えない）

| 入口 | 例 |
| --- | --- |
| `@hidemikimura/vanji-ui/form` | `createForm({ initial, validate, checks, onSubmit })` と `FormField({ field: form.field('name'), label }, (f, value) => Input({ ...f, value }))`。変更の有無・非同期の検証・サーバーの項目ごとの誤り・明細行・保存の競合 |
| `…/filter` | `FilterBuilder({ filter: createFilter({ fields }) })`。AND / OR の検索条件を、版の付いた JSON で受け取る。保存・URL への変換・検証 |
| `…/data-table` | `Table({ columns, columnState: createColumns(columns) })` で列の表示・順序・幅・固定。`createSelection` でページをまたぐ選択と全件の選択 |
| `…/guard` | `createLeaveGuard()` と `LeaveDialog({ guard })`。画面の移動・Dialog・テナントの切り替え・タブを閉じる前の確認 |
| `…/access` | `createAccess({ scope, data, loading })` と `AccessButton({ access, action: 'edit' }, '編集')`。権限に応じた表示と理由（認可はサーバーで行う） |
| `…/draft` | `createDraft(form, { store: browserDrafts(), scope, fields, version })` と `DraftBar({ draft })`。下書きの自動保存・復元・期限・ほかのタブとの重なり（正式な保存とは区別する） |
| `…/datetime` | `toInstant('2026-12-31T10:00', 'Asia/Tokyo')`・`formatInstant(instant, { timeZone })`・`TimeZoneSelect({ value })`。夏時間で存在しない・2 回ある時刻は、誤りとして返す |

### 規約

- **props の値は「固定値」か「シグナル / getter」**（`MaybeReactive<T>`）。シグナルを渡すと、その部分だけが更新されます。中身（`header` や子など）も `() => \`${count()} 件\`` のような getter で渡せます。部品の関数は 1 回しか実行されません（vanji の規則どおり）
- **双方向**: `value` / `values` / `checked` / `open` / `selected` / `sort` / `page` / `expanded` / `files` / `cards` に `signal()` を渡すと、操作に合わせて部品が書き換えます。読み取り専用の getter を渡したときは、`onInput` / `onChange` などで自分で書き換えます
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

- ダーク: `<html data-vj-scheme="dark">`（ページの一部だけなら、その要素に付ける）。OS に従うなら、画面の CSS に `:root { color-scheme: light dark; }`。`style` 属性の `color-scheme` は、Vite の既定の本番ビルドでは効きません
- 既製のテーマ: `ocean`・`forest`・`plum`・`sand`。`style.css` のあとで `import '@hidemikimura/vanji-ui/themes/ocean.css'`。ページの一部だけなら、要素に `data-vj-theme="ocean"`
- テーマを作る: リポジトリの `theme-lab/`（ローカルで動く、テーマを調整するための見本の管理画面）
- 余白の段階: `<html data-vj-density="comfortable">`（`compact` / `default` / `comfortable` / `spacious`）
- 言語: `import { setLocale, en } from '@hidemikimura/vanji-ui'; setLocale(en)`
- 部品ごとに `class` を足せます

`style.css` には Tailwind の preflight（リセット）が `@layer base` で入っています。レイヤーの外に書いた利用側の CSS は常にこちらより優先されます。

## jimble-ui との違い

- `Select` は独自のリストボックスではなくネイティブの `<select>` です
- 一覧・選択肢・ナビゲーションは子の要素ではなく、データ（配列）で渡します（`Table` の `columns`、`Tree` の `nodes`、`DropdownMenu` の `items` など）
- ルーターは Navigation API を使います（jimble-ui と同じ）。無いブラウザでは、ふつうのページ遷移になります。リロード（`location.reload()` を含む）は横取りせず、本当に読み直します
- ドラッグ（`Kanban`、`DualListbox` と `Combobox` の並べ替え）は Pointer Events で、マウス・ペンは少し動かすと、タッチは長押しで始まります。Esc で取り消せます
- 位置は CSS Anchor Positioning ではなく JS で計算します（スクロール・画面の大きさの変化に追従）
- `Field` の `validate`（非同期の検証）はなく、`error` に computed を渡します
- `Table` の並べ替えは `sortRows` で利用側が行います。仮想スクロールでは、描いていない行はページ内検索にかかりません（フォーカスのある行は、範囲の外へスクロールしても描いたままにします）
- Custom Elements ではないので、素の HTML から `<script>` 1 行では使えません（vanji のビルドが前提）

## AI に書かせるとき

インストールした版の実装から作った仕様を、パッケージに同梱しています（アプリの JS・CSS には入りません）。

- [`llms.txt`](llms.txt): 値の渡し方・コールバック・止め方の決まりと、部品の一覧
- [`llms/<部品>.md`](llms/): 部品ごとの props・型・名前の付け方・よくある誤りと正しい例
- [`skills/vanji-ui/`](skills/vanji-ui/): Claude Code などの Skill。一覧・詳細・編集のある管理画面の見本と、操作テストの手本を含む。`.claude/skills/` に写すか、`node_modules/@hidemikimura/vanji-ui/skills/vanji-ui/SKILL.md` を読むように指示します

## 開発

```sh
npm install
npm run dev        # デモ（demo/。AppShell + ルーター + 全部品）を http://localhost:5173 で起動
npm test           # Vitest + jsdom
npm run coverage
npm run build      # dist/（JS・CSS・型定義）
npm run gen:ai     # llms.txt・llms/・skills/ の参照を、型と文書から作り直す（props・JSDoc・見本を変えたら実行。CI がずれを検出する）
npm run test:e2e   # 実ブラウザの操作テスト（先に npm run build:site。初回は npx playwright install chromium）
npm run dev:site   # ドキュメントサイト（site/）を起動
npm run build:site # site/dist に出す（GitHub Pages には .github/workflows/pages.yml が公開する）
```

## ライセンス

MIT。アイコンは [Heroicons](https://github.com/tailwindlabs/heroicons)（MIT）です。
