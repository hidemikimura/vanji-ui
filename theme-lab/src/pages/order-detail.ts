import { html, signal } from '@hidemikimura/vanji';
import { Badge, Breadcrumb, Button, Card, DescriptionList, Dialog, DropdownMenu, Field, Grid, Input, PageHeader, Stack, Stepper, Tabs, Textarea, toast } from '@hidemikimura/vanji-ui';
import { ORDERS, STATUS, yen } from '../data.ts';

export function orderDetail(id: number) {
  const order = ORDERS.find(o => o.id === id) ?? ORDERS[0]!;
  const cancelOpen = signal(false);
  const memo = signal('');
  const status = STATUS[order.status];
  return html`<div class="page">
    ${PageHeader({
      heading: `注文 #${order.id}`,
      description: `${order.customer} 様・${order.date}`,
      breadcrumb: Breadcrumb({ items: [{ label: 'ホーム', href: '/' }, { label: '注文の一覧', href: '/orders' }, { label: `#${order.id}` }] }),
      actions: [
        Button({ onClick: () => toast.success('保存しました') }, '保存'),
        DropdownMenu({ trigger: Button({}, 'その他'), placement: 'bottom-end', items: [{ value: 'print', label: '納品書を印刷' }, { separator: true }, { value: 'cancel', label: '注文を取り消す', variant: 'danger' }], onSelect: v => (v === 'cancel' ? cancelOpen.set(true) : void toast.info('印刷は見本では動きません')) }),
      ],
    })}
    ${Stepper({ value: order.status === 'shipped' ? 'ship' : 'pay', steps: [{ value: 'order', label: '受付' }, { value: 'pay', label: '入金' }, { value: 'ship', label: '発送' }, { value: 'done', label: '完了' }] })}
    ${Grid({ minColumnWidth: '20rem', gap: 6 }, [
      Card({ header: html`<strong>基本情報</strong>` }, DescriptionList({ items: [{ label: '注文番号', value: `#${order.id}` }, { label: '顧客', value: order.customer }, { label: '状態', value: Badge({ variant: status.variant, dot: true }, status.label) }, { label: '金額', value: yen(order.amount) }, { label: '注文日', value: order.date }] })),
      Card({ header: html`<strong>配送</strong>` }, Tabs({ label: '配送', items: [
        { value: 'address', label: '届け先', panel: Stack({ gap: 4 }, [Field({ label: '郵便番号' }, f => Input({ ...f, value: '100-0001' })), Field({ label: '住所', required: true, error: '番地を入力してください' }, f => Input({ ...f, value: '東京都千代田区' }))]) },
        { value: 'memo', label: 'メモ', panel: Field({ label: '配送のメモ', hint: 'ドライバーに伝わります' }, f => Textarea({ ...f, value: memo, placeholder: '置き配の場所など' })) },
      ] })),
    ])}
    ${Dialog({ open: cancelOpen, heading: '注文を取り消しますか？', alert: true, footer: [Button({ onClick: () => cancelOpen.set(false) }, 'やめる'), Button({ variant: 'danger', onClick: () => (cancelOpen.set(false), toast.danger('注文を取り消しました（見本）')) }, '取り消す')] }, html`<p>取り消すと、入金済みの金額は返金されます。この操作は元に戻せません。</p>`)}
  </div>`;
}
