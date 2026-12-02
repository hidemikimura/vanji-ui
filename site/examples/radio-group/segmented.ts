// title: 区切った見た目（appearance: segmented）
import { html, signal } from '@hidemikimura/vanji';
import { RadioGroup, Stack } from '@hidemikimura/vanji-ui';

const UNITS = [
  { value: 'day', label: '日' },
  { value: 'week', label: '週' },
  { value: 'month', label: '月' },
];

export default () => {
  const unit = signal('week');
  const unitLabel = () => UNITS.find(u => u.value === unit())?.label ?? '';
  return Stack({ gap: 3, align: 'start' }, [
    RadioGroup({ label: '集計の単位', appearance: 'segmented', value: unit, options: UNITS }),
    html`<p style="margin: 0; font-size: var(--vj-font-size-sm); color: var(--vj-color-text-muted)">売上を${unitLabel()}ごとに集計します</p>`,
  ]);
};
