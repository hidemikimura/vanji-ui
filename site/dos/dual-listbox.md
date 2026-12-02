## Do

- 多くの候補から、いくつかを選んで並べる（一覧に出す列・権限）ときに使う。
- 左右の一覧の名前を `availableLabel` / `selectedLabel` で、何の一覧か分かるように付ける。
- 選んだ順に意味があるときは `reorderable`。上限があるときは `maxItems`。

## Don't

- 選択肢が少ないときに使う。それは [Checkbox](../checkbox/) の並び、または [Combobox](../combobox/) の `multiple`。
- 値を `values` のシグナル（または `onChange`）以外から読む。
- 上限があるのに `maxItems` を付けず、保存してから断る。
