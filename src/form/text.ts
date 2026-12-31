import { featureText } from '../internal/feature-text';

/** フォームの文言（`formText.override({ failed: '…' })` で差し替える）。 */
export const formText = featureText(
  {
    failed: '保存できませんでした。入力した内容は残っています。時間をおいて、もう一度試してください。',
    checkFailed: '入力内容を確認できませんでした。通信の状態を確かめて、もう一度試してください。',
    changed: '確認の途中で入力が変わったため、まだ保存していません。もう一度保存してください。',
    validating: '確認しています…',
  },
  {
    failed: 'Could not save. Your input is still here. Please try again later.',
    checkFailed: 'Could not check your input. Check your connection and try again.',
    changed: 'Your input changed while it was being checked, so it was not saved. Please save again.',
    validating: 'Checking…',
  },
);
