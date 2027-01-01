# Command Palette

`CommandPalette` は、管理画面のどこからでも、ページ（「注文の一覧」）や操作（「顧客を登録」）を名前で探して実行する検索窓です。開いている間は、背面を操作できません（モーダル。[Dialog](./dialog.md) と同じ仕組み）。

- 開閉は `open` に渡したシグナルで決めます。開くボタンを画面のどこかに置き、`open.set(true)` で開きます。
- コマンドは `commands` に配列で渡します（`value`・`label`・`group`・`keywords`（読み・別名）・`icon`・`shortcut`（表示だけ）・`href`・`disabled`・`onSelect`）。
- 絞り込みは、全角・半角、大文字・小文字、ひらがな・カタカナ、空白を区別しません。`label` か `keywords` の語に含まれていれば一致し、名前の先頭に一致するものが先に並びます。
- ↑↓ で選び、Enter で実行、Esc で閉じます。フォーカスは入力欄のままです。開くたびに、検索語は空に戻ります。
- 選ぶと、コマンドの `onSelect` とパレットの `onSelect(value, command)` が呼ばれて閉じます。パレットの `onSelect` で `false` を返すと閉じません（移動もしません）。
- `href` があれば、閉じたあとそのページへ移動します。既定は `location.assign` で、[Router](./router.md) を使うときは `navigate: href => router.navigate(href)` を渡します。
- `group` の見出しは、同じ `group` が続くところの先頭に出ます。同じ `group` は配列の中で続けて並べます。

```ts
import { CommandPalette, matchesHotkey, rankCommands } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

`label`（既定「コマンド」）。

## 例

### ボタンと Ctrl+K（macOS は ⌘K）で開く

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Button, CommandPalette, Icon, toast, type Command } from '@hidemikimura/vanji-ui';
import { cog6Tooth, home, magnifyingGlass, shoppingCart, userPlus, users } from '@hidemikimura/vanji-ui/icons';

const commands: Command[] = [
  { value: 'home', label: 'ダッシュボード', keywords: 'だっしゅぼーど ホーム', group: 'ページ', icon: Icon({ icon: home, size: 'sm' }), href: '/' },
  { value: 'orders', label: '注文の一覧', keywords: 'ちゅうもん 受注', group: 'ページ', icon: Icon({ icon: shoppingCart, size: 'sm' }), href: '/orders' },
  { value: 'customers', label: '顧客の一覧', keywords: 'こきゃく', group: 'ページ', icon: Icon({ icon: users, size: 'sm' }), href: '/customers' },
  { value: 'settings', label: '設定', keywords: 'せってい', group: 'ページ', icon: Icon({ icon: cog6Tooth, size: 'sm' }), href: '/settings' },
  { value: 'new-customer', label: '顧客を登録', keywords: 'こきゃく とうろく 新規', group: '操作', icon: Icon({ icon: userPlus, size: 'sm' }), shortcut: 'N' },
  { value: 'export', label: '注文を CSV で書き出し', keywords: 'ちゅうもん かきだし', group: '操作', disabled: true },
];

export default () => {
  const open = signal(false);
  return html`<div>
    ${Button({ prefix: Icon({ icon: magnifyingGlass, size: 'sm' }), onClick: () => open.set(true) }, '検索（Ctrl+K）')}
    ${CommandPalette({
      open,
      commands,
      hotkey: 'mod+k',
      onSelect: (_value, command) => {
        if (!command.href) toast.success(`「${command.label}」を実行しました`);
      },
      // ルーターを使うときは router.navigate などを渡す。ここでは移動せずに知らせる
      navigate: href => toast(`${href} へ移動します`),
    })}
  </div>`;
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
CommandPalette(props: CommandPaletteProps): Renderable // コマンドパレット。どこからでも、ページや操作を名前で探して実行する。
matchesHotkey(hotkey: string, event: Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'>, mac = isMac()): boolean // 'mod+k' のような指定にキーが合うか。
rankCommands(commands: readonly Command[], query: string): Command[] // 名前の先頭に一致するものを先に並べる。
```

