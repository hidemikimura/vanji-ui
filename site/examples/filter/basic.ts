// title: 条件を組み立てて、条件データを受け取る
import { computed, html } from '@hidemikimura/vanji';
import { createFilter, describeFilter, encodeFilter, FilterBuilder, resolveFilter, type FilterField } from '@hidemikimura/vanji-ui/filter';

const FIELDS: FilterField[] = [
  { id: 'name', label: '名前', type: 'text' },
  { id: 'score', label: '評価', type: 'number', min: 0, max: 100 },
  { id: 'appliedAt', label: '応募日', type: 'date' },
  { id: 'status', label: 'ステータス', type: 'select', options: [{ value: 'new', label: '未対応' }, { value: 'interview', label: '面接' }] },
  { id: 'tags', label: 'タグ', type: 'multiselect', options: [{ value: 'engineer', label: 'エンジニア' }, { value: 'sales', label: '営業' }] },
];

export default () => {
  const filter = createFilter({
    fields: FIELDS,
    initial: {
      version: 1,
      root: { match: 'all', items: [{ field: 'appliedAt', op: 'during', value: 'thisMonth' }, { match: 'any', items: [{ field: 'status', op: 'is', value: 'new' }, { field: 'score', op: 'gte', value: 80 }] }] },
    },
  });
  // 検索に送る直前に、相対的な日付を、業務で使う地域の日付に直す
  const request = computed(() => resolveFilter(filter.applied(), { now: new Date(), timeZone: 'Asia/Tokyo' }));
  return html`<div>
    ${FilterBuilder({ filter })}
    <p>検索中の条件: ${describeFilter(filter.applied(), filter.config)}</p>
    <p>URL に入れる文字: <code style="overflow-wrap: anywhere">${encodeFilter(filter.applied())}</code></p>
    <pre style="overflow: auto">${JSON.stringify(request(), null, 2)}</pre>
  </div>`;
};
