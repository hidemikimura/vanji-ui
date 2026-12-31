---
examples: [pagination/table]
---

## 名前の付け方

nav の名前は `label`（既定「ページネーション」）。ボタンは「N ページ目」「前のページ」「次のページ」。

## よくある誤り

### ページを 0 から数える、絞り込みのあとにページを戻さない

`page` は 1 からです。検索・絞り込み・件数を変えたら、呼び出し側で 1 に戻します。行の切り出し（または、サーバーへの依頼）も呼び出し側の役目です。

```ts wrong
const page = signal(0);
Pagination({ page, total: 46, pageSize: 10 });
```

```ts right
const page = signal(1);
const keyword = signal('');
const search = (text: string) => batch(() => (keyword.set(text), page.set(1)));
Pagination({ page, total: 46, pageSize: 10 });
```
