import { html } from '@hidemikimura/vanji';
import { Alert, Badge, Button, Card, Grid, PageHeader, Progress, Stack, Table } from '@hidemikimura/vanji-ui';
import { ORDERS, STATUS, yen, type Order } from '../data.ts';

const STATS: [label: string, value: string, change: string, variant: 'success' | 'danger'][] = [
  ['今月の売上', '¥2,480,000', '+12.4%', 'success'],
  ['注文数', '1,284', '+3.1%', 'success'],
  ['返品', '23', '-0.8%', 'danger'],
  ['新しい顧客', '312', '+8.0%', 'success'],
];

export function dashboard() {
  return html`<div class="page">
    ${PageHeader({ heading: 'ダッシュボード', description: '数値・アラート・一覧の抜粋。色と余白の全体の印象を見る画面', actions: Button({ variant: 'primary' }, 'レポートを作る') })}
    ${Alert({ variant: 'info', title: '月末の締め', dismissible: true }, '9 月分の請求は 30 日 18:00 に確定します。')}
    ${Grid({ minColumnWidth: '12rem' }, STATS.map(([label, value, change, variant]) => Card({}, Stack({ gap: 1 }, [html`<span class="muted">${label}</span>`, html`<span class="stat">${value}</span>`, Badge({ variant, size: 'sm' }, change)]))))}
    ${Grid({ minColumnWidth: '20rem', gap: 6 }, [
      Card(
        { header: html`<strong>最近の注文</strong>` },
        Table<Order>({
          label: '最近の注文',
          rows: ORDERS.slice(0, 5),
          columns: [
            { key: 'id', header: '番号', width: '5rem' },
            { key: 'customer', header: '顧客', rowHeader: true },
            { key: 'status', header: '状態', cell: o => Badge({ variant: STATUS[o.status].variant, dot: true }, STATUS[o.status].label) },
            { key: 'amount', header: '金額', align: 'end', cell: o => yen(o.amount) },
          ],
        }),
      ),
      Card({ header: html`<strong>進捗</strong>` }, Stack({ gap: 4 }, [
        Progress({ label: '出荷', value: 72, showValue: true }),
        Progress({ label: '入金の確認', value: 45, showValue: true, variant: 'warning' }),
        Progress({ label: '返品の処理', value: 90, showValue: true, variant: 'success' }),
        Progress({ label: '集計中（不確定）' }),
      ])),
    ])}
  </div>`;
}
