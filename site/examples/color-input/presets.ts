// title: 候補の色を変える（presets）
import { html, signal } from '@hidemikimura/vanji';
import { ColorInput, Field, Stack } from '@hidemikimura/vanji-ui';

// ブランドの色だけを候補に出す
const BRAND = ['#0f766e', '#14b8a6', '#f59e0b', '#e11d48', '#1e293b', '#f8fafc'];

export default () => {
  const accent = signal('');
  return Stack({ gap: 3 }, [
    Field({ label: 'テーマの色' }, f => ColorInput({ ...f, value: accent, presets: BRAND })),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${accent() || '（未選択）'}</p>`,
  ]);
};
