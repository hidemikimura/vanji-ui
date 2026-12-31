---
title: Draft（下書き）
category: 業務機能
order: 6
description: フォームの入力を下書きとして自動で保存し、開き直したときに復元する（createDraft・DraftBar・browserDrafts）
---

`createDraft` は、[Form](../form/) の `createForm` の入力を、少し待ってから下書きとして保存します。画面を開き直すと、残っている下書きを知らせ、利用者が選んだときだけ復元します。`@hidemikimura/vanji-ui/draft` から読み込みます。

**下書きは、正式な保存ではありません。** `form.dirty` は変えないので、[離脱の確認](../guard/) もそのまま働きます。

## 使い方

::example draft/basic

`createForm` と同じ部品の中で作ります。`fields` に書いた項目のうち、**保存済みの値から変えたものだけ**を保存します。パスワード・認証の値は書きません。`File` や `Date` を含む項目は、型の誤りになります。

## いつ保存され、いつ消えるか

| 場面 | 下書き |
| --- | --- |
| 入力した | `delay`（既定 1 秒）のあとに保存する。打ち続けているあいだも、この間隔で保存する |
| 画面が隠れた・部品が消えた | 待っている分を、すぐに保存する。`beforeunload` には頼らない |
| 保存中に、また入力した | 前の保存が終わってから、最後の入力を保存する。遅い前の保存が、後の下書きを上書きすることはない |
| 正式に保存できた（`submit` が `saved`） | 消える。保存の途中で続けて入力した分は、新しい下書きになる |
| 正式な保存に失敗した | 残る |
| `form.reset()`・`form.discard()`・元の値に戻した | 消える |
| `form.rebase()` で最新の値を取り込んだ | 新しい基準からの変更として、保存し直す |
| 期限（`maxAge`、既定 7 日）が過ぎた | 使わずに消す |
| 古い版（`version`）のもの | `migrate` で読み替える。できなければ、使わずに消す |
| 新しい版のもの（更新前の画面が開いたまま） | 消さず、上書きもしない。`failed` になるので、再読み込みしてもらう |
| 壊れている・配列とオブジェクトの別が違う・`accepts` が false | 使わずに消す（理由は `dropped`） |
| 前の下書きに、まだ答えていない | 正式に保存・取り消しをしても残し、次に開いたときにもう一度知らせる |

`onSubmit` の中で画面を移るときは、フォームが「保存できた」と知る前に部品が消えます。移る前に `draft.complete()` を呼びます。画面が消えても続くので、待つ必要はありません。

文字と数の違いや、抜けた項目までは、自動では見つけません。項目の形を変えたら `version` を増やします。保存先を信用できないときは、`accepts` で値を確かめます。

## 状態（status）

| 状態 | 意味 |
| --- | --- |
| `idle` | 保存していない変更がない |
| `pending` | 変更があり、まだ下書きにしていない |
| `saving` | 下書きを保存している |
| `saved` | **いまの入力が、下書きにある**（正式には保存していない） |
| `failed` | 下書きの読み書きに失敗した。入力は画面に残っている。自動では繰り返さず、次の入力か `save()` でもう一度試す |
| `held` | 見つかった下書きへの答えを待っていて、保存を止めている |

`DraftBar` は、この状態と、復元・破棄・再試行のボタンを出します。`labels` を渡すと、復元で変わる項目の名前も出ます。

## 復元と、値の重なり

下書きには、変えた値と一緒に、**変える前の値**も入っています。復元するとき、いまの値がそのどちらとも違う項目は `conflicts` になります。ほかの人が先に保存した場合や、知らせが出ているあいだに入力した場合です。

| 呼び方 | 重なった項目 | ほかの項目 |
| --- | --- | --- |
| `restore()` | **いまの値を残す** | 下書きの値にする |
| `restore('draft')` | 下書きの値にする | 下書きの値にする |
| `discard()` | いまの値のまま | いまの値のまま（下書きは捨てる） |

