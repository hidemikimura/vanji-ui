// title: ページの一部だけダークにする（data-vj-scheme）
import { html, signal } from '@hidemikimura/vanji';
import { Badge, Button, Field, Grid, Input, Stack } from '@hidemikimura/vanji-ui';

// 部品はページの背景を塗らないので、囲みの背景と文字の色は自分で付ける
const PANEL = 'padding: 1rem; border-radius: var(--vj-radius-card); background: var(--vj-color-surface); color: var(--vj-color-text); box-shadow: inset 0 0 0 1px var(--vj-color-ring)';

const Panel = (scheme: 'light' | 'dark') => {
  const name = signal('');
  return html`<div data-vj-scheme=${scheme} style=${PANEL}>
    ${Stack({ gap: 3 }, [
      Stack({ direction: 'horizontal', gap: 2, align: 'center' }, [html`<strong>${scheme}</strong>`, Badge({ variant: 'success', dot: true }, '公開中')]),
      Field({ label: '名前' }, f => Input({ ...f, value: name })),
      Stack({ direction: 'horizontal', gap: 2 }, [Button({ variant: 'primary' }, '保存'), Button({}, 'キャンセル')]),
    ])}
  </div>`;
};

export default () => Grid({ minColumnWidth: '16rem', gap: 4 }, [Panel('light'), Panel('dark')]);
