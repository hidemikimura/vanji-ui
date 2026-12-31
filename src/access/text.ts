import { featureText } from '../internal/feature-text';

/** 権限の表示の文言（`accessText.override({ … })` で差し替える）。 */
export const accessText = featureText(
  { pending: '権限を確認しています', unknown: '権限を確認できないため、操作できません', denied: 'この操作をする権限がありません' },
  { pending: 'Checking your permissions', unknown: 'Your permissions could not be checked, so this is not available', denied: 'You do not have permission to do this' },
);
