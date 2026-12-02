// title: 色を選ぶ
import { html, signal } from '@hidemikimura/vanji';
import { ColorInput, Field, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const color = signal('#4f46e5');
  return Stack({ gap: 3 }, [
    Field({ label: 'ラベルの色', hint: '#4F46E5・4f46e5・#46e のようにも入力できます' }, f => ColorInput({ ...f, value: color })),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${color() || '（空）'}</p>`,
  ]);
};
