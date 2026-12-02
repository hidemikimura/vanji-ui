## Do

- メールの文面・HTML・JSON のテンプレートなど、変数を含むコードの編集に使う。
- 別の入口（`@hidemikimura/vanji-ui/code-editor`）から、使うページでだけ読み込む。
- 使える変数は `variables` で渡し、候補と説明（`description`）を出す。

## Don't

- ふつうの複数行の文章に使う。それは [Textarea](../textarea/)（読み込みが軽い）。
- Tab でインデントできることを前提にする（Tab は次の要素へ移る）。
- 送られた `{{name}}` を、サーバーで確かめずに使う。
