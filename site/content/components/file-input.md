---
title: File Input
category: 入力
order: 12
description: ファイルの添付（ドロップする場所・一覧・アップロード）
---

`FileInput` は、ファイルを添付する入力です。ドロップする場所にファイルをドラッグ＆ドロップするか、「ファイルを選択」ボタンで選びます。選んだファイルは一覧に出て、1 つずつ削除できます。受け付けたファイルは `files` に渡したシグナルに入り、`onChange(files)` が呼ばれます。

## 使い方

::example file-input/basic

::example file-input/single

## 制限（`accept`・`maxSize`・`maxFiles`）

- `accept` は `<input accept>` と同じ書き方です（`'.pdf,image/*'`）。`maxSize` は 1 ファイルの最大サイズ（バイト）、`maxFiles` は最大の数（`multiple` のとき）です。
- 合わないファイルは追加されず、**理由つきで一覧に出ます**（「対応していないファイル形式です」「サイズが 2.0 MB を超えています」「上限（5 ファイル）を超えています」）。理由の表示は、× で消せます。
- 断ったファイルごとに `onReject(file, reason)` が呼ばれます。`reason` は `'type'`・`'size'`・`'count'` です。
- 制限の説明（対応形式・サイズ・数）は、ドロップする場所に出ます。
- `multiple` を付けなければ 1 つだけで、新しく選ぶと置き換わります。

## フォルダーのドロップ

- `multiple` なら、**フォルダーをドロップすると、中のファイル（サブフォルダーも）を追加します。** ファイル名は `docs/2026/a.pdf` のような、フォルダー名から始まる相対パスになります（ネイティブのフォルダー選択と同じ）。サーバーでファイル名をそのまま保存に使うときは、`/` や `..` を取り除いてください。
- 隠しファイル・隠しフォルダー（`.DS_Store`・`.git` など、`.` で始まるもの）は追加しません。`accept`・`maxSize`・`maxFiles` は、中のファイル 1 つずつにかかります。
- `multiple` でなければ、フォルダーは追加せず、「フォルダーは追加できません」と出ます。読めなかったフォルダーは「フォルダーを読み込めませんでした」と出ます。
- 「ファイルを選択」ボタンでは、フォルダーは選べません。

## サーバーへのアップロード（`upload`）

`upload` に関数を渡すと、追加したファイルを、すぐにサーバーへ送ります。

::example file-input/upload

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
- 項目の状態（`'uploading'`・`'done'`・`'error'` など）と、返した値は `onUploadChange(entries)` で受け取れます。**アップロード中・失敗のファイルがあっても、フォームの送信は止まりません。** アプリで状態を確かめてください。

## 注意

- `upload` がないときは、受け付けたファイルが `name` の `<input type="file">` に入り、フォームといっしょに送られます。`required` なら、1 つも無いときにブラウザの検証で止まります。
- `files` に渡したシグナルの値は、最初の一覧として読みます。その後は、部品がシグナルに書き込みます（外から書き換えても、一覧は変わりません）。
- キーボードの操作先は「ファイルを選択」ボタン（Enter / Space）です。ドロップができない利用者も、ボタンから選べます。
- `preview` を付けると、画像のサムネイルが出ます（`blob:` の画像を許可する CSP が必要です）。
- 形式の確かめは、ファイル名と `File.type` によるものだけです。**サーバーの側でも必ず確かめてください。**
- 未対応: ボタンでのフォルダーの選択、並べ替え、画像のトリミングなどの編集、分割アップロード。

## Do / Don't

::dos file-input

## API

::api FileInputProps
