// title: 文字と並べる（decorative）・領域の読み込み中
import { html } from '@hidemikimura/vanji';
import { Card, Spinner, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ gap: 3 }, [
    Stack({ direction: 'horizontal', gap: 2, align: 'center' }, [Spinner({ size: 'sm', decorative: true }), html`<span>保存しています…</span>`]),
    Card(
      {},
      html`<div role="status" style="display: flex; align-items: center; gap: 0.5rem">
        ${Spinner({ variant: 'primary', decorative: true })}
        <span>売上データを読み込んでいます</span>
      </div>`,
    ),
  ]);
