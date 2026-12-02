// title: ラジオボタンのまとまりに名前を付ける
import { html, signal } from '@hidemikimura/vanji';
import { Field, RadioGroup, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const plan = signal('standard');
  return Stack({ gap: 3 }, [
    Field({ label: '契約プラン', hint: '月の途中で変えると、翌月から反映されます' }, f =>
      RadioGroup({
        ...f,
        value: plan,
        options: [
          { value: 'free', label: 'フリー', description: '3 ユーザーまで' },
          { value: 'standard', label: 'スタンダード', description: '50 ユーザーまで' },
          { value: 'enterprise', label: 'エンタープライズ', description: 'ユーザー数の上限なし' },
        ],
      }),
    ),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${plan()}</p>`,
  ]);
};
