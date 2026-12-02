import { computed, html, signal } from '@hidemikimura/vanji';
import { Badge, Breadcrumb, Button, Card, Dialog, Drawer, Field, Icon, Input, PageHeader, Pagination, Popover, RadioGroup, Select, Stack, Table, sortRows, toast, type SortState, type TableColumn } from '../../src/index';
import { funnel, magnifyingGlass, plus, trash } from '../../src/icons/index';

type Order = { id: number; customer: string; status: '発送済み' | '処理中' | '保留'; total: number };
const STATUS = { 発送済み: 'success', 処理中: 'info', 保留: 'warning' } as const;
const NAMES = ['山田 太郎', '佐藤 花子', '鈴木 一郎', '高橋 美咲', '田中 健', '伊藤 さくら', '渡辺 翔', '中村 結衣'];
const PAGE_SIZE = 8;

export const orders = signal<Order[]>(
  Array.from({ length: 37 }, (_, i) => ({ id: 1001 + i, customer: NAMES[i % NAMES.length], status: (['発送済み', '処理中', '保留'] as const)[i % 3], total: ((i * 7919) % 90000) + 1200 })),
);

const BIG = Array.from({ length: 10_000 }, (_, i) => ({ id: i + 1, customer: NAMES[i % NAMES.length], status: (['発送済み', '処理中', '保留'] as const)[i % 3], total: ((i * 7919) % 90000) + 1200 }));

/** 1 万行を仮想スクロールで出す（描くのは見えている行とその前後だけ）。 */
function BigTable() {
  const sort = signal<SortState | null>(null);
  const selected = signal<readonly (string | number)[]>([]);
  const rows = computed(() => sortRows(BIG, sort()));
  const columns: TableColumn<(typeof BIG)[number]>[] = [
    { key: 'id', header: '注文番号', sortable: true, width: '8rem' },
    { key: 'customer', header: '顧客', sortable: true, rowHeader: true },
    { key: 'status', header: '状態', width: '9rem', cell: o => Badge({ variant: STATUS[o.status], dot: true, size: 'sm' }, o.status) },
    { key: 'total', header: '金額', sortable: true, align: 'end', width: '9rem', cell: o => `¥${o.total.toLocaleString()}` },
  ];
  return Card(
    { header: html`<div class="flex items-center gap-3"><h2 class="font-semibold">1 万行（仮想スクロール）</h2><span class="flex-1"></span>${Badge({ variant: 'primary' }, () => `${selected().length} 件を選択`)}</div>` },
    Table({ columns, rows, sort, selectable: true, selected, rowHeight: 40, striped: true, label: '1 万行の注文' }),
  );
}

export function OrdersPage() {
  const sort = signal<SortState | null>(null);
  const query = signal('');
  const status = signal('');
  const page = signal(1);
  const selected = signal<readonly (string | number)[]>([]);
  const filterOpen = signal(false);
  const deleteOpen = signal(false);
  const deleting = signal(false);
  const filtered = computed(() => sortRows(orders().filter(o => o.customer.includes(query()) && (!status() || o.status === status())), sort()));
  const visible = computed(() => filtered().slice((page() - 1) * PAGE_SIZE, page() * PAGE_SIZE));
  const columns: TableColumn<Order>[] = [
    { key: 'id', header: '注文番号', sortable: true, width: '7rem' },
    { key: 'customer', header: '顧客', sortable: true, rowHeader: true },
    { key: 'status', header: '状態', cell: o => Badge({ variant: STATUS[o.status], dot: true }, o.status) },
    { key: 'total', header: '金額', sortable: true, align: 'end', cell: o => `¥${o.total.toLocaleString()}` },
  ];
  const removeSelected = () => {
    deleting.set(true);
    setTimeout(() => {
      const ids = new Set(selected());
      orders.update(list => list.filter(o => !ids.has(o.id)));
      toast.success(`${ids.size} 件の注文を削除しました`);
      selected.set([]);
      deleting.set(false);
      deleteOpen.set(false);
    }, 600);
  };
  return html`<div class="flex flex-col gap-6">
    ${PageHeader({
      heading: '注文',
      description: '並べ替え・絞り込み・選択・削除・ページ送り',
      breadcrumb: Breadcrumb({ items: [{ label: 'ホーム', href: '/' }, { label: '注文' }] }),
      actions: [
        Popover(
          { trigger: Button({ prefix: Icon({ icon: funnel, size: 'sm' }) }, '状態'), heading: '状態で絞り込む' },
          RadioGroup({ value: status, onChange: () => page.set(1), options: [{ value: '', label: 'すべて' }, { value: '発送済み', label: '発送済み' }, { value: '処理中', label: '処理中' }, { value: '保留', label: '保留' }] }),
        ),
        Button({ onClick: () => filterOpen.set(true) }, '詳細条件'),
        Button({ variant: 'primary', prefix: Icon({ icon: plus, size: 'sm' }), onClick: () => toast.info('新規作成はデモでは省略しています') }, '新規'),
      ],
    })}
    ${Card(
      {
        header: html`<div class="flex flex-wrap items-center gap-3">
          ${Badge({}, () => `${filtered().length} 件`)}
          <span class="flex-1"></span>
          <div class="w-56">${Input({ value: query, onInput: () => page.set(1), placeholder: '顧客で絞り込み', size: 'sm', label: '顧客で絞り込み', prefix: Icon({ icon: magnifyingGlass, size: 'sm' }) })}</div>
          ${Button({ variant: 'danger', size: 'sm', disabled: () => selected().length === 0, onClick: () => deleteOpen.set(true), prefix: Icon({ icon: trash, size: 'sm' }) }, '削除')}
        </div>`,
        footer: Pagination({ page, total: () => filtered().length, pageSize: PAGE_SIZE }),
      },
      Table({ columns, rows: visible, sort, selectable: true, selected, label: '注文', striped: true }),
    )}
    ${BigTable()}
    ${Dialog(
      {
        open: deleteOpen,
        heading: '注文を削除しますか？',
        alert: true,
        onCloseRequest: () => !deleting(),
        footer: [Button({ disabled: deleting, onClick: () => deleteOpen.set(false) }, 'キャンセル'), Button({ variant: 'danger', loading: deleting, onClick: removeSelected }, '削除する')],
      },
      html`<p>選んだ ${selected().length} 件の注文を削除します。この操作は取り消せません。</p>`,
    )}
    ${Drawer(
      { open: filterOpen, heading: '詳細条件', footer: [Button({ onClick: () => filterOpen.set(false) }, '閉じる')] },
      Stack({ gap: 4 }, [
        Field({ label: '顧客名' }, f => Input({ ...f, value: query })),
        Field({ label: '状態' }, f => Select({ ...f, value: status, options: [{ value: '', label: 'すべて' }, { value: '発送済み', label: '発送済み' }, { value: '処理中', label: '処理中' }, { value: '保留', label: '保留' }] })),
      ]),
    )}
  </div>`;
}
