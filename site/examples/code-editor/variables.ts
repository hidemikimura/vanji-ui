// title: 変数を含むメールの文面
import { html, signal } from '@hidemikimura/vanji';
import { Field, Stack } from '@hidemikimura/vanji-ui';
import { CodeEditor } from '@hidemikimura/vanji-ui/code-editor';

const VARIABLES = [
  { name: 'customer_name', description: '顧客名' },
  { name: 'order.code', description: '注文番号' },
  { name: 'order.total', description: '合計金額' },
  { name: 'shop_name', description: 'ショップ名' },
];

export default () => {
  const body = signal('{{customer_name}} 様\n\nご注文（{{order.code}}）を承りました。\n合計 {{order.total}} 円です。\n\n{{shop_nam}}');
  return Stack({ gap: 3 }, [
    Field({ label: '注文確認メールの本文', hint: '{{ を入力するか Ctrl+Space で変数の候補が出ます。未定義の変数は赤く表示します' }, f =>
      CodeEditor({ ...f, value: body, variables: VARIABLES, rows: 8 }),
    ),
    html`<pre style="margin: 0; white-space: pre-wrap; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">${body()}</pre>`,
  ]);
};
