## Do

- 1 行の文字の入力に使い、[Field](../field/) で名前を付ける。
- 内容に合う `type`（email・tel・url・number・password）と `autocomplete` を付ける。数字だけの欄には `inputmode: 'numeric'`。
- 単位や記号は `prefix` / `suffix` に置く。
- 値は `value` に渡したシグナルで読む。確定してから処理したいときは `onChange`。

## Don't

- 日付の入力に `type: 'date'` を使う（ブラウザで表示が変わる）。それは [Date Input](../date-input/)。
- 複数行の文章に使う。それは [Textarea](../textarea/)。
- `placeholder` をラベルの代わりにする。
