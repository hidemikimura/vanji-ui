// title: 日本語と英語を切り替える（setLocale）
import { html, signal } from '@hidemikimura/vanji';
import { DateInput, en, Field, ja, Pagination, RadioGroup, setLocale, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  // setLocale はページ全体に効く（このページのほかの見本も切り替わる）
  const locale = signal('ja');
  const date = signal('2026-09-29');
  const page = signal(2);
  const change = (value: string) => setLocale(value === 'en' ? en : ja);
  return Stack({ gap: 4 }, [
    RadioGroup({ label: '言語', value: locale, appearance: 'segmented', options: [{ value: 'ja', label: '日本語' }, { value: 'en', label: 'English' }], onChange: change }),
    Field({ label: () => (locale() === 'en' ? 'Start date' : '開始日') }, f => DateInput({ ...f, value: date })),
    Pagination({ page, total: 128, pageSize: 20 }),
    html`<p style="margin: 0; color: var(--vj-color-text-muted)">値: ${date}</p>`,
  ]);
};
