import { featureText } from '../internal/feature-text';

/** 離脱の確認の文言（`guardText.override({ … })` で差し替える）。 */
export const guardText = featureText(
  {
    heading: '保存していない変更があります',
    body: 'このまま移動すると、変更した内容は失われます。',
    bodyNamed: '「{names}」の変更は、まだ保存していません。このまま移動すると失われます。',
    separator: '」「',
    stay: '編集を続ける',
    discard: '保存せずに移動',
    save: '保存して移動',
  },
  {
    heading: 'You have unsaved changes',
    body: 'If you leave now, your changes will be lost.',
    bodyNamed: 'Changes to "{names}" are not saved yet. If you leave now, they will be lost.',
    separator: '", "',
    stay: 'Keep editing',
    discard: 'Leave without saving',
    save: 'Save and leave',
  },
);