答えるまで、自動の保存は止まります。前の下書きも、いまの入力も、黙って上書きしないためです。いまの値と同じ下書きは、聞かずに片付けます。

## だれの下書きか（scope）

`tenant`・`user`・`form`・`record` の 4 つが、すべて同じ下書きだけが出ます。空の文字を渡すと例外になります。`scope` は、作ったあとは変わりません。テナントやレコードが変わる画面では、`${Editor(tenant(), id())}` のように値を渡して、部品ごと作り直します。

## 保存先

`browserDrafts()` は `localStorage` に置きます。

- **暗号化しません。** 同じ端末を使うほかの人や、同じオリジンで動くスクリプトから読めます。個人情報を残せない画面では、`browserDrafts({ storage: sessionStorage })`（タブを閉じると消える）か、サーバーの保存先を使います。
- サインアウトのときに `clear({ tenant, user })` を呼び、その利用者の下書きを消します。このタブで開いている画面が、あとから書き戻すこともありません。ほかのタブで開いたままの画面は止まらないので、サインアウトは、ほかのタブにも伝えます。
- 容量を超えた・使えない環境では、`failed` になります。

サーバーに置くときは、`DraftStore`（`read`・`write`・`remove`）を書いて渡します。`write` の `expected` が、いま保存されているものの `revision` と違えば、書かずに `DraftConflictError` を投げます。`DraftClosedError` を投げると、その画面では、もう保存しません。

```ts
import { DraftConflictError, type DraftStore } from '@hidemikimura/vanji-ui/draft';

const request = async (key: string, init?: RequestInit) => {
  const response = await fetch(`/api/drafts/${encodeURIComponent(key)}`, init);
  if (response.status === 409) throw new DraftConflictError();
  if (!response.ok && response.status !== 404) throw new Error(`HTTP ${response.status}`);
  return response;
};
export const serverDrafts: DraftStore = {
  read: async key => {
    const response = await request(key);
    return response.status === 404 ? undefined : response.json();
  },
  write: async (key, record, expected) => void (await request(key, { method: 'PUT', body: JSON.stringify({ record, expected }) })),
  remove: async (key, expected) => void (await request(key, { method: 'DELETE', body: JSON.stringify({ expected }) })),
};
```

サーバーは、`key` の中のテナントと利用者を信用しません。サインインしている利用者のものかを、毎回確かめます。

## ほかのタブとの重なり

同じレコードを 2 つのタブで編集すると、**あとから下書きを保存した側**が、先の下書きに気づいて止まり（`found().source` が `'other-tab'`）、取り込むか、自分の入力で上書きするかを選べます。

- 気づくのは、保存しようとしたときです。相手の入力は、すぐには伝わりません。
- `localStorage` では、書く直前に比べます。まったく同時の書き込みは、あとのものが残ることがあります。確実に防ぐには、サーバーの保存先で比べます。
- 正式な保存の重なりは、別の問題です。[Form](../form/) の「保存の競合」のとおり、サーバーで版を比べます。

## 離脱の確認との関係

`guard.register(form)` のままなら、「保存せずに移動」を選ぶと変更を捨てるので、下書きも消えます。下書きがあれば確認せずに移れるようにするには、次のように登録します。

```ts
guard.register({ dirty: () => form.dirty() && draft.status() !== 'saved', save: form.save, discard: form.discard }, { name: '取引先の編集' });
```

選んでいない項目（`fields` の外）の変更は下書きに入らないので、この形は、すべての項目を選んだときだけ使います。

## Do / Don't

::dos draft

## API

::api DraftOptions

### 戻り値

::api Draft

### 見つかった下書き

::api FoundDraft

### scope

::api DraftScope

### DraftBar

::api DraftBarProps

復元・破棄・再試行のあと、押したボタンが消えるときは、フォーカスを `DraftBar` の枠に移します。

### 保存先

::api DraftStore

::api BrowserDraftStore

::api BrowserDraftsOptions
