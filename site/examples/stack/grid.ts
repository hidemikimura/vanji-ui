// title: Grid: 画面の幅に合わせて列の数を変える（minColumnWidth）
import { html } from '@hidemikimura/vanji';
import { Card, Grid } from '@hidemikimura/vanji-ui';

const STATS = [
  ['売上', '¥1,284,000'],
  ['注文', '243 件'],
  ['新しい顧客', '38 人'],
  ['平均の単価', '¥5,284'],
];

export default () => Grid({ minColumnWidth: '12rem' }, STATS.map(([label, value]) => Card({}, html`<div>${label}<br /><strong>${value}</strong></div>`)));
