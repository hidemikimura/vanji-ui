// title: 基本（前へ・次へはアプリが value を変える）
import { html, signal } from '@hidemikimura/vanji';
import { Button, Stack, Stepper } from '@hidemikimura/vanji-ui';

const STEPS = [
  { value: 'shop', label: '店舗', description: '渋谷店' },
  { value: 'plan', label: 'プラン', description: 'カット＋カラー' },
  { value: 'date', label: '日時' },
  { value: 'confirm', label: '確認' },
];

export default () => {
  const step = signal('plan');
  const index = () => STEPS.findIndex(s => s.value === step());
  const move = (delta: number) => step.set(STEPS[index() + delta]!.value);
  return Stack({ gap: 6 }, [
    Stepper({ label: '予約の登録', steps: STEPS, value: step }),
    html`<div>
      ${Stack({ direction: 'horizontal', gap: 2 }, [
        Button({ disabled: () => index() === 0, onClick: () => move(-1) }, '前へ'),
        Button({ variant: 'primary', disabled: () => index() === STEPS.length - 1, onClick: () => move(1) }, '次へ'),
      ])}
    </div>`,
  ]);
};
