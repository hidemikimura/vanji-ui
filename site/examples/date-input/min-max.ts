// title: 選べる範囲（min・max）と手入力なし（pickerOnly）
import { html, signal } from '@hidemikimura/vanji';
import { DateInput, Field, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const delivery = signal('');
  return Stack({ gap: 3 }, [
    Field({ label: 'お届け日', hint: '2026/10/5 〜 2026/10/31 の間で、カレンダーから選びます' }, f =>
      DateInput({ ...f, value: delivery, min: '2026-10-05', max: '2026-10-31', pickerOnly: true, placeholder: '日付を選ぶ' }),
    ),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${delivery() || '（空）'}</p>`,
  ]);
};
