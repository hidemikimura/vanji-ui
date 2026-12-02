// title: 縦に並べる・横に並べる（gap は 4px の何倍か）
import { Button, Field, Input, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ gap: 4 }, [
    Field({ label: '店舗の名前' }, f => Input({ ...f, value: '渋谷店' })),
    Field({ label: '電話番号' }, f => Input({ ...f, type: 'tel', value: '03-1234-5678' })),
    Stack({ direction: 'horizontal', gap: 2 }, [Button({ variant: 'primary' }, '保存'), Button({}, 'キャンセル')]),
  ]);
