// title: 無効・処理中（シグナルで切り替える）
import { signal } from '@hidemikimura/vanji';
import { Button, Stack } from '@hidemikimura/vanji-ui';

export default () => {
  const saving = signal(false);
  const save = () => {
    saving.set(true);
    setTimeout(() => saving.set(false), 1500);
  };
  return Stack({ direction: 'horizontal', gap: 2, wrap: true }, [
    Button({ variant: 'primary', loading: saving, onClick: save }, '保存（押すと 1.5 秒 処理中）'),
    Button({ disabled: true }, '無効'),
    Button({ variant: 'primary', disabled: true }, '無効'),
  ]);
};
