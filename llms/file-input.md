# File Input

`FileInput` は、ファイルを添付する入力です。ドロップする場所にファイルをドラッグ＆ドロップするか、「ファイルを選択」ボタンで選びます。選んだファイルは一覧に出て、1 つずつ削除できます。受け付けたファイルは `files` に渡したシグナルに入り、`onChange(files)` が呼ばれます。

```ts
import { FileInput } from '@hidemikimura/vanji-ui';
```

## 名前の付け方

`Field` で包むか、`label` を渡します。名前は「ファイルを選択」のボタンに付きます。

## 例

### 形式・大きさ・数を制限する

```ts
import { html, signal } from '@hidemikimura/vanji';
import { Field, FileInput, Stack } from '@hidemikimura/vanji-ui';

const MB = 1024 * 1024;

export default () => {
  const files = signal<readonly File[]>([]);
  return Stack({ gap: 3 }, [
    Field({ label: '商品の画像', hint: 'PNG・JPEG、1 ファイル 2 MB まで、5 ファイルまで。フォルダーもドロップできます' }, f =>
      FileInput({ ...f, files, accept: 'image/png,image/jpeg', maxSize: 2 * MB, multiple: true, maxFiles: 5, preview: true }),
    ),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">選んだファイル: ${files().map(file => file.name).join(', ') || '（なし）'}</p>`,
  ]);
};
```

## API

「読む時」の意味は llms.txt の「値の渡し方」にあります。

```ts
FileInput(props: FileInputProps = {}): Renderable // ファイルの添付。ドロップするか、ボタンから選ぶ。
```

### FileEntry

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `id` | `number` | **必須**  |
| `file` | `File` | **必須**  |
| `status` | `'error' \| 'ready' \| 'waiting' \| 'uploading' \| 'done' \| 'rejected'` | **必須**  |
| `progress` | `number` | **必須** アップロードの進み（0〜100）。 |
| `value` | `string` | upload が返した値（サーバーの ID など）。 |
| `reason` | `'size' \| 'count' \| 'type' \| 'folder'` |  |

### FileInputProps

| 名前 | 型 | 読む時 | 説明 |
| --- | --- | --- | --- |
| `files` | `MaybeReactive<readonly File[]>` | 双方向 | 選んだファイル。書き込めるシグナルを渡すと双方向（断ったファイルは入らない）。外から書き換えると、一覧もそれに合わせる。 |
| `accept` | `string` | 作成時 | <input accept> と同じ書き方（'.pdf,image/*'）。 |
| `multiple` | `boolean` | 作成時 | 複数のファイルを選べる（フォルダーのドロップも受け付ける）。 |
| `maxSize` | `number` | 作成時 | 1 ファイルの最大サイズ（バイト）。 |
| `maxFiles` | `number` | 作成時 | ファイルの最大数（multiple のとき）。 |
| `preview` | `boolean` | 作成時 | 画像のサムネイルを出す（blob: の画像を許可する CSP が必要）。 |
| `upload` | `(file: File, ctx: UploadContext) => Promise<string>` | 関数 | 追加したファイルを自動で送る。返した値がフォームに送られる（ファイルそのものは送られない）。 |
| `onChange` | `(files: File[]) => void` | コールバック | 受け付けたファイルが変わったとき。 |
| `onReject` | `(file: File, reason: 'size' \| 'count' \| 'type' \| 'folder') => void` | コールバック | 条件に合わず断ったファイルと理由（type・size・count・folder）。folder のときの file は、フォルダー名の空のファイル。 |
| `onUploadChange` | `(entries: readonly FileEntry[]) => void` | コールバック | 項目が変わるたび（追加・削除・アップロードの開始・進み・完了・失敗）。全部の項目を渡す。 |

入力部品に共通の props（llms.txt）: `disabled`・`label`・`name`・`labelledBy`・`id`・`required`・`invalid`・`describedBy`・`class`

### UploadContext

| 名前 | 型 | 説明 |
| --- | --- | --- |
| `signal` | `AbortSignal` | **必須**  |
| `path` | `string` | **必須** フォルダーから追加したファイルの相対パス（'docs/a.pdf'）。それ以外はファイル名。 |
| `onProgress` | `(percent: number) => void` | **必須** 進み（0〜100）を知らせる。 |

### そのほかの型

```ts
type UploadStatus = 'ready' | 'waiting' | 'uploading' | 'done' | 'error' | 'rejected';
```

## 制限（`accept`・`maxSize`・`maxFiles`）

- `accept` は `<input accept>` と同じ書き方です（`'.pdf,image/*'`）。`maxSize` は 1 ファイルの最大サイズ（バイト）、`maxFiles` は最大の数（`multiple` のとき）です。
- 合わないファイルは追加されず、**理由つきで一覧に出ます**（「対応していないファイル形式です」「サイズが 2.0 MB を超えています」「上限（5 ファイル）を超えています」）。理由の表示は、× で消せます。次にファイルを追加すると（ドロップ・選択）、前の理由の表示は消えます。断ったファイルは、スクリーンリーダーにも読み上げます（「b.png は追加できません: 対応していないファイル形式です。」）。
- 断ったファイルごとに `onReject(file, reason)` が呼ばれます。`reason` は `'type'`・`'size'`・`'count'`・`'folder'` です。`'folder'` は、フォルダーを追加できない・読めないときで、`file` はフォルダー名の空のファイルです。フォルダーの中のファイルも、1 つずつ同じように呼ばれます。
- 制限の説明（対応形式・サイズ・数）は、ドロップする場所に出ます。
- `multiple` を付けなければ 1 つだけで、新しく選ぶと置き換わります。新しいファイルを断ったとき（フォルダーだけのときも）は、今のファイルが残ります。

## フォルダーのドロップ

- `multiple` なら、**フォルダーをドロップすると、中のファイル（サブフォルダーも）を追加します。** ファイル名は `docs/2026/a.pdf` のような、フォルダー名から始まる相対パスになります（ネイティブのフォルダー選択と同じ）。サーバーでファイル名をそのまま保存に使うときは、`/` や `..` を取り除いてください。
- 隠しファイル・隠しフォルダー（`.DS_Store`・`.git` など、`.` で始まるもの）は追加しません。`accept`・`maxSize`・`maxFiles` は、中のファイル 1 つずつにかかります。
- `multiple` でなければ、フォルダーは追加せず、「フォルダーは追加できません」と出ます。読めなかったフォルダーは「フォルダーを読み込めませんでした」と出ます。
- 「ファイルを選択」ボタンでは、フォルダーは選べません。

## サーバーへのアップロード（`upload`）

`upload` に関数を渡すと、追加したファイルを、すぐにサーバーへ送ります。

```ts
const upload = async (file: File, { signal, onProgress }: UploadContext) => {
  const body = new FormData();
  body.append('file', file);
  const res = await fetch('/api/upload', { method: 'POST', body, signal });
  if (!res.ok) throw new Error('アップロードに失敗しました');
  return (await res.json()).id; // フォームに送られる値
};
```

- 進みは `onProgress(0〜100)` で知らせます（`fetch` は進みを取れないので、要るときは `XMLHttpRequest` を使います）。`signal` は、アップロード中に × で中止したときに abort されます。`path` には、ファイル名（フォルダーから追加したときは相対パス）が入ります。
- 関数が返した値（ID など）が、`name` の hidden の入力としてフォームに送られます。**ファイルそのものは送られません。**
- 失敗すると（例外を投げると）「アップロードに失敗しました」と出て、**再試行のボタン**が出ます。
- 項目の状態（`'waiting'`・`'uploading'`・`'done'`・`'error'` など）・進み（`progress`）・返した値は `onUploadChange(entries)` で受け取れます。追加・削除・開始・進み・完了・失敗の、変わるたびに呼ばれます。**アップロード中・失敗のファイルがあっても、フォームの送信は止まりません。** アプリで状態を確かめてください。

## 注意

- `upload` がないときは、受け付けたファイルが `name` の `<input type="file">` に入り、フォームといっしょに送られます。`required` なら、1 つも無いときにブラウザの検証で止まります。
- `files` に書き込めるシグナルを渡すと双方向です。部品がシグナルに書き込み、外から書き換えると一覧もそれに合わせます（アップロードの後に `files.set([])` で空にする、など）。読み取り専用の getter を渡したときも、値が変わると一覧が合わせます。外から入れたファイルは `ready` の項目になり、`upload` があっても送りません。外から書き換えると、断った理由の表示も消えます。
- キーボードの操作先は「ファイルを選択」ボタン（Enter / Space）です。ドロップができない利用者も、ボタンから選べます。
- `Field` のラベルは、このボタンに結び付きます（スクリーンリーダーはラベルを読みます）。ネイティブの `<input type="file">` と同じく、ラベルを押すとファイルを選ぶ画面が開きます。
- `preview` を付けると、画像のサムネイルが出ます（`blob:` の画像を許可する CSP が必要です）。
- 形式の確かめは、ファイル名と `File.type` によるものだけです。**サーバーの側でも必ず確かめてください。**
- 未対応: ボタンでのフォルダーの選択、並べ替え、画像のトリミングなどの編集、分割アップロード。

## 公開クラス

- `vj-file-input`: `FileInput` のいちばん外側の要素

変数の範囲を絞る・外側の配置を決める・テストで部品を探すのに使えます。中の要素・タグ名・並び順は保証しません（llms.txt の「見た目を変える」）。

## 使い分け

**する**

- ファイルの添付に使う。受け付ける形式は `accept`、大きさは `maxSize`、数は `maxFiles` で制限する。
- 送信の前にサーバーへ上げるなら `upload` を渡す（進み・中止・再試行が付く）。
- アップロードの状態は `onUploadChange` で受け取り、終わっていないファイルがあれば送信させない。
- サーバーの側でも、形式と大きさを必ず確かめる。

**しない**

- `accept` だけで、安全なファイルしか来ないと考える（形式はファイル名と `File.type` で見ているだけ）。
- アップロード中・失敗したファイルがあるのに、そのまま送信させる。
- 1 つの画面に、同じ目的の添付欄を何個も並べる（`multiple` を使う）。
