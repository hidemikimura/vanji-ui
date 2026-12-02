// title: 日付（入力するか、カレンダーから選ぶ）
import { html, signal } from '@hidemikimura/vanji';
import { DateInput, Field, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const due = signal('2026-09-29');
  return Stack({ gap: 3 }, [
    Field({ label: '支払期日', hint: '2026/9/29・2026年9月29日・20260929 のようにも入力できます' }, f => DateInput({ ...f, value: due })),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${due() || '（空）'}</p>`,
  ]);
};
