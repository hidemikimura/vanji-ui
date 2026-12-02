import { computed, html, signal } from '@hidemikimura/vanji';
import { Badge, Button, Card, Icon, Input, PageHeader, Pagination, Select, sortRows, Stack, Table, Tabs, type SortState } from '@hidemikimura/vanji-ui';
import { magnifyingGlass, plus } from '@hidemikimura/vanji-ui/icons';
import { ORDERS, STATUS, yen, type Order, type OrderStatus } from '../data.ts';

const PAGE_SIZE = 10;

export function ordersPage() {
  const tab = signal<string | undefined>('all');
  const query = signal('');
  const status = signal('');
  const sort = signal<SortState | null>({ key: 'id', direction: 'descending' });
  const page = signal(1);
  const selected = signal<readonly (string | number)[]>([]);
  const filtered = computed(() =>
    sortRows(
      ORDERS.filter(o => (tab() === 'open' ? o.status === 'pending' || o.status === 'preparing' : true) && o.customer.includes(query()) && (!status() || o.status === status())),
      sort(),
    ),
  );
  const visible = computed(() => filtered().slice((page() - 1) * PAGE_SIZE, page() * PAGE_SIZE));
  const table = Card(
    {
      header: Stack({ direction: 'horizontal', gap: 3, wrap: true, align: 'center' }, [
        html`<div style="width: 14rem">${Input({ size: 'sm', value: query, onInput: () => page.set(1), placeholder: '顧客で絞り込み', label: '顧客で絞り込み', prefix: Icon({ icon: magnifyingGlass, size: 'sm' }) })}</div>`,
        html`<div style="width: 10rem">${Select({ size: 'sm', value: status, onChange: () => page.set(1), label: '状態', options: [{ value: '', label: 'すべての状態' }, ...Object.entries(STATUS).map(([value, s]) => ({ value, label: s.label }))] })}</div>`,
        Badge({}, () => `${selected().length} 件を選択`),
      ]),
      footer: Pagination({ page, total: () => filtered().length, pageSize: PAGE_SIZE }),
    },
    Table<Order>({
      label: '注文',
      rows: visible,
      sort,
      selectable: true,
      selected,
      striped: true,
      columns: [
        { key: 'id', header: '注文番号', sortable: true, width: '7rem', cell: o => html`<a href=${`/orders/${o.id}`}>#${o.id}</a>` },
        { key: 'customer', header: '顧客', sortable: true, rowHeader: true },
        { key: 'status', header: '状態', cell: o => Badge({ variant: STATUS[o.status as OrderStatus].variant, dot: true }, STATUS[o.status].label) },
        { key: 'date', header: '日付', sortable: true },
        { key: 'amount', header: '金額', sortable: true, align: 'end', cell: o => yen(o.amount) },
      ],
    }),
  );
  return html`<div class="page">
    ${PageHeader({ heading: '注文の一覧', description: 'タブ・絞り込み・並べ替え・選択・ページ送り', actions: Button({ variant: 'primary', prefix: Icon({ icon: plus, size: 'sm' }) }, '新規') })}
    ${Tabs({ label: '注文の種類', value: tab, onChange: () => page.set(1), items: [{ value: 'all', label: 'すべて', panel: table }, { value: 'open', label: '未処理', panel: html`<p class="muted">「すべて」のタブの表が、未処理だけに絞られます。</p>` }] })}
  </div>`;
}
