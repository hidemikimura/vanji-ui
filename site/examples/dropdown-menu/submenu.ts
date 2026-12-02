// title: サブメニュー（items の入れ子）
import { html, signal } from '@hidemikimura/vanji';
import { Button, DropdownMenu, Icon, Stack } from '@hidemikimura/vanji-ui';
import { chevronDown } from '@hidemikimura/vanji-ui/icons';

export default () => {
  const status = signal('準備中');
  return Stack({ direction: 'horizontal', gap: 3, align: 'center' }, [
    DropdownMenu({
      trigger: Button({ suffix: Icon({ icon: chevronDown, size: 'sm' }) }, '一括操作'),
      label: '選んだ注文の一括操作',
      items: [
        {
          label: '状態を変える',
          items: [
            { value: '準備中', label: '準備中' },
            { value: '発送済み', label: '発送済み' },
            { value: 'キャンセル', label: 'キャンセル', variant: 'danger' },
          ],
        },
        {
          label: '書き出す',
          items: [
            { label: 'CSV', onSelect: () => status.set('CSV を書き出しました') },
            { label: 'PDF（納品書）', onSelect: () => status.set('PDF を書き出しました') },
          ],
        },
      ],
      // サブメニューの項目を選んでも呼ばれる（開くだけの項目では呼ばれない）
      onSelect: value => {
        if (value) status.set(value);
      },
    }),
    html`<span>${status()}</span>`,
  ]);
};
