// title: 透明度も選ぶ（alpha）
import { html, signal } from '@hidemikimura/vanji';
import { ColorInput, Field, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const overlay = signal('#0f172a80');
  return Stack({ gap: 3 }, [
    Field({ label: '背景の重ね色', hint: '透けた色は #rrggbbaa になります' }, f => ColorInput({ ...f, value: overlay, alpha: true })),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${overlay() || '（空）'}</p>`,
  ]);
};
