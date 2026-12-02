// title: 入力から候補を取得する（load）
import { html, signal } from '@hidemikimura/vanji';
import { Combobox, Field, Stack, type ComboboxOption } from '@hidemikimura/vanji-ui';

const CUSTOMERS = Array.from({ length: 500 }, (_, i) => ({
  value: `C-${String(i + 1).padStart(4, '0')}`,
  label: `顧客 ${String(i + 1).padStart(4, '0')}（${['東京', '大阪', '名古屋', '福岡'][i % 4]}）`,
}));

// サーバーへの問い合わせの代わり。本当は fetch(url, { signal }) のように signal を渡す
const search = (query: string, signal: AbortSignal) =>
  new Promise<readonly ComboboxOption[]>((resolve, reject) => {
    const timer = setTimeout(() => resolve(CUSTOMERS.filter(c => c.label.includes(query) || c.value.includes(query)).slice(0, 20)), 400);
    signal.addEventListener('abort', () => (clearTimeout(timer), reject(signal.reason)));
  });

export default () => {
  const customer = signal('C-0012');
  return Stack({ gap: 3 }, [
    Field({ label: '顧客', hint: '2 文字以上で探します（「大阪」「0012」など）' }, f =>
      Combobox({
        ...f,
        value: customer,
        load: search,
        loadMinLength: 2,
        // 最初に選んである値の表示名
        options: [CUSTOMERS[11]!],
      }),
    ),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">値: ${customer() || '（未選択）'}</p>`,
  ]);
};
