## Do

- 検索には `filter.applied()` を使い、`resolveFilter` で相対的な日付を直してから送る。
- URL・保存・API の値は、`decodeFilter` か `parseFilter` で確かめ、`ok` のときだけ検索に使う。
- よく使う条件（「自分の担当」など）は、保存した条件として用意しておく。

## Don't

- `filter.draft()` で検索する（値が空の条件や、形の違う値が入っている）。
- `ok: false` の `usable` で、そのまま一括操作をする（もとの条件より広く一致する）。
- 条件データを、サーバーで確かめずに SQL に組み立てる。
