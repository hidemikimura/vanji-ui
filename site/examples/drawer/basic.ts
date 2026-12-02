// title: 一覧を残したまま詳細を開く
import { html, signal } from '@hidemikimura/vanji';
import { Badge, Button, DescriptionList, Drawer } from '@hidemikimura/vanji-ui';

export default () => {
  const open = signal(false);
  return html`<div>
    ${Button({ onClick: () => open.set(true) }, '注文 A-1024 の詳細')}
    ${Drawer(
      { open, heading: '注文 A-1024', footer: Button({ onClick: () => open.set(false) }, '閉じる') },
      DescriptionList({
        layout: 'vertical',
        items: [
          { label: '顧客', value: '山田 太郎' },
          { label: '状態', value: Badge({ variant: 'success' }, '発送済み') },
          { label: '金額', value: '¥12,800' },
          { label: '配送先', value: '東京都千代田区丸の内 1-1-1' },
        ],
      }),
    )}
  </div>`;
};
