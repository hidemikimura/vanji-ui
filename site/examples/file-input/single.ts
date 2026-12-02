// title: 1 つだけ選ぶ（選び直すと置き換わる）
import { Field, FileInput, toast } from '@hidemikimura/vanji-ui';

const REASONS = { type: '形式が違います', size: '大きすぎます', count: '数が多すぎます', folder: 'フォルダーです' };

export default () =>
  Field({ label: '契約書', hint: 'PDF のみ・10 MB まで' }, f =>
    FileInput({
      ...f,
      name: 'contract',
      accept: '.pdf',
      maxSize: 10 * 1024 * 1024,
      onChange: files => files[0] && toast.info(`${files[0].name} を選びました`),
      onReject: (file, reason) => toast.danger(`${file.name} は追加できません（${REASONS[reason]}）`),
    }),
  );
