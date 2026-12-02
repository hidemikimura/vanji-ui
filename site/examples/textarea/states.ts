// title: 無効・読み取り専用・誤り
import { Field, Stack, Textarea } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ gap: 4 }, [
    Field({ label: '社内メモ' }, f => Textarea({ ...f, disabled: true, value: '承認待ちのため編集できません' })),
    Field({ label: '問い合わせの本文' }, f => Textarea({ ...f, readonly: true, value: '注文番号 A-1024 の配送先を変えたいです。' })),
    Field({ label: '却下の理由', required: true, error: '却下の理由を入力してください' }, f => Textarea({ ...f })),
  ]);
