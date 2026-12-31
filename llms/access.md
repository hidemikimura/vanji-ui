# Access（権限に応じた表示）

アプリが決めた判定（できる・見せない・できない理由）を、部品の見た目にそろえます。役割や権限の名前、決め方は、アプリのものをそのまま使います。`@hidemikimura/vanji-ui/access` から読み込みます。

**これは、画面の表示を合わせるためのものです。操作を守る機能ではありません。** ブラウザの中の値は書き換えられます。API は、呼ばれるたびに、サーバーで権限を確かめます。

```ts
import { createAccess, AccessButton, AccessGate, accessText } from '@hidemikimura/vanji-ui/access';
```

## 責任の範囲

| すること | 部品 | 呼び出し側 |
| --- | --- | --- |
| 権限の決め方・取得 | しない | サーバーが決め、API で返す |
| 取得中・失敗・別のテナントの判定 | 操作不可にする | `scope`・`data`・`loading` を渡す |
| 見え方と理由 | `AccessButton`・`AccessGate` | 理由の文 |
| 押したとき | もう一度確かめてから `onClick` を呼ぶ | 処理の先頭でも `access.can('…')` で確かめる |
| **認可** | **しない** | **サーバーが、要求ごとに確かめる** |

## 値の渡し方

- `scope`・`data`・`loading` は、必ず getter で渡します。値を渡すと、型エラーになります。
- `gate.disabled`・`gate.describedBy` は getter です。部品の `disabled`・`describedBy` に、呼ばずに渡します。
- `access.can('…')` は、その瞬間の値です。イベントの中で使います。表示に使うと、変わっても追従しません（`access.gate('…').allowed()` を使います）。

## サーバー側の検証

正しい:

```ts
// PUT /api/tenants/:tenant/applicants/:id（サーバー）。画面の判定は受け取らない
const update = async (request: { tenant: string; userId: string }, permissionsOf: (tenant: string, userId: string) => Promise<{ edit: boolean }>) => {
  const permissions = await permissionsOf(request.tenant, request.userId); // 要求ごとに調べる
  if (!permissions.edit) return { status: 403 };
  return { status: 200 };
};
```

## よくある誤り

### 表示の切り替えに can を使う

誤り（型は通るが、動きが違う）:

```ts
const data = signal<AccessData<'edit'> | undefined>(undefined);
const access = createAccess<'edit'>({ scope: () => 'a', data: () => data() });
Button({ disabled: !access.can('edit') }, '編集'); // 判定が届いても、押せないまま
```

正しい:

```ts
const data = signal<AccessData<'edit'> | undefined>(undefined);
const access = createAccess<'edit'>({ scope: () => 'a', data: () => data() });
AccessButton({ access, action: 'edit' }, '編集');
```

### 前の判定を残したまま、テナントを切り替える

`scope` に固定の文字を渡すと、前のテナントの判定を見分けられません。

誤り（型は通るが、動きが違う）:

```ts
const tenant = signal('a');
const data = signal<AccessData<'edit'> | undefined>(undefined);
createAccess<'edit'>({ scope: () => 'app', data: () => data() });
```

正しい:

```ts
const tenant = signal('a');
const data = signal<AccessData<'edit'> | undefined>(undefined);
createAccess<'edit'>({ scope: () => tenant(), data: () => data() });
```

### 役割の名前を渡す

誤り（型エラーになる）:

```ts
const access = createAccess<'edit'>({ scope: () => 'a', data: () => ({ scope: 'a', decisions: { edit: 'admin' } }) });
```

正しい:

```ts
const role = 'admin' as string;
const access = createAccess<'edit'>({ scope: () => 'a', data: () => ({ scope: 'a', decisions: { edit: role === 'admin' || { deny: '編集は管理者に依頼してください' } } }) });
```

## テスト

- 押せないことは `toBeDisabled()`（`aria-disabled` も判定される）、理由は `toHaveAccessibleDescription(/…/)` で確かめます。
- 権限の応答を遅くして、テナントを切り替えた直後に押せないことを確かめます。取得の失敗も確かめます。
- 画面のテストとは別に、**権限のない利用者で API を直接呼び、403 になること**を、サーバーのテストで確かめます。

## 例

### 権限の取得・切り替えと、操作できない理由

