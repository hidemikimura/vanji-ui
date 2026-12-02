## Do

- 1 つの画面で、主な操作 1 つだけを `variant: 'primary'` にする。ほかは secondary（既定）か ghost。
- 削除など取り消せない操作は `variant: 'danger'` にし、確認の [Dialog](../dialog/) を挟む。
- 処理中は `loading` にシグナルを渡す（二度押しを防ぎ、フォーカスを保つ）。
- アイコンだけのボタン（`iconOnly`）には `label` を渡す。

## Don't

- ページの移動を `onClick` で `location` を書き換えて行う。`href` を渡してリンクにする。
- `disabled` で押せない理由を伝えないまま置く。押したときに、足りない項目を示すほうが分かりやすい。
- 1 つの画面に primary のボタンを何個も並べる（どれが主な操作か分からなくなる）。
