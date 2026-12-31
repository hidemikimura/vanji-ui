## 責任の範囲

| すること | 部品 | 呼び出し側 |
| --- | --- | --- |
| 地域の日時 ↔ 確定した時点 | `toInstant`・`toLocalDateTime` | タイムゾーンを必ず渡す。端末の設定で補わない |
| 夏時間 | 存在しない時刻・2 回ある時刻を知らせる | 誤りを出すか、`candidates` から選ばせる |
| 値の検査 | `parseInstant`・`isTimeZone` | サーバーから来た文字は、`as Instant` とせずに読む |
| 表示 | `formatInstant`・`formatLocal`・`TimeZoneSelect` | どの地域で出すかを決める |
| 保存 | しない | 確定した時点と、予定ならタイムゾーンも保存する。サーバーでも確かめる |

どれも、値を渡すと値を返すだけの関数です（状態も、後片付けもありません）。`formatInstant` と `zoneErrorText` は、穴の中で呼ぶと言語の切り替えに追従します。

## よくある誤り

### 地域のない日時を、そのまま時点として使う

```ts type-error
const start = signal('2026-12-31T10:00');
formatInstant(start(), { timeZone: 'Asia/Tokyo' }); // どこの 10 時か、決まっていない
```

```ts right name=interview-payload
/** 画面の値（DateInput とタイムゾーン）から、保存するデータを作る。誤りなら、その理由 */
const toPayload = (values: { start: string; end: string; timeZone: string }) => {
  const start = toInstant(values.start, values.timeZone);
  const end = toInstant(values.end, values.timeZone);
  if (!start.ok) return { error: zoneErrorText(start.reason) };
  if (!end.ok) return { error: zoneErrorText(end.reason) };
  if (end.instant <= start.instant) return { error: '終了は、開始より後にしてください' };
  return { startsAt: start.instant, endsAt: end.instant, timeZone: values.timeZone };
};
```

### 結果を確かめずに使う

```ts type-error
const save = (instant: string) => console.log(instant);
save(toInstant('2026-03-08T02:30', 'America/New_York').instant); // 夏時間で存在しない時刻
```

### タイムゾーンを渡さずに表示する

```ts type-error
const at = parseInstant('2026-12-31T01:00:00Z');
if (at) formatInstant(at, {});
```

```ts right
const at = parseInstant('2026-12-31T01:00:00Z');
html`<p>${at ? formatInstant(at, { timeZone: 'Asia/Tokyo' }) : '日時を読めませんでした'}</p>`;
```

### 日付だけの値を Date にする

```ts wrong
const birthday = '2000-04-01';
html`<p>${new Date(birthday).toLocaleDateString()}</p>`; // 西の地域では、前の日になる
```

```ts right
const birthday = '2000-04-01';
html`<p>${formatLocal(birthday)}</p>`;
```

## テスト

- 端末のタイムゾーンを変えて、同じ結果になることを確かめる。Playwright は `test.use({ timezoneId: 'America/New_York' })`、単体テストは `TZ=America/New_York`。
- 夏時間の始まり（`2026-03-08T02:30` ニューヨーク → 誤り）と終わり（`2026-11-01T01:30` → 選ぶまで保存できない）。
- 日付をまたぐ変換（東京の 0 時は、UTC では前の日）。
- 保存 → 開き直して、同じ日時とタイムゾーンが出る。
