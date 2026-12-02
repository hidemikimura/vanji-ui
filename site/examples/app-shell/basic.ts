// title: ヘッダー・サイドバー・本文
// frame: 420
import { html, signal } from '@hidemikimura/vanji';
import { AppShell, Badge, Card, Icon, PageHeader, SidebarNav } from '@hidemikimura/vanji-ui';
import { cog6Tooth, home, queueList, users } from '@hidemikimura/vanji-ui/icons';

export default () => {
  const collapsed = signal(false);
  return AppShell(
    {
      header: html`<strong>管理画面</strong>`,
      sidebarCollapsible: true,
      sidebarCollapsed: collapsed,
      sidebar: ({ compact }) =>
        SidebarNav({
          compact,
          current: '#orders',
          items: [
            { label: 'ダッシュボード', href: '#home', icon: Icon({ icon: home }) },
            { label: '注文', href: '#orders', icon: Icon({ icon: queueList }) },
            { label: '顧客', href: '#customers', icon: Icon({ icon: users }) },
            { label: '設定', icon: Icon({ icon: cog6Tooth }), items: [{ label: 'プロフィール', href: '#profile' }, { label: 'チーム', href: '#team' }] },
          ],
        }),
    },
    html`<div>
      ${PageHeader({ heading: '注文', description: 'ヘッダー左のボタンで、サイドバーを細くできます', actions: Badge({ variant: 'primary' }, () => (collapsed() ? '細い表示' : '広い表示')) })}
      ${Card({}, '本文がここに入ります。')}
    </div>`,
  );
};
