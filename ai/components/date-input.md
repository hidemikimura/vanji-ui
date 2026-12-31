## 名前の付け方

`Field` で包むか、`label`（aria-label）を渡します。

## よくある誤り

### Date を渡す、入力のたびの値を待つ

値は `'YYYY-MM-DD'` の文字列です（`time` は `'YYYY-MM-DDTHH:mm'`、`range` は `'開始/終了'`）。`onInput` はなく、確定したときに `onChange` が呼ばれます。

```ts type-error
DateInput({ value: new Date() });
```

```ts right
const due = signal('2026-12-31');
DateInput({ value: due, onChange: value => console.log(value) });
```

### 値を、そのまま確定した時点として保存する

`time` の値には、どの地域の時刻かが入っていません。会議や面接の予定は、`datetime` の `toInstant` で、タイムゾーンと組にして直します（`llms/datetime.md`）。

```ts wrong
const start = signal('2026-12-31T10:00');
DateInput({ value: start, time: true });
const payload = () => ({ startsAt: new Date(start()).toISOString() }); // 端末の設定で、人によって違う時点になる
```

```ts right
const start = signal('2026-12-31T10:00');
DateInput({ value: start, time: true });
const payload = () => {
  const result = toInstant(start(), 'Asia/Tokyo');
  return result.ok ? { startsAt: result.instant, timeZone: 'Asia/Tokyo' } : { error: zoneErrorText(result.reason) };
};
```
