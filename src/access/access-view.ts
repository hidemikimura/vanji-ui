import { computed, html } from '@hidemikimura/vanji';
import { Button, type ButtonProps } from '../components/button/button';
import { Tooltip } from '../components/tooltip/tooltip';
import { flag } from '../internal/control';
import { cx, uid, type Content } from '../internal/props';
import type { Access, AccessGateState } from './access';

export interface AccessButtonProps<K extends string> extends Omit<ButtonProps, 'focusableWhenDisabled' | 'href'> {
  /** 権限の状態（createAccess）。 */
  access: Access<K>;
  /** 操作の名前（利用側で決めたもの）。 */
  action: K;
  /** 取得中は、操作不可で見せる代わりに隠す（既定は、操作不可で見せる）。 */
  hideWhilePending?: boolean;
}

export interface AccessGateProps<K extends string> {
  /** 権限の状態（createAccess）。 */
  access: Access<K>;
  /** 操作の名前（利用側で決めたもの）。 */
  action: K;
  /** 取得中は、操作不可で見せる代わりに隠す（既定は、操作不可で見せる）。 */
  hideWhilePending?: boolean;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

/** AccessGate の中身に渡すもの。部品の disabled と describedBy に渡す。 */
export interface AccessGateControl extends AccessGateState {
  /** 理由の文の id。理由が無ければ undefined。 */
  describedBy: () => string | undefined;
}

const isShown = (gate: AccessGateState, hideWhilePending: boolean | undefined) => !gate.hidden() && !(hideWhilePending && gate.state() === 'pending');

/**
 * 権限で押せるかが決まるボタン。押せないときもフォーカスでき、理由を Tooltip と読み上げで伝える。
 * 押したときにも、もう一度確かめる。
 */
export function AccessButton<K extends string>(props: AccessButtonProps<K>, children?: Content): Content {
  const { access, action, hideWhilePending, ...rest } = props;
  const gate = access.gate(action);
  // computed なので、取得中 → 許可 のように、出したままの変化では作り直さない（フォーカスが残る）
  const shown = computed(() => isShown(gate, hideWhilePending));
  const View = (visible: boolean) =>
    visible
      ? Tooltip(
          { text: gate.reason },
          Button(
            {
              ...rest,
              disabled: () => gate.disabled() || flag(props.disabled),
              // 権限以外の理由（入力の誤りなど）で押せないときも、フォーカスの扱いを変えない
              focusableWhenDisabled: true,
              onClick: event => {
                if (access.can(action)) props.onClick?.(event);
              },
            },
            children,
          ),
        )
      : null;
  return html`<span class="vj-access contents">${View(shown())}</span>`;
}

/** 権限で操作できるかが決まる、ボタン以外の部品（入力欄・表の操作など）の入れ物。操作できない理由を下に出す。 */
export function AccessGate<K extends string>(props: AccessGateProps<K>, control: (gate: AccessGateControl) => Content): Content {
  const gate = props.access.gate(props.action);
  const id = uid('access-reason');
  const shown = computed(() => isShown(gate, props.hideWhilePending));
  const View = (visible: boolean) =>
    visible
      ? html`<div class=${cx('vj-access-gate min-w-0', props.class)}>${control({ ...gate, describedBy: () => (gate.reason() ? id : undefined) })}<p id=${id} class="mt-1 text-sm text-fg-muted" ?hidden=${!gate.reason()}>${gate.reason()}</p></div>`
      : null;
  return html`<div class="vj-access contents">${View(shown())}</div>`;
}
