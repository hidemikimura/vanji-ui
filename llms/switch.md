# Switch

`Switch` は、押してすぐに反映される設定のオン・オフに使います（`role="switch"` のチェックボックス）。フォームで「送信して確定する」項目には [Checkbox](./checkbox.md) が向いています。ラベルは第 2 引数に書き、`checked` に書き込めるシグナルを渡すと双方向です。

```ts
import { Switch } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

第 2 引数の文字が名前です。文字を置かないときだけ `label`。

## よくある誤り

### value で状態を渡す

Checkbox と同じく、状態は `checked` です。

誤り（型エラーになる）:

```ts
Switch({ value: signal(true) }, '通知');
```

正しい:

```ts
Switch({ checked: signal(true) }, '通知');
```

## 例

### 押してすぐに効く設定

```ts
import { signal } from '@hidemikimura/vanji';
import { Stack, Switch, toast } from '@hidemikimura/vanji-ui';

export default () => {
  const mail = signal(true);
  const slack = signal(false);
  // 変えたらすぐ保存し、保存したことを伝える
  const save = (label: string) => (on: boolean) => toast.success(`${label}を${on ? 'オン' : 'オフ'}にしました`);
  return Stack({ gap: 3 }, [
    Switch({ checked: mail, onChange: save('メールの通知') }, 'メールで通知を受け取る'),
    Switch({ checked: slack, onChange: save('Slack の通知') }, 'Slack で通知を受け取る'),
    Switch({ checked: true, disabled: true }, 'セキュリティの通知（変えられません）'),
  ]);
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Switch(props: SwitchProps = {}, children?: Content): Renderable // すぐに効くオン・オフの切り替え。
```

### SwitchProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `checked` | `MaybeReactive<boolean>` | 双方向 | オンかどうか。書き込めるシグナルを渡すと双方向。 |
| `value` | `string` | 作成時 | フォームで送る値（既定 on。オンのときだけ送られる）。 |
| `onChange` | `(checked: boolean, event: Event) => void` | コールバック | 切り替えたとき。 |

入力部品に共通の props（llms.txt）: `disabled`・`label`・`name`・`size`・`id`・`required`・`invalid`・`describedBy`・`class`

## 注意

- 読み上げでは「スイッチ」と、オン・オフの状態が伝わります。
- フォームでは、オンのときだけ `name` と `value`（既定 `on`）が送られます。
- ラベルの文字を置かないときは、`label`（`aria-label`）で名前を付けます。
- つまみの色は `--vj-switch-thumb-bg` で変えられます。

## キーボード操作

| キー | 動作 |
| --- | --- |
| Space | オン・オフの切り替え |

## CSS 変数

- `--vj-switch-thumb-bg`: スイッチの丸（既定 `var(--vj-color-surface)`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-switch`: `Switch` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 押した瞬間に効く、オン・オフの設定（通知を受け取る、など）に使う。
- ラベルは第 2 引数の文字に、状態ではなく設定の名前を書く（「通知を受け取る」）。
- 変えたことを `onChange` で受けて、すぐ保存する（保存したことを伝える）。

**しない**

- 送信して初めて効く同意・選択に使う。それは [Checkbox](./checkbox.md)。
- ラベルに「オン」「オフ」の言葉を入れる（状態はスイッチ自身が伝える）。
- 複数の選択肢から 1 つを選ばせる。それは [Radio Group](./radio-group.md)。
