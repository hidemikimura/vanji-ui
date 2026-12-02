// title: 選択肢から 1 つ選ぶ
import { html, signal } from '@hidemikimura/vanji';
import { Field, Select, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const status = signal('shipped');
  return Stack({ gap: 3 }, [
    Field({ label: '注文の状態' }, f =>
      Select({
        ...f,
        value: status,
        options: [
          { value: 'pending', label: '未発送' },
          { value: 'shipped', label: '発送済み' },
          { value: 'delivered', label: '配達完了' },
          { value: 'returned', label: '返品', disabled: true },
        ],
      }),
    ),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${status()}</p>`,
  ]);
};
