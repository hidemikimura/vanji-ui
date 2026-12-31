# Datetime（タイムゾーンのある日時）

[Date Input](./date-input.md) の値は、**タイムゾーンのない日時**です。会議や面接のように、別の地域の人と同じ瞬間を扱うときは、タイムゾーンと組にして、確定した時点に直してから保存します。`@hidemikimura/vanji-ui/datetime` から読み込みます。ブラウザの `Intl` だけで計算し、日時のライブラリや `Temporal` は要りません。

```ts
import { browserTimeZone, formatInstant, formatLocal, isTimeZone, offsetOf, parseInstant, toInstant, toLocalDateTime, TimeZoneSelect, timeZoneOptions, zoneErrorText } from '@hidemikimura/vanji-ui/datetime';
```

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

誤り（型エラーになる）:

```ts
const start = signal('2026-12-31T10:00');
formatInstant(start(), { timeZone: 'Asia/Tokyo' }); // どこの 10 時か、決まっていない
```

正しい:

```ts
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

誤り（型エラーになる）:

```ts
const save = (instant: string) => console.log(instant);
save(toInstant('2026-03-08T02:30', 'America/New_York').instant); // 夏時間で存在しない時刻
```

### タイムゾーンを渡さずに表示する

誤り（型エラーになる）:

```ts
const at = parseInstant('2026-12-31T01:00:00Z');
if (at) formatInstant(at, {});
```

正しい:

```ts
const at = parseInstant('2026-12-31T01:00:00Z');
html`<p>${at ? formatInstant(at, { timeZone: 'Asia/Tokyo' }) : '日時を読めませんでした'}</p>`;
```

### 日付だけの値を Date にする

誤り（型は通るが、動きが違う）:

```ts
const birthday = '2000-04-01';
html`<p>${new Date(birthday).toLocaleDateString()}</p>`; // 西の地域では、前の日になる
```

正しい:

```ts
const birthday = '2000-04-01';
html`<p>${formatLocal(birthday)}</p>`;
```

## テスト

- 端末のタイムゾーンを変えて、同じ結果になることを確かめる。Playwright は `test.use({ timezoneId: 'America/New_York' })`、単体テストは `TZ=America/New_York`。
- 夏時間の始まり（`2026-03-08T02:30` ニューヨーク → 誤り）と終わり（`2026-11-01T01:30` → 選ぶまで保存できない）。
- 日付をまたぐ変換（東京の 0 時は、UTC では前の日）。
- 保存 → 開き直して、同じ日時とタイムゾーンが出る。

## 例

### 面接の開始と終了を、地域を決めて入力し、確定した時点にして保存する

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Button, DateInput, Select, Stack } from '@hidemikimura/vanji-ui';
import { browserTimeZone, formatInstant, TimeZoneSelect, toInstant, zoneErrorText, type AmbiguousChoice, type Instant } from '@hidemikimura/vanji-ui/datetime';
import { createForm, FormField } from '@hidemikimura/vanji-ui/form';

/** 画面の値。DateInput の値は地域のない日時なので、必ず timeZone と組で持つ。 */
interface Values {
  start: string;
  end: string;
  timeZone: string;
  /** 夏時間の終わりで 2 回ある時刻の、どちらか。ふだんは ''。 */
  startChoice: '' | AmbiguousChoice;
  endChoice: '' | AmbiguousChoice;
}
/** 保存するデータ。 */
interface Interview {
  startsAt: Instant;
  endsAt: Instant;
  timeZone: string;
}
const ZONES = ['Asia/Tokyo', 'Europe/London', 'America/New_York', 'UTC'];

const startOf = (v: Values) => toInstant(v.start, v.timeZone, { ambiguous: v.startChoice || undefined });
const endOf = (v: Values) => toInstant(v.end, v.timeZone, { ambiguous: v.endChoice || undefined });

export default () => {
  const saved = signal<Interview | undefined>(undefined);
  const form = createForm<Values>({
    initial: { start: '2026-11-01T01:30', end: '2026-11-01T03:00', timeZone: 'America/New_York', startChoice: '', endChoice: '' },
    showErrors: 'always',
    validate: (values, issue) => {
      const [start, end] = [startOf(values), endOf(values)];
      if (!start.ok) issue(start.reason === 'time-zone' ? 'timeZone' : 'start', zoneErrorText(start.reason));
      if (!end.ok) issue(end.reason === 'time-zone' ? 'timeZone' : 'end', zoneErrorText(end.reason));
      // 前後は、確定した時点で比べる（地域の日時の文字では、時計が戻る日に逆になる）
      if (start.ok && end.ok && end.instant <= start.instant) issue('end', '終了は、開始より後にしてください');
    },
    onSubmit: values => {
      const [start, end] = [startOf(values), endOf(values)];
      if (start.ok && end.ok) saved.set({ startsAt: start.instant, endsAt: end.instant, timeZone: values.timeZone });
    },
  });
  /** 2 回ある時刻のときだけ、どちらかを選ばせる */
  const Choice = (name: 'startChoice' | 'endChoice', local: () => string, label: string) => {
    const found = () => toInstant(local(), form.values().timeZone);
    const options = () => {
      const result = found();
      if (result.ok || result.reason !== 'ambiguous') return [];
      return [{ value: '', label: '選んでください' }, ...result.candidates.map(c => ({ value: c.choice, label: `${c.choice === 'earlier' ? '1 回目' : '2 回目'}（UTC${c.offset}）` }))];
    };
    const Field = (isShown: boolean) => (isShown ? FormField({ field: form.field(name), label }, (f, value) => Select({ ...f, options, value: () => value(), onChange: next => value.set(next as Values['startChoice']) })) : null);
    return html`<div>${Field(options().length > 0)}</div>`;
  };
  /** 日時や地域を変えたら、前の時刻で選んだ「何回目か」は使わない */
  const forget = (...names: ('startChoice' | 'endChoice')[]) => names.forEach(name => form.field(name).value.set(''));
  const show = (instant: Instant, timeZone: string) => formatInstant(instant, { timeZone });

  return html`<form novalidate @submit=${form.handleSubmit}>${Stack({}, [
    FormField({ field: form.field('timeZone'), label: 'タイムゾーン' }, (f, value) => TimeZoneSelect({ ...f, value, zones: ZONES, onChange: () => forget('startChoice', 'endChoice') })),
    FormField({ field: form.field('start'), label: '開始' }, (f, value) => DateInput({ ...f, value, time: true, onChange: () => forget('startChoice') })),
    Choice('startChoice', () => form.values().start, '開始は 1 回目と 2 回目のどちらか'),
    FormField({ field: form.field('end'), label: '終了' }, (f, value) => DateInput({ ...f, value, time: true, onChange: () => forget('endChoice') })),
    Choice('endChoice', () => form.values().end, '終了は 1 回目と 2 回目のどちらか'),
    html`<div>${Button({ type: 'submit', variant: 'primary' }, '保存する')}</div>`,
    html`<div role="status">${saved() ? html`<p>面接の地域: ${show(saved()!.startsAt, saved()!.timeZone)} 〜 ${show(saved()!.endsAt, saved()!.timeZone)}</p><p>この端末: ${show(saved()!.startsAt, browserTimeZone())}</p><p>保存するデータ: ${JSON.stringify(saved())}</p>` : ''}</div>`,
  ])}</form>`;
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
browserTimeZone(): string // この端末のタイムゾーン。最初の値の候補として使い、保存する値は利用者に見せて選んでもらう。
formatInstant(instant: `${string}Z`, { timeZone, zone, ...style }: FormatInstantOptions): string // 確定した時点を、指定したタイムゾーンで表示する文字にする。言語は setLocale に従う。
formatLocal(value: string, options: FormatOptions = {}): string // 日付だけ（'2026-12-31'）や、地域のない日時（'2026-12-31T10:00'）を、時差で動かさずに表示する。正しくない値は ''。
isTimeZone(value: unknown): value is string // IANA の名前（'Asia/Tokyo'・'UTC'）か。'JST' や '+09:00' は、夏時間などの決まりを持たないので認めない。
offsetOf(instant: `${string}Z`, timeZone: string): string // その時点での、UTC との時差（'+09:00'）。夏時間のある地域では、時点によって変わる。
parseInstant(value: unknown): Instant | undefined // サーバーなどから来た文字を、確定した時点にする。Z か時差（+09:00）の付いた ISO 形式だけを読み、UTC にそろえる。 付いていないものは、どこの時刻か決まらないので undefined（端末のタイムゾーンで補わない）。
toInstant(local: string, timeZone: string, options: { ambiguous?: AmbiguousChoice } = {}): ToInstantResult // 地域の日時（DateInput の time の値）とタイムゾーンから、確定した時点を求める。 夏時間の始まりで存在しない時刻は、ずらさずに誤り（gap）にする。終わりで 2 回ある時刻は、ambiguous で選んだときだけ決まる。
toLocalDateTime(instant: `${string}Z`, timeZone: string): string // 確定した時点を、その地域の日時（DateInput の time の値）にする。秒は切り捨てる。西暦 1〜9999 年の外になるときは ''。
TimeZoneSelect({ zones, at, ...props }: TimeZoneSelectProps): Content // タイムゾーンを、名前や時差で絞り込んで選ぶ。値は IANA の名前（'Asia/Tokyo'）。
timeZoneOptions({ zones, at }?: TimeZoneOptions): ComboboxOption[] // タイムゾーンの選択肢（Select や Combobox の options）。ラベルに、その時点の時差を付ける。
zoneErrorText: FeatureText<ZoneErrorReason> // タイムゾーンのある日時の文言（`zoneErrorText.override({ … })` で差し替える）。toInstant の reason を渡すと、項目の誤りに使える。
```

