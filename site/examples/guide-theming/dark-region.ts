// title: 濃い色の領域に入力欄を置く
import { html, signal } from '@hidemikimura/vanji';
import { Button, Checkbox, Field, Grid, Input, Select, Stack } from '@hidemikimura/vanji-ui';

// 背景だけを自分で塗り、文字・枠・フォーカスの色は data-vj-scheme="dark" に任せる
const NAVY = 'padding: 1.25rem; border-radius: var(--vj-radius-card); background: #14213d';
const PLANS = [
  { value: 'team', label: 'チーム' },
  { value: 'enterprise', label: '企業' },
];

export default () => {
  const code = signal('');
  const plan = signal('team');
  const notify = signal(true);
  const codeError = () => (code() ? '' : '企業コードを入力してください。分からないときは、契約書の 1 ページ目にある 8 桁の番号を確かめてください。');
  return html`<section data-vj-scheme="dark" style=${NAVY} aria-label="契約の検索">
    ${Stack({ gap: 4 }, [
      Grid({ minColumnWidth: '14rem' }, [
        Field({ label: '企業コード', hint: '半角の数字 8 桁', required: true, error: codeError }, f => Input({ ...f, value: code, placeholder: '12345678' })),
        Field({ label: 'プラン' }, f => Select({ ...f, value: plan, options: PLANS })),
        Field({ label: '担当の部署（請求書の送付先と異なる場合のみ変更できます）' }, f => Input({ ...f, value: '営業部', disabled: true })),
      ]),
      Checkbox({ checked: notify }, '更新の 30 日前に知らせる'),
      Stack({ direction: 'horizontal', gap: 2 }, [Button({ variant: 'primary' }, '検索'), Button({}, '条件を保存')]),
    ])}
  </section>`;
};
