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

```ts right
// PUT /api/tenants/:tenant/applicants/:id（サーバー）。画面の判定は受け取らない
const update = async (request: { tenant: string; userId: string }, permissionsOf: (tenant: string, userId: string) => Promise<{ edit: boolean }>) => {
  const permissions = await permissionsOf(request.tenant, request.userId); // 要求ごとに調べる
  if (!permissions.edit) return { status: 403 };
  return { status: 200 };
};
```

## よくある誤り

### 表示の切り替えに can を使う

```ts wrong
const data = signal<AccessData<'edit'> | undefined>(undefined);
const access = createAccess<'edit'>({ scope: () => 'a', data: () => data() });
Button({ disabled: !access.can('edit') }, '編集'); // 判定が届いても、押せないまま
```

```ts right
const data = signal<AccessData<'edit'> | undefined>(undefined);
const access = createAccess<'edit'>({ scope: () => 'a', data: () => data() });
AccessButton({ access, action: 'edit' }, '編集');
```

### 前の判定を残したまま、テナントを切り替える

`scope` に固定の文字を渡すと、前のテナントの判定を見分けられません。

```ts wrong
const tenant = signal('a');
const data = signal<AccessData<'edit'> | undefined>(undefined);
createAccess<'edit'>({ scope: () => 'app', data: () => data() });
```

```ts right
const tenant = signal('a');
const data = signal<AccessData<'edit'> | undefined>(undefined);
createAccess<'edit'>({ scope: () => tenant(), data: () => data() });
```

### 役割の名前を渡す

```ts type-error
const access = createAccess<'edit'>({ scope: () => 'a', data: () => ({ scope: 'a', decisions: { edit: 'admin' } }) });
```

```ts right
const role = 'admin' as string;
const access = createAccess<'edit'>({ scope: () => 'a', data: () => ({ scope: 'a', decisions: { edit: role === 'admin' || { deny: '編集は管理者に依頼してください' } } }) });
```

## テスト

- 押せないことは `toBeDisabled()`（`aria-disabled` も判定される）、理由は `toHaveAccessibleDescription(/…/)` で確かめます。
- 権限の応答を遅くして、テナントを切り替えた直後に押せないことを確かめます。取得の失敗も確かめます。
- 画面のテストとは別に、**権限のない利用者で API を直接呼び、403 になること**を、サーバーのテストで確かめます。
