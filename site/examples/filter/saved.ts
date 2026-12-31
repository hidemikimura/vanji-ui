// title: 名前を付けて保存する
import { html } from '@hidemikimura/vanji';
import { createFilter, createSavedFilters, describeFilter, FilterBuilder, SavedFilterBar, type FilterField, type SavedFilter, type SavedFilterStore } from '@hidemikimura/vanji-ui/filter';

const FIELDS: FilterField[] = [
  { id: 'name', label: '名前', type: 'text' },
  { id: 'owner', label: '担当者', type: 'select', options: [{ value: '@me', label: '自分' }, { value: 'u2', label: '鈴木 一郎' }] },
];

/** 保存先。ここではメモリーに持つ。本物では fetch で書き、だれが見られるかはサーバーが決める。 */
const createStore = (): SavedFilterStore => {
  let items: readonly SavedFilter[] = [
    { id: '1', name: '自分の担当', data: { version: 1, root: { match: 'all', items: [{ field: 'owner', op: 'is', value: '@me' }] } } },
    // 項目が無くなった古い条件。読み込んでも検索せず、使える条件だけを編集欄に出す
    { id: '2', name: '古い条件', data: { version: 1, root: { match: 'all', items: [{ field: 'department', op: 'is', value: 'hr' }, { field: 'name', op: 'contains', value: '山田' }] } } },
  ];
  return {
    list: async () => items,
    save: async input => {
      const saved = { id: crypto.randomUUID(), ...input };
      items = [...items, saved];
      return saved;
    },
    remove: async id => {
      items = items.filter(item => item.id !== id);
    },
  };
};

export default () => {
  const filter = createFilter({ fields: FIELDS });
  const saved = createSavedFilters(filter, createStore());
  return html`<div>
    ${SavedFilterBar({ saved })}
    ${FilterBuilder({ filter })}
    <p>検索中の条件: ${describeFilter(filter.applied(), filter.config)}</p>
  </div>`;
};
