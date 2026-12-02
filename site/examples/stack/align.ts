// title: 両端に分ける・中央にそろえる・折り返す
import { html } from '@hidemikimura/vanji';
import { Badge, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ gap: 6 }, [
    Stack({ direction: 'horizontal', justify: 'between', align: 'center' }, [html`<strong>注文 #1024</strong>`, Badge({ variant: 'info' }, '新規')]),
    Stack({ direction: 'horizontal', gap: 2, wrap: true }, ['東京', '大阪', '名古屋', '福岡', '札幌', '仙台', '広島', '那覇'].map(city => Badge({}, city))),
  ]);
