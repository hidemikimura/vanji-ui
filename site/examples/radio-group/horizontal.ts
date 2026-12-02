// title: 横に並べる（orientation）
import { signal } from '@hidemikimura/vanji';
import { Field, RadioGroup } from '@hidemikimura/vanji-ui';

export default () => {
  const payment = signal<string | undefined>(undefined);
  return Field({ label: '支払い方法', required: true }, f =>
    RadioGroup({
      ...f,
      value: payment,
      orientation: 'horizontal',
      options: [
        { value: 'card', label: 'クレジットカード' },
        { value: 'bank', label: '銀行振込' },
        { value: 'invoice', label: '請求書払い' },
      ],
    }),
  );
};
