// title: 内容に合わせて高さを変える（autosize）
import { Field, Textarea } from '@hidemikimura/vanji-ui';

export default () =>
  Field({ label: '対応の記録', hint: '改行すると、欄が伸びます' }, f =>
    Textarea({ ...f, autosize: true, rows: 2, value: '10/1 電話で問い合わせ。\n10/2 交換品を発送。' }),
  );
