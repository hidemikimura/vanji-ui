// title: 出る位置（placement）
import { html, signal } from '@hidemikimura/vanji';
import { Button, Drawer, Stack, type DrawerPlacement } from '@hidemikimura/vanji-ui';

const PLACEMENTS: { value: DrawerPlacement; label: string }[] = [
  { value: 'end', label: '右（end・既定）' },
  { value: 'start', label: '左（start）' },
  { value: 'top', label: '上（top）' },
  { value: 'bottom', label: '下（bottom）' },
];

export default () =>
  Stack(
    { direction: 'horizontal', gap: 2, wrap: true },
    PLACEMENTS.map(p => {
      const open = signal(false);
      return html`<div>
        ${Button({ onClick: () => open.set(true) }, p.label)}
        ${Drawer({ open, placement: p.value, heading: p.label }, html`<p>画面の端から出るパネルです。Esc・背景のクリック・× で閉じます。</p>`)}
      </div>`;
    }),
  );
