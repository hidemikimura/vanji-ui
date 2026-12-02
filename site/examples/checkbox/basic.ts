// title: 1 つの項目のオン・オフ
import { html, signal } from '@hidemikimura/vanji';
import { Button, Checkbox, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const agree = signal(false);
  const newsletter = signal(true);
  return Stack({ gap: 3 }, [
    Checkbox({ checked: agree }, '利用規約に同意する'),
    Checkbox({ checked: newsletter }, 'お知らせのメールを受け取る'),
    Checkbox({ checked: true, disabled: true }, '請求書のメール（必須のため変えられません）'),
    html`<div>${Button({ variant: 'primary', disabled: () => !agree() }, '申し込む')}</div>`,
  ]);
};
