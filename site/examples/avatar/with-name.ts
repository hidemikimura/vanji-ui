// title: 名前と並べる（アバターは decorative にする）
import { html } from '@hidemikimura/vanji';
import { Avatar, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ direction: 'horizontal', gap: 2, align: 'center' }, [Avatar({ name: '佐藤 花子', size: 'sm', decorative: true }), html`<span>佐藤 花子</span>`]);
