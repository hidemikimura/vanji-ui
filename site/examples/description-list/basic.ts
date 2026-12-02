// title: 基本（広い画面では 2 列、狭い画面では縦）
import { html } from '@hidemikimura/vanji';
import { Badge, Card, DescriptionList } from '@hidemikimura/vanji-ui';

export default () =>
  Card({ header: '顧客の情報' }, DescriptionList({
    items: [
      { label: '氏名', value: '山田 太郎' },
      { label: 'メールアドレス', value: html`<a href="mailto:taro@example.com">taro@example.com</a>` },
      { label: '状態', value: Badge({ variant: 'success' }, '有効') },
      { label: '登録日', value: '2026-09-29' },
      { label: '電話番号', value: html`<span style="color: var(--vj-color-text-muted)">未設定</span>` },
    ],
  }));
