// title: ボタンと Ctrl+K（macOS は ⌘K）で開く
import { html, signal } from '@hidemikimura/vanji';
import { Button, CommandPalette, Icon, toast, type Command } from '@hidemikimura/vanji-ui';
import { cog6Tooth, home, magnifyingGlass, shoppingCart, userPlus, users } from '@hidemikimura/vanji-ui/icons';

const commands: Command[] = [
  { value: 'home', label: 'ダッシュボード', keywords: 'だっしゅぼーど ホーム', group: 'ページ', icon: Icon({ icon: home, size: 'sm' }), href: '/' },
  { value: 'orders', label: '注文の一覧', keywords: 'ちゅうもん 受注', group: 'ページ', icon: Icon({ icon: shoppingCart, size: 'sm' }), href: '/orders' },
  { value: 'customers', label: '顧客の一覧', keywords: 'こきゃく', group: 'ページ', icon: Icon({ icon: users, size: 'sm' }), href: '/customers' },
  { value: 'settings', label: '設定', keywords: 'せってい', group: 'ページ', icon: Icon({ icon: cog6Tooth, size: 'sm' }), href: '/settings' },
  { value: 'new-customer', label: '顧客を登録', keywords: 'こきゃく とうろく 新規', group: '操作', icon: Icon({ icon: userPlus, size: 'sm' }), shortcut: 'N' },
  { value: 'export', label: '注文を CSV で書き出し', keywords: 'ちゅうもん かきだし', group: '操作', disabled: true },
];

export default () => {
  const open = signal(false);
  return html`<div>
    ${Button({ prefix: Icon({ icon: magnifyingGlass, size: 'sm' }), onClick: () => open.set(true) }, '検索（Ctrl+K）')}
    ${CommandPalette({
      open,
      commands,
      hotkey: 'mod+k',
      onSelect: (_value, command) => {
        if (!command.href) toast.success(`「${command.label}」を実行しました`);
      },
      // ルーターを使うときは router.navigate などを渡す。ここでは移動せずに知らせる
      navigate: href => toast(`${href} へ移動します`),
    })}
  </div>`;
};
