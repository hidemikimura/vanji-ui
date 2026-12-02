// title: 保存していない変更があるときは閉じない（onCloseRequest）
import { html, signal } from '@hidemikimura/vanji';
import { Button, Dialog, Field, Textarea } from '@hidemikimura/vanji-ui';

export default () => {
  const open = signal(false);
  const memo = signal('');
  const warned = signal(false);
  return html`<div>
    ${Button({ onClick: () => (warned.set(false), open.set(true)) }, 'メモを書く')}
    ${Dialog(
      {
        open,
        heading: 'メモ',
        onCloseRequest: () => {
          if (!memo().trim() || warned()) return true;
          warned.set(true);
          return false;
        },
        // data-dialog-close を付けた要素（の中）を押すと、閉じる操作になる
        footer: html`<span data-dialog-close>${Button({ variant: 'primary' }, '閉じる')}</span>`,
      },
      html`<div>
        ${Field({ label: 'メモ', hint: '書きかけで閉じると、1 回だけ止めます' }, f => Textarea({ ...f, value: memo }))}
        <p ?hidden=${!warned()} style="color: var(--vj-color-text-danger)">保存していない変更があります。もう一度閉じると捨てます。</p>
      </div>`,
    )}
  </div>`;
};
