// title: 無効・読み取り専用・誤り
import { signal } from '@hidemikimura/vanji';
import { Field, Input, Stack, Switch } from '@hidemikimura/vanji-ui';

export default () => {
  const locked = signal(true);
  return Stack({ gap: 4 }, [
    Switch({ checked: locked }, '編集をロックする'),
    Field({ label: '担当者', hint: 'ロック中は変えられません' }, f => Input({ ...f, value: '山田 太郎', disabled: locked })),
    Field({ label: '顧客 ID', hint: '読み取り専用（選択・コピーはできます）' }, f => Input({ ...f, value: 'C-00125', readonly: true })),
    Field({ label: '請求先の部署', error: '部署名を入力してください' }, f => Input({ ...f })),
  ]);
};
