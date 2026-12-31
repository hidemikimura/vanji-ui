## 名前の付け方

名前は要りません。種類（「エラー」など）は見えない文字で補われます。`title` と中身の文で、何が起きたかを書きます。

## よくある誤り

### 出し入れを、中身の空文字で表す

空の枠が残ります。`when` で Alert ごと出し入れします。

```ts wrong
const failure = signal('');
const view = Alert({ variant: 'danger' }, () => failure());
```

```ts right
const failure = signal('');
const view = html`<div>${when(failure(), Alert({ variant: 'danger' }, () => failure()))}</div>`;
```
