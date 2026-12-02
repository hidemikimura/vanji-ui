// title: 検索の結果がない（条件を変える案内）
import { computed, each, html, signal } from '@hidemikimura/vanji';
import { Button, Card, EmptyState, Field, Icon, Input, Stack } from '@hidemikimura/vanji-ui';
import { magnifyingGlass } from '@hidemikimura/vanji-ui/icons';

const PRODUCTS = ['アルミ製 書類ラック', '木製 デスクトレー', 'スチール 収納ボックス', '布製 ファイルケース'];

export default () => {
  const query = signal('ステンレス');
  const results = computed(() => PRODUCTS.filter(p => p.includes(query().trim())));
  return Stack({ gap: 3 }, [
    Field({ label: '商品名で探す' }, f => Input({ ...f, value: query })),
    html`<p role="status" style="margin: 0; font-size: 0.875rem">${results().length} 件</p>`,
    Card({}, () =>
      results().length
        ? html`<ul style="margin: 0; padding-inline-start: 1.25rem">${each(results(), p => html`<li>${p}</li>`)}</ul>`
        : EmptyState({
            heading: `「${query()}」に当てはまる商品はありません`,
            level: 3,
            description: '言葉を短くするか、別の言葉で探してください。',
            icon: Icon({ icon: magnifyingGlass, size: 'lg' }),
            actions: Button({ onClick: () => query.set('') }, '条件を外す'),
          }),
    ),
  ]);
};