```ts
import { html, signal } from '@hidemikimura/vanji';
import { resource } from '@hidemikimura/vanji/app';
import { Button, Field, Input, Select, Stack, toast } from '@hidemikimura/vanji-ui';
import { AccessButton, AccessGate, createAccess, type AccessData } from '@hidemikimura/vanji-ui/access';

type Action = 'edit' | 'remove' | 'export';
const TENANTS = [{ value: 'aoba', label: '青葉商事（編集できる）' }, { value: 'minato', label: 'みなと監査（閲覧のみ）' }];
/** モックの API。応答に、どのテナントの判定かを入れる。 */
const loadPermissions = async (tenant: string): Promise<AccessData<Action>> => {
  await new Promise(resolve => setTimeout(resolve, 800));
  const edit = tenant === 'aoba' || { deny: '閲覧のみのテナントです。編集は管理者に依頼してください' };
  return { scope: tenant, decisions: { edit, remove: tenant === 'aoba' || 'hide', export: { deny: '書き出しは、契約プランに含まれていません' } } };
};

export default () => {
  const tenant = signal('aoba');
  const permissions = resource(() => tenant(), loadPermissions);
  const access = createAccess<Action>({ scope: () => tenant(), data: () => permissions.data(), loading: () => ['loading', 'refreshing'].includes(permissions.status()) });
  const name = signal('山田 太郎');
  return Stack({}, [
    Field({ label: 'テナント' }, f => Select({ ...f, value: tenant, options: TENANTS })),
    AccessGate({ access, action: 'edit' }, gate => Input({ label: '名前', value: name, disabled: gate.disabled, describedBy: gate.describedBy })),
    html`<div style="display: flex; flex-wrap: wrap; gap: 0.5rem">
      ${AccessButton({ access, action: 'edit', variant: 'primary', onClick: () => toast.success('保存しました') }, '保存する')}
      ${AccessButton({ access, action: 'remove', variant: 'danger', onClick: () => toast.success('削除しました') }, '削除する')}
      ${AccessButton({ access, action: 'export' }, '書き出し')}
      ${Button({ onClick: permissions.refetch }, '権限を取得し直す')}
    </div>`,
  ]);
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
createAccess<K extends string>(options: AccessOptions<K>): Access<K> // 利用側の判定結果を、表示・非表示・操作不可・理由にそろえる。権限の仕組みや名前は決めない。 画面の表示を合わせるためのもので、認可ではない。API は、呼ばれるたびにサーバーで権限を確かめる。
AccessButton<K extends string>(props: AccessButtonProps<K>, children?: Content): Content // 権限で押せるかが決まるボタン。押せないときもフォーカスでき、理由を Tooltip と読み上げで伝える。 押したときにも、もう一度確かめる。
AccessGate<K extends string>(props: AccessGateProps<K>, control: (gate: AccessGateControl) => Content): Content // 権限で操作できるかが決まる、ボタン以外の部品（入力欄・表の操作など）の入れ物。操作できない理由を下に出す。
accessText: FeatureText<"pending" | "unknown" | "denied"> // 権限の表示の文言（`accessText.override({ … })` で差し替える）。
```

### Access

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `can` | `(action: K) => boolean` | **必須** 操作できるか。イベントの中で、実行の直前にも確かめられる。 |
| `gate` | `(action: K) => AccessGateState` | **必須**  |
| `ready` | `ReadSignal<boolean>` | **必須** 判定がそろっているか。 |

### AccessData

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `scope` | `string` | **必須**  |
| `decisions` | `Readonly<Partial<Record<K, AccessDecision>>>` | **必須**  |

### AccessGateState

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `state` | `() => 'hidden' \| 'pending' \| 'unknown' \| 'denied' \| 'allowed'` | **必須**  |
| `allowed` | `() => boolean` | **必須**  |
| `disabled` | `() => boolean` | **必須** 部品の disabled に渡す。allowed のとき以外は true。 |
| `hidden` | `() => boolean` | **必須**  |
| `reason` | `() => string` | **必須** 操作できない理由（操作できるときと、見せないときは ''）。 |

### AccessOptions

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `scope` | `() => string` | **必須** いまの範囲（テナントの id など）。判定の scope と違うあいだは、取得中とみなす。 |
| `data` | `() => AccessData<K> \| undefined` | **必須** 取得した判定。まだ無ければ undefined。 |
| `loading` | `() => boolean` | 取得中・更新中か。true のあいだは、前の判定があっても操作させない。 |

### AccessButtonProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `access` | `Access<K>` | 作成時 | **必須** 権限の状態（createAccess）。 |
| `action` | `K` | 作成時 | **必須** 操作の名前（利用側で決めたもの）。 |
| `hideWhilePending` | `boolean` | 作成時 | 取得中は、操作不可で見せる代わりに隠す（既定は、操作不可で見せる）。 |
| `disabled` | `MaybeReactive<boolean>` | 追従 | 押せなくする（ネイティブの disabled。フォーカスは外れる）。 |
| `label` | `MaybeReactive<string \| undefined>` | 追従 | 読み上げる名前（aria-label）。文字の無いボタンでは必ず渡す。 |
| `size` | `MaybeReactive<'sm' \| 'md' \| 'lg'>` | 追従 | 大きさ（既定 md）。 |
| `type` | `'button' \| 'submit' \| 'reset'` | 作成時 | ボタンの種類（既定 button）。フォームを送るときは submit。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |
| `variant` | `MaybeReactive<'danger' \| 'primary' \| 'secondary' \| 'ghost'>` | 追従 | 見た目（既定 secondary）。画面でいちばん大事な操作だけ primary。 |
| `expanded` | `MaybeReactive<boolean \| undefined>` | 追従 | aria-expanded（開くものの開閉）。 |
| `target` | `string` | 作成時 | リンクを開く先（href のとき。_blank なら rel に noopener が付く）。 |
| `prefix` | `Content` | 中身 | 文字の前に置く中身（アイコンなど）。 |
| `suffix` | `Content` | 中身 | 文字の後ろに置く中身（アイコンなど）。 |
| `ref` | `(el: HTMLElement) => void` | 関数 | 中の <button>（href のときは <a>）を受け取る。 |
| `onClick` | `(event: MouseEvent) => void` | コールバック | 押したとき。disabled・loading のあいだは呼ばれない。 |
| `iconOnly` | `boolean` | 作成時 | アイコンだけの正方形のボタン。label（aria-label）が必要。 |
| `loading` | `MaybeReactive<boolean>` | 追従 | 処理中。押せなくなり、スピナーを出す（フォーカスは残る）。 |
| `block` | `boolean` | 作成時 | 幅いっぱい。 |
| `rel` | `string` | 作成時 | リンクの rel（href のとき）。 |
| `download` | `string` | 作成時 | リンク先を保存するときのファイル名（href のとき）。 |
| `haspopup` | `string` | 作成時 | aria-haspopup（メニューを開くボタンなど）。 |

### AccessGateControl

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `describedBy` | `() => string \| undefined` | **必須** 理由の文の id。理由が無ければ undefined。 |
| `state` | `() => 'hidden' \| 'pending' \| 'unknown' \| 'denied' \| 'allowed'` | **必須**  |
| `allowed` | `() => boolean` | **必須**  |
| `disabled` | `() => boolean` | **必須** 部品の disabled に渡す。allowed のとき以外は true。 |
| `hidden` | `() => boolean` | **必須**  |
| `reason` | `() => string` | **必須** 操作できない理由（操作できるときと、見せないときは ''）。 |

### AccessGateProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `access` | `Access<K>` | 作成時 | **必須** 権限の状態（createAccess）。 |
| `action` | `K` | 作成時 | **必須** 操作の名前（利用側で決めたもの）。 |
| `hideWhilePending` | `boolean` | 作成時 | 取得中は、操作不可で見せる代わりに隠す（既定は、操作不可で見せる）。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### そのほかの型

```ts
type AccessDecision = true | 'hide' | { deny: string };
type AccessState = 'allowed' | 'denied' | 'hidden' | 'pending' | 'unknown';
```

## 判定と、見え方

| 判定（`decisions`） | 状態 | ボタン |
| --- | --- | --- |
| `true` | `allowed` | 押せる |
| `{ deny: '理由' }` | `denied` | 押せない。理由を Tooltip と読み上げで伝える |
| `'hide'` | `hidden` | 出さない |
| 取得中・更新中、または別のテナントの判定 | `pending` | 押せない（`hideWhilePending` なら出さない）。「権限を確認しています」 |
| 判定がない・取得に失敗した | `unknown` | 押せない。「権限を確認できませんでした」 |

**はっきり `true` と判定されたときだけ、操作できます。** 知らない形の値や、書き忘れた操作は、押せないままです。

隠すか、押せなくするかは、次で決めます。

- 利用者が、頼めば・契約すれば使えるもの → `{ deny: '理由' }`（何をすればよいかを書く）
- あることも知らせる必要がないもの → `'hide'`

## テナントの切り替えと、更新

判定には、どのテナントのものか（`scope`）を入れます。`createAccess` の `scope()` と違うあいだは、取得中とみなします。前のテナントの「できる」が、一瞬でも残ることはありません。

更新中（`loading()` が true）も、操作を止めます。判定がそろって変わらなければ、ボタンは作り直されず、フォーカスも残ります。

## 理由の伝え方

- `AccessButton` は、押せないときも**フォーカスできます**（`aria-disabled`）。キーボードで移ると Tooltip が出て、読み上げでは説明として読まれます。
- `AccessGate` は、入力欄や表など、ボタン以外のものに使います。理由は、すぐ下に文字で出ます。中の部品には `disabled` と `describedBy` を渡します。
- 理由には、内部の役割の名前や、見えてはいけない情報を書きません。

## サーバーの責任

- 判定を返す API と、操作を行う API の両方で、同じ規則を使います。操作の API は、画面の判定を受け取らず、毎回調べます。
- 権限がなければ 403 を返します。画面を開いている間に権限が変わることがあるので、画面は 403 も受け取れるようにし、判定を取り直します。

## 使い分け

**する**

- 判定の応答に `scope`（テナントの id）を入れ、サーバーが返した値をそのまま使う。
- できない理由は、次に何をすればよいかが分かる文にする（「編集は管理者に依頼してください」）。
- 操作の API で、毎回権限を確かめる。

**しない**

- 取得中の判定を `true` で埋める。
- 押せないボタンを、理由なしで出す。
- 画面で隠したことを、アクセスの制限とみなす。
