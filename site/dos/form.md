## Do

- `FormField({ field: form.field('name'), label: '名前' }, (f, value) => Input({ ...f, value }))` と書き、`value` は呼ばずに渡す。
- `<form novalidate @submit=${form.handleSubmit}>` と `Button({ type: 'submit', loading: form.saving })` で保存する。
- 非同期の検証の結果が、ほかの項目（会社・期間・倉庫など）にも左右されるなら、`dependsOn` に書く。
- サーバーの誤りは、`onSubmit` の中で `FormSubmitError` に変えて投げる。
- 保存後の値をサーバーが整える（空白を消す・版を増やす）なら、`onSubmit` からその値を返す。

## Don't

- `form.values()` を取り出して書き換える（変更が伝わらない）。
- 行の番号を `each` のキーにする（消したときに、入力とフォーカスがずれる）。
- 画面の検証だけに頼る（サーバーでも同じ検証をする）。
- 読み込み中の空の値で `createForm` を作り、あとから値を入れる（空の値が「保存済み」になる）。
