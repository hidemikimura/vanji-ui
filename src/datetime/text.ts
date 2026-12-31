import { featureText } from '../internal/feature-text';
import type { ZoneErrorReason } from './instant';

/** タイムゾーンのある日時の文言（`zoneErrorText.override({ … })` で差し替える）。toInstant の reason を渡すと、項目の誤りに使える。 */
export const zoneErrorText = featureText<ZoneErrorReason>(
  {
    invalid: '日付と時刻を正しく入力してください',
    'time-zone': 'タイムゾーンを選んでください',
    gap: 'この時刻は、夏時間への切り替えのため存在しない時刻です。別の時刻を入力してください',
    ambiguous: 'この時刻は、夏時間の終わりのため 2 回あります。どちらかを選んでください',
  },
  {
    invalid: 'Enter a valid date and time',
    'time-zone': 'Choose a time zone',
    gap: 'This time does not exist because the clocks go forward. Enter another time',
    ambiguous: 'This time occurs twice because the clocks go back. Choose one',
  },
);
