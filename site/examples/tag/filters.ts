// title: 絞り込みの条件を外す（onRemove）
import { each, html, signal, untrack } from '@hidemikimura/vanji';
import { Button, Stack, Tag, TagGroup } from '@hidemikimura/vanji-ui';

const INITIAL = [
  { value: 'status:open', label: '状態: 受付中' },
  { value: 'area:tokyo', label: '地域: 東京' },
  { value: 'rank:vip', label: 'ランク: VIP' },
];

export default () => {
  const filters = signal(INITIAL);
  const message = signal('');
  const remove = (value: string) => {
    filters.update(list => list.filter(f => f.value !== value));
    message.set(`条件「${value}」を外しました`);
  };
  return Stack({ gap: 2 }, [
    TagGroup(
      { label: '絞り込みの条件' },
      // each で並べると、残ったタグは作り直されない（外したあと、フォーカスが隣のタグへ移れる）
      html`<span style="display: contents">${each(filters(), f => Tag({ removable: true, value: untrack(() => f.value), onRemove: remove }, () => f.label), { key: 'value' })}</span>`,
    ),
    html`<p role="status" style="margin: 0; font-size: 0.875rem">${message()}</p>`,
    html`<div>${Button({ size: 'sm', variant: 'ghost', onClick: () => (filters.set(INITIAL), message.set('')) }, '条件を元に戻す')}</div>`,
  ]);
};
