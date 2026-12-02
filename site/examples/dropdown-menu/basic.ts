// title: 行の操作をまとめる（onSelect・区切り線・danger）
import { html, signal } from '@hidemikimura/vanji';
import { Button, DropdownMenu, Icon, Stack, type MenuEntry } from '@hidemikimura/vanji-ui';
import { clipboardDocument, ellipsisHorizontal, pencilSquare, trash } from '@hidemikimura/vanji-ui/icons';

const items: MenuEntry[] = [
  { value: 'edit', label: '編集', prefix: Icon({ icon: pencilSquare, size: 'sm' }) },
  { value: 'duplicate', label: '複製', prefix: Icon({ icon: clipboardDocument, size: 'sm' }) },
  { value: 'export', label: 'CSV で書き出し（準備中）', disabled: true },
  { separator: true },
  { value: 'delete', label: '削除', variant: 'danger', prefix: Icon({ icon: trash, size: 'sm' }) },
];

export default () => {
  const last = signal('');
  return Stack({ direction: 'horizontal', gap: 3, align: 'center' }, [
    DropdownMenu({
      trigger: Button({ iconOnly: true, variant: 'ghost', label: '注文 A-1024 の操作' }, Icon({ icon: ellipsisHorizontal })),
      label: '注文 A-1024 の操作',
      items,
      onSelect: value => last.set(value ?? ''),
    }),
    html`<span>選んだ項目: ${last() || '—'}</span>`,
  ]);
};
