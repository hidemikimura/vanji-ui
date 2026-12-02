// title: 選択肢から 1 つ選ぶ（説明つき）
import { html, signal } from '@hidemikimura/vanji';
import { Field, RadioGroup, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const shipping = signal('standard');
  return Stack({ gap: 3 }, [
    Field({ label: '配送方法' }, f =>
      RadioGroup({
        ...f,
        value: shipping,
        options: [
          { value: 'standard', label: '通常配送', description: '3〜5 日でお届け' },
          { value: 'express', label: 'お急ぎ便', description: '翌日にお届け（+500 円）' },
          { value: 'pickup', label: '店舗で受け取る', description: '準備中のため選べません', disabled: true },
        ],
      }),
    ),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${shipping()}</p>`,
  ]);
};
