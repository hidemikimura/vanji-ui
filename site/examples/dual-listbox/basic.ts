// title: 一覧に出す列を選ぶ
import { html, signal } from '@hidemikimura/vanji';
import { DualListbox, Field, Stack } from '@hidemikimura/vanji-ui';

const COLUMNS = [
  { value: 'code', label: '注文番号', keywords: 'ちゅうもんばんごう' },
  { value: 'date', label: '注文日', keywords: 'ちゅうもんび' },
  { value: 'customer', label: '顧客名', keywords: 'こきゃくめい' },
  { value: 'email', label: 'メールアドレス', keywords: 'めーる email' },
  { value: 'amount', label: '金額', keywords: 'きんがく' },
  { value: 'tax', label: '消費税', keywords: 'しょうひぜい' },
  { value: 'status', label: '状態', keywords: 'じょうたい' },
  { value: 'staff', label: '担当者', keywords: 'たんとうしゃ' },
  { value: 'id', label: '内部 ID（変えられません）', disabled: true },
];

export default () => {
  const shown = signal<readonly string[]>(['code', 'customer', 'amount']);
  return Stack({ gap: 3 }, [
    Field({ label: '一覧に出す列' }, f => DualListbox({ ...f, options: COLUMNS, values: shown, availableLabel: '出さない列', selectedLabel: '出す列', moveAll: true })),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${shown().join(', ') || '（なし）'}</p>`,
  ]);
};
