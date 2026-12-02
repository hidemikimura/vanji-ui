// title: リンクとして使う（href）
import { Button, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ direction: 'horizontal', gap: 2, wrap: true }, [
    Button({ href: '#', variant: 'primary' }, '一覧へ'),
    Button({ href: 'https://github.com/hidemikimura/vanji-ui', target: '_blank' }, 'GitHub（別のタブ）'),
    Button({ href: '#', disabled: true }, '無効のリンク'),
  ]);
