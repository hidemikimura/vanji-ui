---
title: Toast
category: オーバーレイ
order: 6
description: 画面の隅に出す、一時的な通知
---

通知は `toast()` 関数で出します。部品を自分で置く必要はありません（最初の呼び出しで、画面の右下に置き場が作られます）。

```ts
import { toast } from '@hidemikimura/vanji-ui';

toast('保存しました');
toast.success('保存しました');
toast.danger('保存できませんでした', { heading: 'エラー' });
toast({
  heading: '削除しました',
  message: '注文 A-1024',
  variant: 'success',
  action: { label: '元に戻す', onClick: undo },
});
```

`toast(message)` / `toast(options)` と、種類ごとの `toast.info` / `toast.success` / `toast.warning` / `toast.danger(message, options?)` があります。戻り値の `dismiss()` で、その通知をあとから消せます。`toast.clear()` は、すべての通知を消します。

## 使い方

::example toast/basic

::example toast/options

::example toast/in-dialog

## 表示時間と操作

- 既定では、info / success は 5 秒、warning は 8 秒で消えます。**danger は自動では消えません。**
- **操作（`action`）を付けた通知も自動では消えません**（押す前に消えないように）。`duration`（ミリ秒）で変えられ、`0` は消えません。
- マウスが乗っている間・フォーカスがある間は、時間が止まります。
- すべての通知に閉じるボタンが付きます（`dismissible: false` で外せます。そのときは、自動で消えるか `dismiss()` で消すようにします）。
- 操作のボタンを押すと、`onClick` を呼んで通知を閉じます。

## アクセシビリティ

- 置き場には、`role="status"`（polite）と `role="alert"`（assertive）のライブリージョンがあります。info / success は polite、warning / danger は assertive で読み上げられます。種類の名前（「エラー」など）も読み上げられます。
- 通知は、開いているモーダル（[Dialog](../dialog/)・[Drawer](../drawer/)）の**中**へ移して出します。モーダルの外は操作できなくなり、外にある通知は押せなくなるためです。モーダルを閉じると元の場所に戻ります。
- 自動で消える通知は、キーボードだけの人が読み終える前に消えることがあります。重要な情報は通知だけに頼らず、画面の中にも出します（[Alert](../alert/)）。

## Do / Don't

::dos toast

## API

### toast()

| 呼び方 | 戻り値 | 説明 |
| --- | --- | --- |
| `toast(message)` / `toast(options)` | `ToastHandle` | 通知を出す（`variant` の既定は `info`） |
| `toast.info(message, options?)` など | `ToastHandle` | 種類を決めて出す（`success`・`warning`・`danger` も同じ） |
| `toast.clear()` | — | すべての通知を消す |

戻り値の `ToastHandle` は `{ dismiss() }` です。

### ToastOptions

::api ToastOptions
