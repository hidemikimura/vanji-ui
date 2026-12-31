// title: 明細行・項目どうしの検証・非同期の検証
import { computed, each, html, untrack } from '@hidemikimura/vanji';
import { Button, Grid, Input, Stack, toast } from '@hidemikimura/vanji-ui';
import { createForm, FormField, type FormRow } from '@hidemikimura/vanji-ui/form';

interface Line {
  code: string;
  quantity: string;
}
interface Order {
  title: string;
  limit: string;
  lines: Line[];
}
const CODES = ['A-1', 'A-2', 'B-1'];
/** モックの API。商品コードがあるかを確かめる。 */
const exists = (code: string, signal: AbortSignal) =>
  new Promise<boolean>((resolve, reject) => {
    const timer = setTimeout(() => resolve(CODES.includes(code)), 500);
    signal.addEventListener('abort', () => (clearTimeout(timer), reject(signal.reason)));
  });

/** 行 1 つの部品。row は getter で受け取る。 */
const LineRow = (row: () => FormRow<Line>) => {
  const { field, remove, move, index } = untrack(row);
  const name = (action: string) => () => `${index() + 1} 行目を${action}`;
  return html`<fieldset style="border: 0; margin: 0; padding: 0; min-width: 0">
    <legend>${index() + 1} 行目</legend>
    ${Grid({ minColumnWidth: '9rem', gap: 3 }, [
      FormField({ field: field('code'), label: '商品コード' }, (f, value) => Input({ ...f, value })),
      FormField({ field: field('quantity'), label: '数量' }, (f, value) => Input({ ...f, value, inputmode: 'numeric' })),
      Stack({ direction: 'horizontal', gap: 1 }, [Button({ size: 'sm', label: name('上へ'), onClick: () => move(-1) }, '↑'), Button({ size: 'sm', label: name('下へ'), onClick: () => move(1) }, '↓'), Button({ size: 'sm', label: name('削除'), onClick: remove }, '削除')]),
    ])}
  </fieldset>`;
};

export default () => {
  const form = createForm<Order>({
    initial: { title: '事務用品', limit: '10', lines: [{ code: 'A-1', quantity: '2' }, { code: 'B-1', quantity: '3' }] },
    validate: (values, issue) => {
      if (!values.lines.length) issue('lines', '1 行以上入れてください');
      values.lines.forEach((line, i) => Number(line.quantity) > 0 || issue(`lines.${i}.quantity`, '1 以上の数を入力してください'));
      const total = values.lines.reduce((sum, line) => sum + (Number(line.quantity) || 0), 0);
      if (total > Number(values.limit)) issue('limit', `数量の合計（${total}）が上限を超えています`);
    },
    // 行の項目は '*' で書く。値が変わると前の確認は中止され、遅れて届いた結果は使わない
    checks: { 'lines.*.code': { run: async (code, { signal }) => ((await exists(code, signal)) ? '' : 'この商品コードはありません（A-1・A-2・B-1）') } },
    onSubmit: values => void toast.success(`${values.lines.length} 行を保存しました`),
  });
  const lines = form.list('lines');
  const count = computed(() => lines.rows().length);
  return html`<form novalidate @submit=${form.handleSubmit}>${Stack({}, [
    FormField({ field: form.field('title'), label: '件名' }, (f, value) => Input({ ...f, value })),
    FormField({ field: form.field('limit'), label: '数量の上限' }, (f, value) => Input({ ...f, value, inputmode: 'numeric' })),
    html`<div>${each(lines.rows(), row => LineRow(() => row), { key: 'key' })}</div>`,
    html`<p role="alert">${lines.error()}</p>`,
    Stack({ direction: 'horizontal', gap: 2 }, [Button({ onClick: () => lines.append({ code: '', quantity: '1' }) }, '行を追加'), Button({ type: 'submit', variant: 'primary', loading: form.saving }, () => `${count()} 行を保存`)]),
  ])}</form>`;
};
