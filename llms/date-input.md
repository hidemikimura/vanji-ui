# Date Input

`DateInput` は、日付・日時・期間の入力です。テキスト欄に入力するか、カレンダー（と時刻の欄）から選びます（WAI-ARIA の date picker dialog パターン）。値は `value` に渡したシグナルに、次の書式の文字列で入ります。

| 使い方 | props | 値の書式 | 例 |
| --- | --- | --- | --- |
| 日付（既定） | — | `YYYY-MM-DD` | `2026-09-29` |
| 日付と時刻 | `time` | `YYYY-MM-DDTHH:mm` | `2026-09-29T14:30` |
| 期間 | `range` | `開始/終了` | `2026-09-01/2026-09-10` |
| 期間と時刻 | `range`・`time` | `開始/終了` | `2026-09-01T09:00/2026-09-10T18:30` |

```ts
import { Calendar, DateInput } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

`Field` で包むか、`label`（aria-label）を渡します。

## よくある誤り

### Date を渡す、入力のたびの値を待つ

値は `'YYYY-MM-DD'` の文字列です（`time` は `'YYYY-MM-DDTHH:mm'`、`range` は `'開始/終了'`）。`onInput` はなく、確定したときに `onChange` が呼ばれます。

誤り（型エラーになる）:

```ts
DateInput({ value: new Date() });
```

正しい:

```ts
const due = signal('2026-12-31');
DateInput({ value: due, onChange: value => console.log(value) });
```

### 値を、そのまま確定した時点として保存する

`time` の値には、どの地域の時刻かが入っていません。会議や面接の予定は、`datetime` の `toInstant` で、タイムゾーンと組にして直します（`llms/datetime.md`）。

誤り（型は通るが、動きが違う）:

```ts
const start = signal('2026-12-31T10:00');
DateInput({ value: start, time: true });
const payload = () => ({ startsAt: new Date(start()).toISOString() }); // 端末の設定で、人によって違う時点になる
```

正しい:

```ts
const start = signal('2026-12-31T10:00');
DateInput({ value: start, time: true });
const payload = () => {
  const result = toInstant(start(), 'Asia/Tokyo');
  return result.ok ? { startsAt: result.instant, timeZone: 'Asia/Tokyo' } : { error: zoneErrorText(result.reason) };
};
```

## 例

### 日付（入力するか、カレンダーから選ぶ）

```ts
import { html, signal } from '@hidemikimura/vanji';
import { DateInput, Field, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const due = signal('2026-09-29');
  return Stack({ gap: 3 }, [
    Field({ label: '支払期日', hint: '2026/9/29・2026年9月29日・20260929 のようにも入力できます' }, f => DateInput({ ...f, value: due })),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${due() || '（空）'}</p>`,
  ]);
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
Calendar(props: CalendarProps): Renderable // 月のカレンダー（WAI-ARIA の date picker の grid）。矢印キー・PageUp / PageDown（Shift で年）・Home / End。
DateInput(props: DateInputProps = {}): Renderable // 日付・日時・期間の入力。テキストで入力するか、カレンダーから選ぶ。
```

### CalendarProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `selection` | `() => CalendarSelection` | 関数 | **必須** 選んでいる日（期間なら開始と終了）。 |
| `focused` | `Signal<IsoDate>` | シグナルが必須 | **必須** フォーカスのある日。表示する月もこれで決まる。 |
| `onSelect` | `(date: IsoDate) => void` | コールバック | **必須** 日を選んだとき（クリック・Enter・Space）。 |
| `picking` | `() => boolean` | 関数 | 期間の終了を選んでいる途中（開始からホバー中の日までを強調する）。 |
| `months` | `number` | 作成時 | 並べる月の数（1〜3）。 |
| `firstDayOfWeek` | `number` | 作成時 | 週の最初の曜日（0 = 日曜）。 |
| `min` | `IsoDate` | 作成時 | 選べる最初の日（YYYY-MM-DD）。 |
| `max` | `IsoDate` | 作成時 | 選べる最後の日（YYYY-MM-DD）。 |
| `onEscape` | `() => void` | コールバック | Esc が押されたとき。 |
| `class` | `string` | 作成時 | 外側の要素に足すクラス。 |

### CalendarSelection

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `start` | `IsoDate` |  |
| `end` | `IsoDate` |  |

### DateInputProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `value` | `MaybeReactive<string>` | 双方向 | 値。日付 'YYYY-MM-DD'、time なら 'YYYY-MM-DDTHH:mm'、range なら '開始/終了'。書き込めるシグナルを渡すと双方向。 |
| `range` | `boolean` | 作成時 | 期間（開始と終了）を選ぶ。 |
| `time` | `boolean` | 作成時 | 時刻（時・分）も選ぶ。 |
| `min` | `IsoDate` | 作成時 | 選べる最初の日（YYYY-MM-DD）。 |
| `max` | `IsoDate` | 作成時 | 選べる最後の日（YYYY-MM-DD）。 |
| `placeholder` | `string` | 作成時 | 空のときの文言（既定は今日の日付を書式の例にする）。 |
| `pickerOnly` | `boolean` | 作成時 | 手入力させず、カレンダーからだけ選ばせる。 |
| `months` | `number` | 作成時 | 並べる月の数（1〜3）。 |
| `minuteStep` | `number` | 作成時 | 分の刻み（既定 1）。 |
| `firstDayOfWeek` | `number` | 作成時 | 週の最初の曜日（0 = 日曜）。 |
| `onChange` | `(value: string) => void` | コールバック | 値が確定したとき（カレンダーで選んだ・入力を確定した・クリアした）。 |

入力部品に共通の props（llms.txt）: `id`・`name`・`size`・`disabled`・`required`・`invalid`・`describedBy`・`labelledBy`・`label`・`class`

## 入力できる書式

テキスト欄は、Enter を押すかフォーカスが外れたときに読み取り、表示を言語の書式（日本語は `2026/09/29 14:30`）に整えます。

- 日付: `2026/9/29`・`2026-09-29`・`2026.9.29`・`2026年9月29日`・`20260929`。全角の数字でも読めます。
- 時刻（`time`）: 日付の後ろに、空白か `T` をはさんで `14:30`・`14時30分`・`14時`。
- 期間（`range`）: 開始と終了を `〜`・`～`・`~`・`–`・`—`・空白つきの `-` で区切ります（`2026/09/01 〜 2026/09/10`）。終了が開始より前なら入れ替えます。
- 読めない入力（存在しない日付など）は、値を変えずに「2026/12/02 のように入力してください」（例は今日の日付）という誤りを出します。空にして確定すると、値は空になります。
- 年を省いた入力（`9/29`）・2 桁の年は読みません。

## 日時（`time`）

- 日を選んだあとに、時・分の選択欄で時刻を選びます（24 時間表記）。時刻を選べるよう、**カレンダーは開いたまま**で、「完了」ボタンか Esc で閉じます。
- 日を初めて選んだときの時刻は 00:00 です。時刻が入っていれば、日を選び直しても時刻は保たれます。
- 分の選択欄の刻みは `minuteStep`（既定 1）です。
- 秒とタイムゾーンは扱いません（`YYYY-MM-DDTHH:mm` は、その場所の時刻としてそのまま扱います）。別の地域の人と共有する日時は、[Datetime](./datetime.md) で、タイムゾーンと組にして確定した時点に直します。

## 期間（`range`）

- 1 回目のクリックで開始日、2 回目で終了日を選びます。**開始日より前を選ぶと入れ替わります**。終了日を選ぶまでは、「終了日を選択してください」と出て、ホバーした日までの間が強調されます。
- 値は、開始と終了がそろったときだけ入ります。
- `range` と `time` を合わせると、開始と終了の時刻の欄が別々に出ます。
- `months`（1〜3）で、複数の月を並べます。

## 手入力なし（`pickerOnly`）

`pickerOnly` を付けると、手入力ができなくなり、カレンダー（と時刻の欄）からだけ選べます。入力欄のクリック・Space・↓ でカレンダーが開き、Backspace / Delete で値を消せます。書式の誤りが起きません。`required` と組み合わせると、日付を選ぶまでフォームを送れません。

## 年・月の選択

カレンダーの見出しで、年と月を選択欄から直接選べます（前の月・次の月のボタンに加えて）。遠い年月へ移るときに使います。

- 並びは言語に従います（日本語は「2026年 9月」、英語は「September 2026」）。
- `min` / `max` があるときは、範囲の外の月は選べず、年はその範囲だけが並びます。ないときは、前 100 年・後 20 年です。
- `months` で複数の月を並べているときは、最初の月に選択欄があり、2 か月目からは文字の見出しです。

## カレンダーだけを置く（`Calendar`）

カレンダーの部分は `Calendar` として、単体でも使えます。選んである日（`selection`）は getter で、フォーカスのある日（`focused`）は書き込めるシグナルで渡し、選んだ日は `onSelect(date)` で受け取ります。表示する月は `focused` で決まります。

## 注意

- 値は常に上の書式の文字列で、`Date` やタイムゾーンを介しません。表示は言語の書式で、ブラウザや OS によって変わりません。
- `min` / `max`（`YYYY-MM-DD`）の外の日は、カレンダーでは選べません。手入力の日がその外なら、読めない入力と同じく値を変えず、「2026/09/10 〜 2026/09/20 の日付を入力してください」のような誤りを出します。
- 読めない入力や範囲の外の入力が残っている間は、フォームを送れません（入力欄の検証が通りません）。
- `name` を付けると、フォームでは表示の文字ではなく値（`YYYY-MM-DD` など、上の書式）を送ります（隠し入力を使います）。
- 値が確定したとき（カレンダーで選んだ・入力を確定した・クリアした）に `onChange(value)` が呼ばれます。
- 週の最初の曜日は `firstDayOfWeek`（0 = 日曜、1 = 月曜）で決めます。
- カレンダーの「今日」は今日の日（`min` / `max` の外なら、その端の日）を選び、「クリア」は値を空にします。
- 未対応: 秒、12 時間表記（AM/PM）、和暦、祝日の表示、特定の日の無効化、「過去 7 日間」のような期間の候補。

## キーボード操作

| キー（入力欄） | 動作 |
| --- | --- |
| Alt + ↓ | カレンダーを開く（`pickerOnly` なら ↓・Space でも） |
| Enter | 入力を確定する |
| Backspace / Delete | （`pickerOnly`）値を消す |

| キー（カレンダー） | 動作 |
| --- | --- |
| ← / → | 前日 / 翌日 |
| ↑ / ↓ | 前週 / 翌週 |
| Home / End | その週の最初 / 最後 |
| PageUp / PageDown | 前月 / 翌月（Shift を押すと前年 / 翌年） |
| Enter / Space | 選ぶ（日付は選んで閉じる。期間は開始 → 終了。時刻ありは開いたまま） |
| Tab | 時・分の欄、「今日」「クリア」「完了」へ |
| Esc | 閉じて、カレンダーのボタン（`pickerOnly` なら入力欄）に戻る |

## CSS 変数

- `--vj-input-bg`: 背景（既定 `var(--vj-color-surface)`）
- `--vj-input-fg`: 文字（既定 `var(--vj-color-text)`）
- `--vj-input-placeholder`: プレースホルダー（既定 `var(--vj-color-text-placeholder)`）
- `--vj-input-ring`: 枠（既定 `var(--vj-color-ring-control)`）
- `--vj-input-ring-focus`: 枠（フォーカス）（既定 `var(--vj-color-ring-focus)`）
- `--vj-input-ring-invalid`: 枠（エラー）（既定 `var(--vj-color-ring-invalid)`）
- `--vj-input-radius`: 角丸（既定 `var(--vj-radius-control)`）
- `--vj-input-shadow`: 影（既定 `var(--vj-shadow-sm)`）
- `--vj-input-height`: 高さ（すべての大きさ）（既定 `2.25rem`）
- `--vj-input-padding-x`: 左右の余白（すべての大きさ）（既定 `0.75rem`）

色・角丸などの全体のトークン（`--vj-color-*`・`--vj-radius-*`）は `@hidemikimura/vanji-ui/tokens.css` にあります。

## 公開クラス

- `vj-date-input`: `DateInput` のいちばん外側の要素
- `vj-calendar`: `Calendar` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- 日付・日時（`time`）・期間（`range`）を選ばせる。
- 値は文字列（`YYYY-MM-DD`、日時は `YYYY-MM-DDTHH:mm`、期間は `開始/終了`）で扱う。
- 選べる範囲が決まっているときは `min` / `max` を付ける。
- 期間を選ぶときは `months: 2` で 2 か月を並べ、月をまたぐ期間を選びやすくする。

**しない**

- [Input](./input.md) に `type: 'date'` を付けて使う（ブラウザで表示が変わる）。
- `Date` オブジェクトや `toISOString()` の結果を `value` に渡す（時差で日がずれる）。
- タイムゾーンのある日時として、そのまま保存する（値は地域のない日時。[Datetime](./datetime.md) で確定した時点にする）。
- 秒を扱う画面に使う（未対応）。
