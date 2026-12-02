// title: 種類（variant）
import { Button, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ direction: 'horizontal', gap: 2, wrap: true }, [
    Button({ variant: 'primary' }, '保存'),
    Button({}, 'キャンセル'),
    Button({ variant: 'danger' }, '削除'),
    Button({ variant: 'ghost' }, '戻る'),
  ]);
