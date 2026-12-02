// title: 絞り込みのフォーム（footer に操作を置く）
import { html, signal } from '@hidemikimura/vanji';
import { Button, Checkbox, Drawer, Field, Input, Select, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const open = signal(false);
  const keyword = signal('');
  const status = signal('');
  const unpaidOnly = signal(false);
  const summary = () => [keyword() && `「${keyword()}」`, status() && `状態: ${status()}`, unpaidOnly() && '未入金のみ'].filter(Boolean).join('、') || 'なし';
  const reset = () => {
    keyword.set('');
    status.set('');
    unpaidOnly.set(false);
  };
  return html`<div>
    ${Stack({ direction: 'horizontal', gap: 3, align: 'center', wrap: true }, [
      Button({ onClick: () => open.set(true) }, '絞り込み'),
      html`<span>条件: ${summary()}</span>`,
    ])}
    ${Drawer(
      {
        open,
        heading: '注文を絞り込む',
        size: 'sm',
        footer: [Button({ onClick: reset }, 'クリア'), Button({ variant: 'primary', onClick: () => open.set(false) }, '適用')],
      },
      Stack({ gap: 4 }, [
        Field({ label: 'キーワード' }, f => Input({ ...f, type: 'search', value: keyword, placeholder: '顧客名・注文番号' })),
        Field({ label: '状態' }, f =>
          Select({ ...f, value: status, options: [{ value: '', label: 'すべて' }, { value: '準備中', label: '準備中' }, { value: '発送済み', label: '発送済み' }] }),
        ),
        Checkbox({ checked: unpaidOnly }, '未入金のみ'),
      ]),
    )}
  </div>`;
};
