## Do

- 行と列に意味のあるデータ（注文・ユーザーの一覧）に使い、`label` で表に名前を付ける。
- 数値の列は `align: 'end'`。何の行かが分かる列に `rowHeader: true` を付ける（選択のチェックボックスの名前になる）。
- 並べ替えは `sortable` と `sort` のシグナルを渡し、`computed(() => sortRows(rows, sort()))` で並べ替えた配列を `rows` に渡す。
- 数千行を超えるときは `rowHeight` で仮想スクロールにし、列の `width` を決める。

## Don't

- 行をクリックしたときの動作（`onRowClick`）だけで、詳細へ移動させる（キーボードで届かない。セルにリンクも置く）。
- チェックボックスの列を `cell` で自分で作る（`selectable` を使う）。
- 項目名と値の組（1 件の詳細）を表で出す。それは [Description List](../description-list/)。
- 行のオブジェクトを書き換える（`row.status = …`）。新しいオブジェクトに置き換えて `rows` のシグナルに入れる。
