## Do

- ページの先頭に 1 つ置き、見出し（`heading`）・説明（`description`）・パンくず・操作をまとめる。
- そのページの主な操作（新規作成・編集）を `actions` に置き、主な 1 つだけを `variant: 'primary'` にする。
- 見出しの段階がページの構成と合わないときは `level` で変える。

## Don't

- 1 つのページに何個も置く。中の区切りは [Card](../card/) の見出しなどで表す。
- 操作のボタンを 3 つ以上並べる。残りは [Dropdown Menu](../dropdown-menu/) にまとめる。
- `heading` を空のままにする。
