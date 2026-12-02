// title: App Shell のヘッダーの上に置く（banner）
// frame: 360
import { html } from '@hidemikimura/vanji';
import { AppShell, Banner, Button, Card, Icon, PageHeader, SidebarNav } from '@hidemikimura/vanji-ui';
import { home, queueList } from '@hidemikimura/vanji-ui/icons';

export default () =>
  AppShell(
    {
      banner: Banner(
        { variant: 'warning', dismissible: true, actions: Button({ size: 'sm' }, '詳しく') },
        '今夜 22 時から、保守のため止まります。',
      ),
      header: html`<strong>管理画面</strong>`,
      sidebar: SidebarNav({
        current: '#home',
        items: [
          { label: 'ダッシュボード', href: '#home', icon: Icon({ icon: home }) },
          { label: '注文', href: '#orders', icon: Icon({ icon: queueList }) },
        ],
      }),
    },
    html`<div>
      ${PageHeader({ heading: 'ダッシュボード' })}
      ${Card({}, 'スクロールすると、バナーは流れて消え、ヘッダーは上に残ります。')}
      <div style="height: 600px"></div>
    </div>`,
  );