### FormatInstantOptions

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `timeZone` | `string` | **必須** どこの時刻で出すか（IANA の名前）。端末に合わせるなら、browserTimeZone() を渡す。 |
| `zone` | `boolean` | どこの時刻かを後ろに付ける（'GMT+9' など。既定 true）。 |
| `dateStyle` | `'none' \| 'long' \| 'short' \| 'full' \| 'medium'` | 日付の書き方（既定 medium。'none' で出さない）。 |
| `timeStyle` | `'none' \| 'long' \| 'short' \| 'full' \| 'medium'` | 時刻の書き方（既定 short。'none' で出さない）。 |

### FormatOptions

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `dateStyle` | `'none' \| 'long' \| 'short' \| 'full' \| 'medium'` | 日付の書き方（既定 medium。'none' で出さない）。 |
| `timeStyle` | `'none' \| 'long' \| 'short' \| 'full' \| 'medium'` | 時刻の書き方（既定 short。'none' で出さない）。 |

### InstantCandidate

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `choice` | `'earlier' \| 'later'` | **必須**  |
| `instant` | `Instant` | **必須**  |
| `offset` | `string` | **必須** UTC との時差（'-04:00'）。 |

### TimeZoneOptions

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `zones` | `readonly string[]` | 出すタイムゾーン（IANA の名前）。既定は、ブラウザの知っているすべてと UTC。 |
| `at` | `Instant` | 時差を求める時点（既定は、いま）。夏時間のある地域では、予定の日時の時差を出すのに渡す。 |

### TimeZoneSelectProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `zones` | `readonly string[]` | 作成時 | 選べるタイムゾーン（IANA の名前）。既定は、ブラウザの知っているすべてと UTC。使う地域が決まっていれば絞る。 |
| `at` | `MaybeReactive<Instant \| undefined>` | 追従 | 時差を求める時点（既定は、作ったとき）。夏時間のある地域では、予定の日時に合わせて渡す。 |
| `filter` | `(option: ComboboxOption, query: string) => boolean` | 関数 | 独自の絞り込み。 |
| `value` | `MaybeReactive<string>` | 双方向 | 選んでいる値（1 つ選ぶとき）。書き込めるシグナルを渡すと双方向。 |
| `match` | `'contains' \| 'starts-with'` | 作成時 | 一致のさせ方（既定 contains）。 |
| `onChange` | `(value: string, values: string[]) => void` | コールバック | 選択が変わったとき（最初の値と、すべての値）。 |
| `placeholder` | `string` | 作成時 | 未選択のときに出す文言。 |
| `clearable` | `boolean` | 作成時 | 選択を解除するボタンを出す。 |
| `onSearch` | `(query: string) => void` | コールバック | 入力した文字が変わったとき。 |

入力部品に共通の props（llms.txt）: `disabled`・`label`・`name`・`size`・`labelledBy`・`id`・`required`・`invalid`・`describedBy`・`class`

### そのほかの型

```ts
type AmbiguousChoice = 'earlier' | 'later';
type Instant = `${string}Z`;
type ToInstantResult = { ok: true; instant: Instant } | { ok: false; reason: Exclude<ZoneErrorReason, 'ambiguous'> } | { ok: false; reason: 'ambiguous'; candidates: readonly InstantCandidate[] };
type ZoneErrorReason = 'invalid' | 'time-zone' | 'gap' | 'ambiguous';
```

