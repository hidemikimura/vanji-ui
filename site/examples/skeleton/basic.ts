// title: 読み込み中のカード（包む要素に aria-busy、読み込み中は Spinner で伝える）
import { html, signal } from '@hidemikimura/vanji';
import { Avatar, Button, Card, Skeleton, Spinner, Stack } from '@hidemikimura/vanji-ui';

const LOAD_MS = 1500;

const placeholder = () =>
  html`<div>
    ${Stack({ direction: 'horizontal', gap: 3, align: 'center' }, [Skeleton({ variant: 'circle' }), Skeleton({ width: '10rem' })])}
    <div style="margin-top: 1rem">${Skeleton({ lines: 3 })}</div>
  </div>`;

const profile = () =>
  html`<div>
    ${Stack({ direction: 'horizontal', gap: 3, align: 'center' }, [Avatar({ name: '佐藤 花子', size: 'lg', decorative: true }), html`<strong>佐藤 花子</strong>`])}
    <p style="margin: 1rem 0 0">営業部 第二課。関東の法人のお客様を担当し、問い合わせの一次対応と見積もりの作成を受け持ちます。</p>
  </div>`;

export default () => {
  const loading = signal(true);
  const reload = () => {
    loading.set(true);
    setTimeout(() => loading.set(false), LOAD_MS);
  };
  reload();
  return Stack({ gap: 3 }, [
    html`<div aria-busy=${loading() ? 'true' : 'false'}>
      ${Card(
        { header: () => (loading() ? Spinner({ size: 'sm', label: 'プロフィールを読み込み中' }) : html`<strong>プロフィール</strong>`) },
        () => (loading() ? placeholder() : profile()),
      )}
    </div>`,
    html`<div>${Button({ size: 'sm', disabled: loading, onClick: reload }, '読み込み直す')}</div>`,
  ]);
};
