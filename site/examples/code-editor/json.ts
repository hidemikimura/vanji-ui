// title: JSON と、確定したときの検査（language: json・onChange）
import { signal } from '@hidemikimura/vanji';
import { Field } from '@hidemikimura/vanji-ui';
import { CodeEditor } from '@hidemikimura/vanji-ui/code-editor';

export default () => {
  const config = signal('{\n  "pageSize": 50,\n  "columns": ["code", "customer", "amount"]\n}');
  const error = signal('');
  // フォーカスが外れたときに、JSON として読めるかを確かめる
  const check = (value: string) => {
    try {
      JSON.parse(value);
      error.set('');
    } catch {
      error.set('JSON として読めません。カンマや括弧を確かめてください');
    }
  };
  return Field({ label: '一覧の設定（JSON）', hint: '色分けだけで、文法は確かめません。この例では、離れたときに JSON.parse で確かめます', error }, f =>
    CodeEditor({ ...f, value: config, language: 'json', rows: 5, onChange: check }),
  );
};
