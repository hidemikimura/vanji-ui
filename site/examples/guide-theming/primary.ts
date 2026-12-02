// title: 主色を変える（CSS 変数）
import { html, signal } from '@hidemikimura/vanji';
import { Button, Checkbox, RadioGroup, Stack } from '@hidemikimura/vanji-ui';

// 見本なので要素の style に書く。アプリでは :root に書く（意味の色まで一度に変わる）
const TEAL = [
  '--vj-color-primary-500: #0d9488',
  '--vj-color-primary-600: #0f766e',
  '--vj-color-ring-focus: light-dark(#0f766e, #2dd4bf)',
  '--vj-color-icon-accent: light-dark(#0f766e, #2dd4bf)',
].join(';');

const Sample = () => {
  const agreed = signal(true);
  const view = signal('list');
  return Stack({ gap: 3 }, [
    Stack({ direction: 'horizontal', gap: 2, wrap: true }, [Button({ variant: 'primary' }, '保存'), Button({}, 'キャンセル')]),
    Checkbox({ checked: agreed }, '利用規約に同意する'),
    RadioGroup({ label: '表示', value: view, appearance: 'segmented', options: [{ value: 'list', label: '一覧' }, { value: 'board', label: 'ボード' }] }),
  ]);
};

export default () =>
  Stack({ direction: 'horizontal', gap: 8, wrap: true }, [
    html`<div>${Sample()}</div>`,
    html`<div style=${TEAL}>${Sample()}</div>`,
  ]);
