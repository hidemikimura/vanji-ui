// title: 3 つの種類
import { html } from '@hidemikimura/vanji';
import { Banner, Stack } from '@hidemikimura/vanji-ui';

export default () =>
  Stack({ gap: 2 }, [
    Banner({ variant: 'info' }, '今夜 22 時から 23 時まで、保守のため止まります。'),
    Banner({ variant: 'warning' }, html`<span>契約の期限が 3 日後に切れます。<a href="#plan">プランを見る</a></span>`),
    Banner({ variant: 'danger', dismissible: true }, '一部の機能が使えません。復旧まで、しばらくお待ちください。'),
  ]);
