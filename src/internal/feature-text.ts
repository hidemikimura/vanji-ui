import { signal } from '@hidemikimura/vanji';
import { currentLocale } from './i18n';

type Params = Readonly<Record<string, string | number>>;

/** サブパスの機能ごとの文言。全体の辞書に入れると、使わないアプリの JS も増えるので分ける。 */
export interface FeatureText<K extends string> {
  /** 文言を引く。`{name}` を params で置き換える。穴の中で呼ぶと、言語の切り替えに追従する。 */
  (key: K, params?: Params): string;
  /** 文言の一部を差し替える（日英以外の言語や、言い回しの変更）。 */
  override: (messages: Partial<Record<K, string>>) => void;
}

/** 日本語と英語の文言を持つ辞書。`setLocale(en)` に合わせて切り替わる。 */
export function featureText<K extends string>(ja: Record<K, string>, en: Record<K, string>): FeatureText<K> {
  const custom = signal<Partial<Record<K, string>>>({});
  const text = (key: K, params: Params = {}) =>
    (custom()[key] ?? (currentLocale().startsWith('ja') ? ja : en)[key]).replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
  return Object.assign(text, { override: (messages: Partial<Record<K, string>>) => custom.update(old => ({ ...old, ...messages })) });
}
