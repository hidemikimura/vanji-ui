## Do

- 2〜6 個ほどの中から 1 つを選ばせる。
- まとまりに名前を付ける（[Field](../field/) の `label`、または `label` で `aria-label`）。
- 短い選択肢を横に並べるときは `orientation: 'horizontal'`。表示の切り替えなど 2〜5 個の短い選択肢は `appearance: 'segmented'`。
- 補足が要る選択肢には `description` を付ける。

## Don't

- 選択肢が多いときに使う。それは [Select](../select/) か [Combobox](../combobox/)。
- 複数を選ばせる。それは [Checkbox](../checkbox/)。
- `appearance: 'segmented'` を、その場の操作（保存・削除）のボタンの並びに使う。それは [Button](../button/)。
- 既定の選択がないまま、必須にもしない（送られない値ができる）。
