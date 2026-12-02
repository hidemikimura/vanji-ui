// title: サーバーで探す（load）
import { html, signal } from '@hidemikimura/vanji';
import { Button, CommandPalette, toast, type Command } from '@hidemikimura/vanji-ui';

const CUSTOMERS = ['山田 太郎', '山本 さくら', '佐藤 花子', '鈴木 一郎', '高橋 美咲', '田中 健', '中村 翔'];

// サーバーへの問い合わせの代わり（abort されたら結果を捨てる）
const search = (query: string, signal: AbortSignal) =>
  new Promise<Command[]>((resolve, reject) => {
    const timer = setTimeout(
      () => resolve(CUSTOMERS.filter(name => name.includes(query)).map((name, i) => ({ value: `c${i}`, label: name, group: '顧客', href: `/customers/c${i}` }))),
      400,
    );
    signal.addEventListener('abort', () => (clearTimeout(timer), reject(signal.reason)));
  });

export default () => {
  const open = signal(false);
  return html`<div>
    ${Button({ onClick: () => open.set(true) }, '顧客を探す')}
    ${CommandPalette({
      open,
      label: '顧客の検索',
      placeholder: '名前を 1 文字以上入れてください（例: 山）',
      load: search,
      loadMinLength: 1,
      navigate: href => toast(`${href} へ移動します`),
    })}
  </div>`;
};
