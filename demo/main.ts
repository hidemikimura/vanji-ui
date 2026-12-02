import './demo.css';
import { computed, html, mount, signal } from '@hidemikimura/vanji';
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  Dialog,
  Field,
  Grid,
  Icon,
  Input,
  RadioGroup,
  Select,
  Spinner,
  Stack,
  Switch,
  Table,
  Tabs,
  Textarea,
  Tooltip,
  en,
  ja,
  setLocale,
  sortRows,
  toast,
  type SortState,
  type TableColumn,
} from '../src/index';
import { magnifyingGlass, pencilSquare, plus, trash } from '../src/icons/index';

type Order = { id: number; customer: string; status: '発送済み' | '処理中' | '保留'; total: number };

const orders = signal<Order[]>([
  { id: 1001, customer: '山田 太郎', status: '発送済み', total: 12800 },
  { id: 1002, customer: '佐藤 花子', status: '処理中', total: 4300 },
  { id: 1003, customer: '鈴木 一郎', status: '保留', total: 99800 },
  { id: 1004, customer: '高橋 美咲', status: '処理中', total: 2200 },
]);
const sort = signal<SortState | null>(null);
const query = signal('');
const selected = signal<readonly (string | number)[]>([]);
const visible = computed(() => sortRows(orders().filter(o => o.customer.includes(query())), sort()));
const STATUS = { 発送済み: 'success', 処理中: 'info', 保留: 'warning' } as const;

const columns: TableColumn<Order>[] = [
  { key: 'id', header: '注文番号', sortable: true, width: '7rem' },
  { key: 'customer', header: '顧客', sortable: true, rowHeader: true },
  { key: 'status', header: '状態', cell: o => Badge({ variant: STATUS[o.status], dot: true }, o.status) },
  { key: 'total', header: '金額', sortable: true, align: 'end', cell: o => `¥${o.total.toLocaleString()}` },
];

const dark = signal(false);
const english = signal(false);
const toggleDark = (on: boolean) => {
  dark.set(on);
  document.documentElement.dataset.vjTheme = on ? 'dark' : 'light';
};

const deleteOpen = signal(false);
const deleting = signal(false);
const removeSelected = () => {
  deleting.set(true);
  setTimeout(() => {
    const ids = new Set(selected());
    orders.update(list => list.filter(o => !ids.has(o.id)));
    toast.success(`${ids.size} 件の注文を削除しました`, { action: { label: '元に戻す', onClick: () => toast.info('戻す処理はデモでは省略しています') } });
    selected.set([]);
    deleting.set(false);
    deleteOpen.set(false);
  }, 600);
};

const name = signal('');
const email = signal('');
const role = signal('');
const plan = signal<string | undefined>('standard');
const notes = signal('');
const agree = signal(false);
const notify = signal(true);
const submitted = signal(false);
const nameError = computed(() => (submitted() && !name().trim() ? '名前を入力してください' : ''));
const emailError = computed(() => (submitted() && !/^\S+@\S+\.\S+$/.test(email()) ? 'メールアドレスの形式で入力してください' : ''));
const submit = (event: Event) => {
  event.preventDefault();
  submitted.set(true);
  if (nameError() || emailError()) {
    toast.warning('入力内容を確認してください');
    return;
  }
  toast.success('ユーザーを招待しました', { heading: name() });
};

const Header = () => html`<header class="sticky top-0 z-20 border-b border-line-divider bg-surface/90 backdrop-blur">
  <div class="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
    <strong class="text-base">vanji-ui</strong>
    ${Badge({ variant: 'primary', size: 'sm' }, 'v0.1')}
    <span class="flex-1"></span>
    ${Switch({ checked: english, onChange: on => setLocale(on ? en : ja) }, 'English')}
    ${Switch({ checked: dark, onChange: toggleDark }, 'ダーク')}
  </div>
</header>`;

const OrdersCard = () =>
  Card(
    {
      header: html`<div class="flex flex-wrap items-center gap-3">
        <h2 class="text-base font-semibold">注文</h2>
        ${Badge({}, () => `${visible().length} 件`)}
        <span class="flex-1"></span>
        <div class="w-56">${Input({ value: query, placeholder: '顧客で絞り込み', size: 'sm', label: '顧客で絞り込み', prefix: Icon({ icon: magnifyingGlass, size: 'sm' }) })}</div>
        ${Button({ variant: 'danger', size: 'sm', disabled: () => selected().length === 0, onClick: () => deleteOpen.set(true), prefix: Icon({ icon: trash, size: 'sm' }) }, '削除')}
        ${Button({ variant: 'primary', size: 'sm', prefix: Icon({ icon: plus, size: 'sm' }), onClick: () => toast.info('新規作成はデモでは省略しています') }, '新規')}
      </div>`,
    },
    Table({ columns, rows: visible, sort, selectable: true, selected, label: '注文', striped: true, onRowClick: o => toast(`${o.customer} さんの注文 #${o.id}`) }),
  );

