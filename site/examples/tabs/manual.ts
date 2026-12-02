// title: Enter / Space で切り替える（activation: 'manual'）
import { html } from '@hidemikimura/vanji';
import { Tabs, toast } from '@hidemikimura/vanji-ui';

export default () =>
  Tabs({
    label: '顧客の情報',
    activation: 'manual',
    onChange: value => toast(`「${value}」に切り替えました`),
    items: [
      { value: 'profile', label: 'プロフィール', panel: html`<p>名前・連絡先・住所です。</p>` },
      { value: 'orders', label: '注文の履歴', panel: html`<p>これまでの注文の一覧です。</p>` },
      { value: 'notes', label: 'メモ', panel: html`<p>担当者のメモです。</p>` },
    ],
  });
