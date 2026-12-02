// title: 余白の段階（data-vj-density）
import { html, signal } from '@hidemikimura/vanji';
import { Button, Field, Input, Stack } from '@hidemikimura/vanji-ui';

const LEVELS = ['compact', 'default', 'comfortable', 'spacious'] as const;

const Row = (level: (typeof LEVELS)[number]) => {
  const keyword = signal('');
  return html`<div data-vj-density=${level}>
    ${Stack({ direction: 'horizontal', gap: 2, align: 'end', wrap: true }, [
      Field({ label: level }, f => Input({ ...f, value: keyword, placeholder: '注文番号で検索' })),
      Button({ variant: 'primary' }, '検索'),
    ])}
  </div>`;
};

export default () => Stack({ gap: 4 }, LEVELS.map(Row));
