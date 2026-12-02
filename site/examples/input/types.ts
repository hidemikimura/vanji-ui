// title: 種類（type）と自動入力（autocomplete）
import { Field, Grid, Input } from '@hidemikimura/vanji-ui';

export default () =>
  Grid({ minColumnWidth: '14rem', gap: 4 }, [
    Field({ label: 'メールアドレス' }, f => Input({ ...f, type: 'email', autocomplete: 'email' })),
    Field({ label: 'パスワード' }, f => Input({ ...f, type: 'password', autocomplete: 'new-password', minlength: 8 })),
    Field({ label: '電話番号' }, f => Input({ ...f, type: 'tel', autocomplete: 'tel', placeholder: '03-1234-5678' })),
    Field({ label: 'Web サイト' }, f => Input({ ...f, type: 'url', placeholder: 'https://' })),
    Field({ label: '在庫数' }, f => Input({ ...f, type: 'number', min: 0, step: 1, value: '120' })),
    Field({ label: '郵便番号' }, f => Input({ ...f, autocomplete: 'postal-code', inputmode: 'numeric', pattern: '\\d{3}-?\\d{4}', placeholder: '100-0001' })),
  ]);
