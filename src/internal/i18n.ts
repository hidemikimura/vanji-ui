import { signal } from '@hidemikimura/vanji';

/** UI の文言（既定は日本語）。 */
export const ja = {
  $locale: 'ja',
  'common.loading': '読み込み中',
  'table.selectAll': 'すべての行を選択',
  'table.selectRow': '{name} を選択',
  'table.empty': 'データがありません',
  'table.sortAscending': '昇順',
  'table.sortDescending': '降順',
  'alert.dismiss': '閉じる',
  'alert.info': '情報',
  'alert.success': '成功',
  'alert.warning': '警告',
  'alert.danger': 'エラー',
  'dialog.close': '閉じる',
  'toast.dismiss': '通知を閉じる',
  'select.placeholder': '選択してください',
  'field.required': '必須',
} as const;

export type MessageKey = Exclude<keyof typeof ja, '$locale'>;
export type Messages = { readonly $locale: string } & { readonly [K in MessageKey]: string };

/** 英語の辞書。`setLocale(en)` で切り替える。 */
export const en: Messages = {
  $locale: 'en',
  'common.loading': 'Loading',
  'table.selectAll': 'Select all rows',
  'table.selectRow': 'Select {name}',
  'table.empty': 'No data',
  'table.sortAscending': 'ascending',
  'table.sortDescending': 'descending',
  'alert.dismiss': 'Dismiss',
  'alert.info': 'Info',
  'alert.success': 'Success',
  'alert.warning': 'Warning',
  'alert.danger': 'Error',
  'dialog.close': 'Close',
  'toast.dismiss': 'Dismiss notification',
  'select.placeholder': 'Select…',
  'field.required': 'Required',
};

const locale = signal<Messages>(ja);

/** 文言の辞書を差し替える。足りないキーは日本語のまま。 */
export function setLocale(messages: Partial<Messages>): void {
  locale.set({ ...ja, ...messages } as Messages);
}

/** 文言を引く。`{name}` を params で置き換える。穴の中で呼ぶと、言語の切り替えに追従する。 */
export function t(key: MessageKey, params: Readonly<Record<string, string | number>> = {}): string {
  const text = locale()[key] ?? ja[key];
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
}
