// title: 絞り込みの条件（heading・data-popover-close）
import { html, signal } from '@hidemikimura/vanji';
import { Button, Checkbox, Icon, Popover, Stack } from '@hidemikimura/vanji-ui';
import { funnel } from '@hidemikimura/vanji-ui/icons';

const STATUSES = ['準備中', '発送済み', 'キャンセル'];

export default () => {
  const checked = STATUSES.map(() => signal(true));
  const applied = signal<string[]>(STATUSES);
  const apply = () => applied.set(STATUSES.filter((_, i) => checked[i]!()));
  return Stack({ direction: 'horizontal', gap: 3, align: 'center', wrap: true }, [
    Popover(
      { trigger: Button({ prefix: Icon({ icon: funnel, size: 'sm' }) }, '状態で絞り込む'), heading: '状態' },
      Stack({ gap: 3 }, [
        Stack({ gap: 2 }, STATUSES.map((status, i) => Checkbox({ checked: checked[i] }, status))),
        // data-popover-close を付けた要素（の中）を押すと閉じ、フォーカスはトリガーへ戻る
        html`<span data-popover-close>${Button({ variant: 'primary', size: 'sm', onClick: apply }, '適用')}</span>`,
      ]),
    ),
    html`<span>表示中: ${applied().join('・') || 'なし'}</span>`,
  ]);
};
