const SEPARATOR = /[\s・]+/u;
const LATIN = /^\p{Script=Latin}/u;

const firstGrapheme = (text: string): string => {
  if (typeof Intl.Segmenter === 'function') {
    return new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)[Symbol.iterator]().next().value?.segment ?? '';
  }
  return Array.from(text)[0] ?? '';
};

/** 名前から頭文字を作る。ラテン文字は姓名の頭文字 2 つ（大文字）、それ以外（日本語など）は先頭の 1 文字。 */
export function initials(name: string): string {
  const words = name.trim().split(SEPARATOR).filter(Boolean);
  const first = words[0];
  if (!first) return '';
  if (!LATIN.test(first)) return firstGrapheme(first);
  const last = words.length > 1 ? words[words.length - 1] : '';
  return (firstGrapheme(first) + (last ? firstGrapheme(last) : '')).toUpperCase();
}
