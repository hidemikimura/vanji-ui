// title: リンクと、折りたためるまとまり（current で現在のページ）
import { html, signal } from '@hidemikimura/vanji';
import { Icon, SidebarNav } from '@hidemikimura/vanji-ui';
import { chartBar, cog6Tooth, home, queueList, users } from '@hidemikimura/vanji-ui/icons';

export default () => {
  // ふつうは location.pathname やルーターから渡す。ここでは押したリンクを current にする
  const current = signal('#orders');
  const onClick = (e: MouseEvent) => {
    const link = (e.target as Element).closest('a');
    if (!link) return;
    e.preventDefault();
    current.set(link.getAttribute('href') ?? '');
  };
  return html`<div style="max-width: 16rem" @click=${onClick}>
    ${SidebarNav({
      current,
      items: [
        { label: 'ダッシュボード', href: '#home', icon: Icon({ icon: home }) },
        { label: '注文', href: '#orders', icon: Icon({ icon: queueList }) },
        { label: '顧客', href: '#customers', icon: Icon({ icon: users }) },
        {
          label: 'レポート',
          icon: Icon({ icon: chartBar }),
          items: [
            { label: '売上', href: '#sales' },
            { label: '在庫', href: '#stock' },
          ],
        },
        {
          label: '設定',
          icon: Icon({ icon: cog6Tooth }),
          items: [
            { label: 'プロフィール', href: '#profile' },
            { label: 'チーム', href: '#team' },
          ],
        },
      ],
    })}
  </div>`;
};
