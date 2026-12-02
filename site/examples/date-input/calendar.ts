// title: カレンダーだけを置く（Calendar）
import { html, signal } from '@hidemikimura/vanji';
import { Calendar, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const picked = signal('2026-09-15');
  // フォーカスのある日（表示する月もこれで決まる）
  const focused = signal('2026-09-15');
  return Stack({ gap: 3, align: 'start' }, [
    Calendar({ selection: () => ({ start: picked(), end: picked() }), focused, onSelect: date => picked.set(date) }),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">選んだ日: ${picked()}</p>`,
  ]);
};
