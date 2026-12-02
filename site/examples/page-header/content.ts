// title: 見出しの下に中身を足す（第 2 引数）・数で変わる見出し
import { html, signal } from '@hidemikimura/vanji';
import { Badge, Button, PageHeader, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const count = signal(243);
  return PageHeader(
    {
      heading: '注文',
      description: () => `全 ${count()} 件`,
      actions: Button({ variant: 'primary', onClick: () => count.update(n => n + 1) }, '新しい注文'),
    },
    // 第 2 引数は、見出しの下に出る（絞り込みの状態・タブなど）
    html`<div>${Stack({ direction: 'horizontal', gap: 2, wrap: true }, [Badge({ variant: 'info' }, '未発送のみ'), Badge({}, '今月')])}</div>`,
  );
};
