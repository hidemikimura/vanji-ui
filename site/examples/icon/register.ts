// title: 名前で使う（registerIcons）・独自のアイコン
import { Icon, Stack, registerIcons } from '@hidemikimura/vanji-ui';
import { home, users, type IconDef } from '@hidemikimura/vanji-ui/icons';

// 独自のアイコン（body は信頼できる固定の SVG の断片だけ）
const logo: IconDef = { name: 'my-logo', viewBox: '0 0 20 20', fill: 'currentColor', body: '<circle cx="10" cy="10" r="8" />' };

// アプリの起動時に 1 回呼ぶ
registerIcons([home, users, logo]);

export default () =>
  Stack({ direction: 'horizontal', gap: 3, align: 'center' }, [
    Icon({ name: 'home', size: 'lg' }),
    Icon({ name: 'users', size: 'lg' }),
    Icon({ name: 'my-logo', size: 'lg', label: '会社のロゴ' }),
  ]);
