// title: 縦に並べる（orientation: 'vertical'。↑ / ↓ で移る）
import { html } from '@hidemikimura/vanji';
import { Tabs } from '@hidemikimura/vanji-ui';

export default () =>
  Tabs({
    label: '設定',
    orientation: 'vertical',
    items: [
      { value: 'general', label: '全般', panel: html`<p>店舗の名前・時間帯・言語です。</p>` },
      { value: 'billing', label: '請求', panel: html`<p>支払い方法と請求書の送り先です。</p>` },
      { value: 'members', label: 'メンバー', panel: html`<p>管理画面に入れる人の一覧です。</p>` },
    ],
  });
