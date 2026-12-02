import { html, signal } from '@hidemikimura/vanji';
import { Alert, Button, Card, Checkbox, Field, Input, Stack } from '@hidemikimura/vanji-ui';

/** 枠なしの画面（ヘッダー・サイドバーを隠す） */
export function loginPage(navigate: (href: string) => void) {
  const failed = signal(true);
  return html`<div class="login">${Card({ header: html`<strong>vanji 管理画面にログイン</strong>` }, Stack({ gap: 4 }, [
    html`<div ?hidden=${!failed()}>${Alert({ variant: 'danger' }, 'メールアドレスかパスワードが違います。')}</div>`,
    Field({ label: 'メールアドレス' }, f => Input({ ...f, type: 'email', value: 'yamada@example.com', autocomplete: 'username' })),
    Field({ label: 'パスワード' }, f => Input({ ...f, type: 'password', invalid: failed, autocomplete: 'current-password' })),
    Checkbox({}, 'ログインしたままにする'),
    Button({ variant: 'primary', block: true, onClick: () => (failed.set(false), navigate('/')) }, 'ログイン'),
    html`<a href="/" class="muted">画面の例に戻る</a>`,
  ]))}</div>`;
}
