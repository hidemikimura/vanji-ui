import { signal } from '@hidemikimura/vanji';
import { ja, type MessageKey, type Messages } from './messages';

export { en, ja, type MessageKey, type Messages } from './messages';

const locale = signal<Messages>(ja);

/** 文言の辞書を差し替える。足りないキーは日本語のまま。 */
export function setLocale(messages: Partial<Messages>): void {
  locale.set({ ...ja, ...messages } as Messages);
}

/** いまの言語（Intl の書式に使う）。 */
export const currentLocale = (): string => locale().$locale;

/** 文言を引く。`{name}` を params で置き換える。穴の中で呼ぶと、言語の切り替えに追従する。 */
export function t(key: MessageKey, params: Readonly<Record<string, string | number>> = {}): string {
  const text = locale()[key] ?? ja[key];
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
}
