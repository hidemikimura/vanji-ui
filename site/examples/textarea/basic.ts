// title: 文字数の上限と残り
import { html, signal } from '@hidemikimura/vanji';
import { Field, Stack, Textarea } from '@hidemikimura/vanji-ui';

const MAX = 200;

export default () => {
  const note = signal('');
  return Stack({ gap: 2 }, [
    Field({ label: '備考', hint: `配送業者に伝える内容（${MAX} 文字まで）` }, f => Textarea({ ...f, value: note, rows: 4, maxlength: MAX })),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">残り ${MAX - note().length} 文字</p>`,
  ]);
};