const InviteForm = () => html`<form @submit=${submit} novalidate>
  ${Stack({ gap: 4 }, [
    Grid({ minColumnWidth: '14rem' }, [
      Field({ label: '名前', required: true, error: nameError }, f => Input({ ...f, value: name, autocomplete: 'name' })),
      Field({ label: 'メールアドレス', required: true, error: emailError, hint: '招待メールが届きます' }, f => Input({ ...f, type: 'email', value: email })),
    ]),
    Field({ label: '役割' }, f => Select({ ...f, value: role, placeholder: true, options: [{ value: 'admin', label: '管理者' }, { value: 'editor', label: '編集者' }, { value: 'viewer', label: '閲覧者' }] })),
    Field({ label: 'プラン' }, f =>
      RadioGroup({ ...f, value: plan, orientation: 'horizontal', options: [{ value: 'free', label: '無料' }, { value: 'standard', label: 'スタンダード', description: '月 1,000 円' }, { value: 'pro', label: 'プロ', description: '月 3,000 円' }] }),
    ),
    Field({ label: 'メモ' }, f => Textarea({ ...f, value: notes, autosize: true, placeholder: '任意' })),
    Switch({ checked: notify }, '招待の結果をメールで受け取る'),
    Checkbox({ checked: agree }, '利用規約に同意する'),
    html`<div class="flex justify-end gap-2">${Button({ type: 'reset', variant: 'ghost', onClick: () => submitted.set(false) }, 'クリア')}${Button({ type: 'submit', variant: 'primary', disabled: () => !agree() }, '招待する')}</div>`,
  ])}
</form>`;

const Showcase = () =>
  Stack({ gap: 4 }, [
    Alert({ variant: 'warning', title: 'メンテナンスのお知らせ', dismissible: true, actions: Button({ size: 'sm' }, '詳細') }, '12 月 10 日 2:00〜4:00 は管理画面を利用できません。'),
    Grid({ minColumnWidth: '16rem' }, [
      Card({ header: html`<h3 class="font-semibold">ボタン</h3>` }, Stack({ direction: 'horizontal', gap: 2, wrap: true, align: 'center' }, [
        Button({ variant: 'primary' }, '保存'),
        Button({}, 'キャンセル'),
        Button({ variant: 'danger' }, '削除'),
        Button({ variant: 'ghost' }, '戻る'),
        Button({ loading: true }, '送信中'),
        Tooltip({ text: '編集する' }, Button({ iconOnly: true, label: '編集', variant: 'ghost' }, Icon({ icon: pencilSquare }))),
      ])),
      Card({ header: html`<h3 class="font-semibold">バッジとスピナー</h3>` }, Stack({ gap: 3 }, [
        Stack({ direction: 'horizontal', gap: 2, wrap: true }, [Badge({}, '下書き'), Badge({ variant: 'primary' }, '新着'), Badge({ variant: 'success', dot: true }, '公開中'), Badge({ variant: 'danger' }, '停止')]),
        Stack({ direction: 'horizontal', gap: 3, align: 'center' }, [Spinner({ size: 'sm' }), Spinner({ variant: 'primary' }), Spinner({ size: 'lg', variant: 'primary' })]),
      ])),
    ]),
  ]);

const App = () => html`<div class="min-h-dvh">
  ${Header()}
  <main class="mx-auto max-w-6xl px-4 py-6">
    <div class="mb-6">
      <h1 class="text-2xl font-bold tracking-tight">管理画面のデモ</h1>
      <p class="mt-1 text-sm text-fg-muted">jimble-ui のデザインを vanji で組み立てた UI コンポーネント</p>
    </div>
    ${Tabs({
      label: 'デモ',
      items: [
        { value: 'orders', label: '注文', panel: OrdersCard() },
        { value: 'invite', label: 'ユーザー招待', panel: Card({}, InviteForm()) },
        { value: 'components', label: '部品一覧', panel: Showcase() },
      ],
    })}
  </main>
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
</div>`;

mount(App, document.getElementById('app')!);