## 4 つの値

| 種類 | 形 | 使うところ | してはいけないこと |
| --- | --- | --- | --- |
| 日付だけ | `'2026-12-31'` | 誕生日・締め日・応募日 | 時差を足し引きする。`new Date('2026-12-31')` で読む |
| 地域のない日時 | `'2026-12-31T10:00'` | `DateInput({ time: true })` の値。店の営業時間など、その場所の時計どおりのもの | そのまま、別の地域と比べる・サーバーに「時点」として送る |
| 確定した時点（`Instant`） | `'2026-12-31T01:00:00.000Z'` | 保存・比較・通信。いつ起きたかの記録 | タイムゾーンを決めずに表示する |
| 地域の日時 | 地域のない日時 + `'Asia/Tokyo'` | 予定の入力と表示 | 時差（`+09:00`）や `'JST'` で地域を表す（夏時間の決まりを持たない） |

端末のタイムゾーンは、どの関数も**暗黙には使いません**。使うときは `browserTimeZone()` を渡します。

## 変換

| したいこと | 関数 |
| --- | --- |
| 入力した日時を、確定した時点にする | `toInstant(local, timeZone)` → `{ ok: true, instant }` か `{ ok: false, reason }` |
| 確定した時点を、入力欄の値にする | `toLocalDateTime(instant, timeZone)` |
| サーバーから来た文字を読む | `parseInstant(text)`。`Z` か時差の付いたものだけを読み、UTC にそろえる。ほかは `undefined` |
| 確定した時点を表示する | `formatInstant(instant, { timeZone })`。どこの時刻かも付く |
| 日付だけ・地域のない日時を表示する | `formatLocal(value)`。時差で動かさない |
| タイムゾーンを選ばせる | `TimeZoneSelect({ value })`。名前と、その時点の時差が出る |

`Instant` は、いつも同じ長さの UTC の文字なので、`a < b` でそのまま比べられます。前後は、必ず確定した時点で比べます。

## 夏時間

`toInstant` は、時刻を黙ってずらしません。

| 時刻 | 結果 | 画面ですること |
| --- | --- | --- |
| 1 回だけある | `{ ok: true, instant }` | |
| **存在しない**（夏時間の始まりで飛ばされる） | `{ ok: false, reason: 'gap' }` | 別の時刻を入れてもらう |
| **2 回ある**（夏時間の終わりで戻る） | `{ ok: false, reason: 'ambiguous', candidates }` | どちらかを選んでもらい、`{ ambiguous: 'earlier' }` か `'later'` を渡す |
| 日時の形でない・無い日付 | `{ ok: false, reason: 'invalid' }` | |
| 知らないタイムゾーン | `{ ok: false, reason: 'time-zone' }` | |

`zoneErrorText(reason)` で、項目の誤りの文になります。

## 保存するデータ

- 起きたことの記録（作成日時など）は、確定した時点だけで足ります。
- **これからの予定は、確定した時点・タイムゾーンの両方**を保存します。編集画面で、入力したときの地域の日時に戻せます。
- 遠い先の予定では、夏時間の決まりが法律で変わることがあります。「現地の 10 時」を守るのか、「その瞬間」を守るのかを決め、前者なら地域のない日時も保存します。
- 変換の結果は、ブラウザの持つタイムゾーンの情報に従います。**サーバーでも、前後の関係と形を確かめます。**

`toLocalDateTime` は分までです。秒のある時点を入力欄に出して保存し直すと、秒は 0 になります。2 回ある時刻では、どちらかの選択も失われます。変えていない日時は、元の時点をそのまま送ります。

## ブラウザ

`Intl.supportedValuesOf`（2022 年以降のブラウザ）が要ります。使えない環境では、`zones` で一覧を渡します。

## 使い分け

**する**

- 日時の表示には、どこの時刻かを付ける（`formatInstant` の既定）。
- 予定を入れる画面では、タイムゾーンを見せ、選べるようにする。最初の値に `browserTimeZone()` を使ってもよい。
- 前後の比較は、確定した時点（`Instant`）で行う。

**しない**

- `new Date('2026-12-31T10:00')` で読む（端末のタイムゾーンで解釈され、人によって違う時点になる）。
- 誕生日や締め日を、確定した時点にする（地域によって前の日になる）。
- 存在しない時刻や 2 回ある時刻を、知らせずに片方へ決める。
