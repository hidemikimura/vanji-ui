// title: 上限と並べ替え（maxItems・reorderable）
import { html, signal } from '@hidemikimura/vanji';
import { DualListbox, Field, Stack } from '@hidemikimura/vanji-ui';

const MENUS = [
  { value: 'dashboard', label: 'ダッシュボード' },
  { value: 'orders', label: '注文' },
  { value: 'customers', label: '顧客' },
  { value: 'products', label: '商品' },
  { value: 'inventory', label: '在庫' },
  { value: 'reports', label: 'レポート' },
  { value: 'settings', label: '設定' },
];

export default () => {
  const pinned = signal<readonly string[]>(['orders', 'dashboard']);
  return Stack({ gap: 3 }, [
    Field({ label: 'よく使うメニュー', hint: '4 つまで。右の一覧の順に、サイドバーの上に出ます' }, f =>
      DualListbox({ ...f, options: MENUS, values: pinned, maxItems: 4, reorderable: true, availableLabel: 'メニュー', selectedLabel: 'よく使う' }),
    ),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${pinned().join(' → ') || '（なし）'}</p>`,
  ]);
};
