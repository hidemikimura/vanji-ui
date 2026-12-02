// title: 値をシグナルで持つ
import { html, signal } from '@hidemikimura/vanji';
import { Field, Input, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const company = signal('');
  return Stack({ gap: 3 }, [
    Field({ label: '会社名' }, f => Input({ ...f, value: company, placeholder: '株式会社サンプル', autocomplete: 'organization' })),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${company() || '（空）'}</p>`,
  ]);
};
