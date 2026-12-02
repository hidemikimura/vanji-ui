// title: アイコン（prefix / suffix / iconOnly）
import { Button, Icon, Stack } from '@hidemikimura/vanji-ui';
import { arrowRight, pencilSquare, plus, trash } from '@hidemikimura/vanji-ui/icons';

export default () =>
  Stack({ direction: 'horizontal', gap: 2, wrap: true, align: 'center' }, [
    Button({ variant: 'primary', prefix: Icon({ icon: plus, size: 'sm' }) }, '新規'),
    Button({ suffix: Icon({ icon: arrowRight, size: 'sm' }) }, '次へ'),
    Button({ iconOnly: true, label: '編集', variant: 'ghost' }, Icon({ icon: pencilSquare })),
    Button({ iconOnly: true, label: '削除', variant: 'danger' }, Icon({ icon: trash })),
  ]);
