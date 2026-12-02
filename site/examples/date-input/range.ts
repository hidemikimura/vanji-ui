// title: 期間（range・months）
import { html, signal } from '@hidemikimura/vanji';
import { DateInput, Field, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const period = signal('2026-09-01/2026-09-10');
  return Stack({ gap: 3 }, [
    Field({ label: '集計期間', hint: '開始日と終了日を順に選びます。2026/09/01 〜 2026/09/10 のようにも入力できます' }, f =>
      DateInput({ ...f, value: period, range: true, months: 2, firstDayOfWeek: 1 }),
    ),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${period() || '（空）'}</p>`,
  ]);
};
