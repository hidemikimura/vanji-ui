import { cx, pick, type Content } from '../../internal/props';
import { modal, type DialogProps } from '../dialog/dialog';

export type DrawerPlacement = 'end' | 'start' | 'top' | 'bottom';

export interface DrawerProps extends DialogProps {
  /** 出る位置。end（右。既定）・start（左）・top・bottom。 */
  placement?: DrawerPlacement;
}

const BASE = 'vj-drawer max-w-none overflow-visible border-0 bg-transparent p-0 text-fg backdrop:bg-backdrop';
const SIDE = 'm-0 h-dvh max-h-none';
const PLACEMENT: Record<DrawerPlacement, string> = {
  end: `${SIDE} ms-auto`,
  start: `${SIDE} me-auto`,
  top: 'm-0 mb-auto w-full max-h-none',
  bottom: 'm-0 mt-auto w-full max-h-none',
};
const WIDTH = { sm: 'w-[min(100%,20rem)]', md: 'w-[min(100%,28rem)]', lg: 'w-[min(100%,40rem)]' } as const;
const PANEL_BASE =
  'flex flex-col bg-surface-overlay shadow-overlay ring-1 ring-inset ring-line outline outline-1 outline-transparent [--_r:var(--vj-drawer-radius,var(--vj-radius-overlay))]';
const PANEL: Record<DrawerPlacement, string> = {
  end: `${PANEL_BASE} h-full [border-radius:var(--_r)_0_0_var(--_r)]`,
  start: `${PANEL_BASE} h-full [border-radius:0_var(--_r)_var(--_r)_0]`,
  top: `${PANEL_BASE} max-h-[80dvh] [border-radius:0_0_var(--_r)_var(--_r)]`,
  bottom: `${PANEL_BASE} max-h-[80dvh] [border-radius:var(--_r)_var(--_r)_0_0]`,
};

/** 画面の端から出るモーダルのパネル（ドロワー）。Dialog と同じ props に placement を足したもの。 */
export function Drawer(props: DrawerProps, children?: Content) {
  const placement = pick(props.placement, PLACEMENT, 'end');
  const horizontal = placement === 'start' || placement === 'end';
  return modal(props, children, {
    dialog: cx(BASE, PLACEMENT[placement], horizontal && WIDTH[pick(props.size, WIDTH, 'md')]),
    panel: PANEL[placement],
  });
}
