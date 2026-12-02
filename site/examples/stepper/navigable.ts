// title: 済の段階を押して戻る（navigable。value はアプリが変える）
import { signal } from '@hidemikimura/vanji';
import { Stepper } from '@hidemikimura/vanji-ui';

export default () => {
  const step = signal('date');
  return Stepper({
    label: '予約の登録（戻れる）',
    navigable: true,
    value: step,
    onChange: value => step.set(value),
    steps: [
      { value: 'shop', label: '店舗' },
      { value: 'plan', label: 'プラン' },
      { value: 'date', label: '日時' },
      { value: 'confirm', label: '確認' },
    ],
  });
};
