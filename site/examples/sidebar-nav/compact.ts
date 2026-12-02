// title: アイコンだけの細い表示（compact）
import { html, signal } from '@hidemikimura/vanji';
import { Icon, SidebarNav, Stack, Switch } from '@hidemikimura/vanji-ui';
import { cog6Tooth, home, queueList, users } from '@hidemikimura/vanji-ui/icons';

export default () => {
  const compact = signal(true);
  return Stack({ gap: 4 }, [
    Switch({ checked: compact }, '細い表示'),
    html`<div style=${`width: ${compact() ? '3.25rem' : '16rem'}`}>
      ${SidebarNav({
        compact,
        current: '#orders',
        items: [
          { label: 'ダッシュボード', href: '#home', icon: Icon({ icon: home }) },
          { label: '注文', href: '#orders', icon: Icon({ icon: queueList }) },
          { label: '顧客', href: '#customers', icon: Icon({ icon: users }) },
          { label: '請求', href: '#billing' },
          { label: '設定', href: '#settings', icon: Icon({ icon: cog6Tooth }) },
        ],
      })}
    </div>`,
  ]);
};
