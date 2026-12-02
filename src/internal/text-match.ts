const KATAKANA = /[ァ-ヶ]/g;
const KANA_OFFSET = 0x60;

/** 比べるための形にする（全角・半角、大文字・小文字、ひらがな・カタカナ、空白の違いをなくす）。 */
export const normalizeText = (text: string): string =>
  text
    .normalize('NFKC')
    .toLowerCase()
    .replace(KATAKANA, ch => String.fromCharCode(ch.charCodeAt(0) - KANA_OFFSET))
    .replace(/\s+/g, '');

export type MatchMode = 'contains' | 'starts-with';

/** query が label か keywords（空白・カンマ区切り）に一致するか。空の query はすべてに一致する。 */
export function matchText(query: string, label: string, keywords = '', mode: MatchMode = 'contains'): boolean {
  const q = normalizeText(query);
  if (!q) return true;
  return [label, ...keywords.split(/[\s,、]+/)].some(word => {
    const w = normalizeText(word);
    return mode === 'starts-with' ? w.startsWith(q) : w.includes(q);
  });
}
