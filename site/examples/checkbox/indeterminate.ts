// title: すべて選ぶ（indeterminate）
import { computed, each, html, signal } from '@hidemikimura/vanji';
import { Checkbox, Stack } from '@hidemikimura/vanji-ui';

const COLUMNS = [
  { id: 'code', label: '注文番号' },
  { id: 'customer', label: '顧客名' },
  { id: 'amount', label: '金額' },
  { id: 'date', label: '注文日' },
];

export default () => {
  const shown = signal<readonly string[]>(['code', 'customer']);
  const all = computed(() => shown().length === COLUMNS.length);
  const some = computed(() => shown().length > 0 && !all());
  const toggle = (id: string, on: boolean) => shown.update(list => (on ? [...list, id] : list.filter(v => v !== id)));
  return Stack({ gap: 2 }, [
    // getter を渡すと、表示は追従し、操作の結果は onChange で受け取る
    Checkbox({ checked: all, indeterminate: some, onChange: on => shown.set(on ? COLUMNS.map(c => c.id) : []) }, '表示する列（すべて）'),
    html`<div style="display: flex; flex-direction: column; gap: 0.5rem; padding-inline-start: 1.5rem">
      ${each(COLUMNS, c => Checkbox({ checked: () => shown().includes(c.id), onChange: on => toggle(c.id, on) }, c.label), { key: 'id' })}
    </div>`,
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${shown().join(', ') || '（なし）'}</p>`,
  ]);
};
