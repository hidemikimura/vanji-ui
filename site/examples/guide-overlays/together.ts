// title: ツールバーから開く、いろいろなオーバーレイ
import { html, signal } from '@hidemikimura/vanji';
import { Button, Checkbox, Dialog, DropdownMenu, Field, Icon, Input, Popover, Stack, Tooltip, toast } from '@hidemikimura/vanji-ui';
import { ellipsisHorizontal, funnel, trash } from '@hidemikimura/vanji-ui/icons';

export default () => {
  const open = signal(false);
  const title = signal('9 月の請求');
  const onlyUnpaid = signal(false);
  return html`<div>
    ${Stack({ direction: 'horizontal', gap: 2, wrap: true }, [
      Button({ variant: 'primary', onClick: () => open.set(true) }, '名前を変える'),
      Popover(
        { trigger: Button({ prefix: Icon({ icon: funnel, size: 'sm' }) }, '絞り込み'), heading: '絞り込み' },
        Checkbox({ checked: onlyUnpaid }, '未払いだけ'),
      ),
      DropdownMenu({
        trigger: Button({ iconOnly: true, label: 'そのほかの操作' }, Icon({ icon: ellipsisHorizontal })),
        items: [{ value: 'copy', label: '複製' }, { value: 'export', label: 'CSV で書き出す' }, { separator: true }, { value: 'delete', label: '削除', variant: 'danger' }],
        onSelect: value => void toast(`「${value}」を選びました`),
      }),
      Tooltip({ text: '削除' }, Button({ iconOnly: true, label: '削除', variant: 'ghost', onClick: () => toast.warning('削除は見本では動きません') }, Icon({ icon: trash }))),
    ])}
    ${Dialog(
      {
        open,
        heading: '名前を変える',
        footer: [
          Button({ onClick: () => toast.info('ダイアログを開いたまま通知を出しました') }, '通知を試す'),
          Button({ variant: 'primary', onClick: () => (open.set(false), toast.success(`「${title()}」に変えました`)) }, '保存'),
        ],
      },
      Field({ label: '名前' }, f => Input({ ...f, value: title })),
    )}
  </div>`;
};
