## Do

- 10 個ほどまでの選択肢から、1 つを選ばせる。
- [Field](../field/) で名前を付け、未選択を許さないなら `required`。
- 未選択から始めるときは `placeholder`（`true` なら「選択してください」）を付ける。
- 連動する選択肢は `options` に `computed` を渡し、親を変えたら子の値を空に戻す。

## Don't

- 選択肢が多いとき（都道府県・顧客）に使う。それは [Combobox](../combobox/)。
- 複数を選ばせる。それは [Combobox](../combobox/) の `multiple` か、[Checkbox](../checkbox/) の並び。
- その場の操作（編集・削除）を選ばせる。それは [Dropdown Menu](../dropdown-menu/)。