### Command

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `value` | `string` | **必須** onSelect に渡す値（一覧の中で一意）。 |
| `label` | `string` | **必須** 名前（検索の対象）。 |
| `keywords` | `string` | 読みなど、検索で一致させる追加の語。 |
| `group` | `string` | まとまりの見出し（同じ group は続けて並べる）。 |
| `icon` | `Content` | 名前の前に出すアイコン。 |
| `shortcut` | `string` | 表示するショートカット（'⌘K' など。押しても動かない）。 |
| `href` | `string` | 選ぶとこのアドレスへ移動する。 |
| `disabled` | `boolean` | 選べなくする（矢印キーでは飛ばす）。 |
| `onSelect` | `() => void` | このコマンドが選ばれたとき。 |

### CommandPaletteProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `open` | `MaybeReactive<boolean>` | 双方向 | **必須** 開いているか。書き込めるシグナルを渡すと双方向。 |
| `commands` | `MaybeReactive<readonly Command[]>` | 追従 | コマンドの一覧（入力に合わせて、この中を絞り込む）。 |
| `load` | `(query: string, signal: AbortSignal) => readonly Command[] \| Promise<readonly Command[]>` | 関数 | サーバーで探す。入力が止まってから呼ぶ。 |
| `loadDelay` | `number` | 作成時 | 入力が止まってから load を呼ぶまでのミリ秒（既定 250）。 |
| `loadMinLength` | `number` | 作成時 | load を呼ぶ最小の文字数（既定 0）。 |
| `hotkey` | `string` | 作成時 | 開閉のショートカット（'mod+k' など。mod は macOS で ⌘、ほかで Ctrl）。 |
| `label` | `string` | 作成時 | パレットの名前（既定「コマンド」）。 |
| `placeholder` | `string` | 作成時 | 入力欄のプレースホルダー（既定「コマンドやページを検索」）。 |
| `onSelect` | `(value: string, command: Command) => boolean \| void` | コールバック | 選ばれたとき。false を返すと閉じない・移動しない。 |
| `navigate` | `(href: string) => void` | 関数 | href の移動の仕方（ルーターと組み合わせるとき）。既定は location.assign。 |

## ショートカットで開く

`hotkey: 'mod+k'` を渡すと、Ctrl+K（macOS は ⌘K）で開閉します。`mod` は macOS で ⌘、ほかで Ctrl です（`ctrl`・`meta`・`alt`・`shift` も書けます）。**既定では付きません**（ブラウザや支援技術のキーとぶつからないよう、使う側が決めます）。ページのどこにフォーカスがあっても反応します。ただし、ほかの入力欄（`input`・`textarea`・`select`・`contenteditable`）で打っている間は反応しません（パレットの入力欄では閉じます）。

## サーバーで探す

`load(query, signal)` を渡すと、入力が止まってから（`loadDelay`、既定 250 ミリ秒）呼ばれ、返した配列（か Promise）を候補にします。`commands` での絞り込みは行いません。次の入力が来ると、前の問い合わせの `signal` が abort されます。`loadMinLength` より短い入力では呼ばず、候補を空にして「n 文字以上入力してください」と出します（「一致なし」とは出しません）。読み込み中・失敗・一致なしは、一覧の中に文言で出ます。

## キーボード操作

| キー | 動作 |
| --- | --- |
| `hotkey`（例: Ctrl+K / ⌘K） | 開閉 |
| ↓ / ↑ | 次 / 前の候補へ（無効な候補は飛ばす。端は循環。最初に選ばれるのも、無効でない最初の候補） |
| Enter | 選んでいる候補を実行（IME の変換中は無効） |
| Esc | 閉じる |

## 公開クラス

- `vj-command-palette`: `CommandPalette` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- ページの移動と、よく使う操作を、名前で探せるようにする（管理画面に 1 つ）。
- `keywords` に読みや別名を書く（「ちゅうもん」「受注」で「注文の一覧」が見つかる）。
- `group` でページと操作を分ける。開いた直後に出る並びを、よく使う順にする。
- ショートカットで開くなら `hotkey: 'mod+k'` を渡し、画面のどこかに開くボタンも置く。

**しない**

- 値を選ぶ入力欄として使う。それは [Select](./select.md) / [Combobox](./combobox.md)。
- その場の数個の操作に使う。それは [Dropdown Menu](./dropdown-menu.md)。
- 1 つの画面に 2 つ以上置く（置くなら `label` で名前を変え、`hotkey` をぶつけない）。
- 画面にあるボタンやメニューでしかできない操作を、パレットだけに置く（パレットは近道。元の操作も残す）。
