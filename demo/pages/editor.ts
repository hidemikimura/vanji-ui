import { html, signal } from '@hidemikimura/vanji';
import { Card, Field, PageHeader, Stack } from '../../src/index';
import { CodeEditor } from '../../src/code-editor/index';

export function EditorPage() {
  const template = signal('{{name}} 様\n\nご注文（{{order_id}}）を承りました。\n合計: {{total}}\n{{unknown}} は未定義の変数です。');
  const json = signal('{\n  "id": 1024,\n  "status": "shipped"\n}');
  const variables = [
    { name: 'name', description: '顧客名' },
    { name: 'order_id', description: '注文番号' },
    { name: 'total', description: '合計金額' },
  ];
  return html`<div class="flex flex-col gap-6">
    ${PageHeader({ heading: 'コードエディタ', description: '{{ で変数の候補が出ます（CodeMirror 6。別の入口から読み込み）' })}
    ${Card({}, Stack({ gap: 4 }, [
      Field({ label: 'メールのテンプレート' }, f => CodeEditor({ ...f, value: template, variables, rows: 6 })),
      Field({ label: 'JSON', hint: '行番号つき' }, f => CodeEditor({ ...f, value: json, language: 'json', lineNumbers: true, rows: 5 })),
    ]))}
  </div>`;
}
