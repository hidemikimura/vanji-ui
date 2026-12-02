// title: 日付と時刻（time・minuteStep）
import { html, signal } from '@hidemikimura/vanji';
import { DateInput, Field, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const publishAt = signal('2026-10-01T09:00');
  return Stack({ gap: 3 }, [
    Field({ label: '公開日時', hint: '分は 15 分刻みで選べます' }, f => DateInput({ ...f, value: publishAt, time: true, minuteStep: 15 })),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${publishAt() || '（空）'}</p>`,
  ]);
};
