import { html, onCleanup, type Signal } from '@hidemikimura/vanji';
import { Field, type FieldControl, type FieldProps } from '../components/field/field';
import type { Content } from '../internal/props';
import type { FormFieldState } from './form';
import { formText } from './text';

export interface FormFieldProps<V> extends Omit<FieldProps, 'error'> {
  /** 項目の状態（form.field('name')）。 */
  field: FormFieldState<V>;
}

/** 離したあと、click が届くのを待つ上限（ドラッグしたときなど、click が起きないとき）。 */
const CLICK_TIMEOUT = 300;

/**
 * ほかの場所を押してフォーカスが外れたときは、その click が済むまで待ってから処理する。
 * 押した瞬間に誤りの文を出すと、下のボタンがずれて、押したことにならない（保存を 2 回押すことになる）ため。
 * タッチでは、指を離したあとに届く mousedown でフォーカスが外れるので、離しただけでは終わりにしない。
 * document への登録は、項目にフォーカスがあるあいだと、待っているあいだだけ。
 */
function afterClick() {
  let pressing = false;
  let pending: (() => void) | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const finish = () => {
    pressing = false;
    const run = pending;
    if (!run) return;
    stop();
    run();
  };
  const finishIn = (ms: number) => {
    clearTimeout(timer);
    timer = setTimeout(finish, ms);
  };
  const onDown = () => {
    clearTimeout(timer);
    pressing = true;
  };
  const onRelease = () => pressing && finishIn(CLICK_TIMEOUT);
  // ボタンの click の処理（送信など）が済んでから
  const onClick = () => pressing && finishIn(0);
  const listeners = { pointerdown: onDown, pointerup: onRelease, pointercancel: onRelease, click: onClick };
  const stop = () => {
    clearTimeout(timer);
    pressing = false;
    pending = undefined;
    for (const [type, listener] of Object.entries(listeners)) document.removeEventListener(type, listener, true);
  };
  onCleanup(stop);
  return {
    /** 項目にフォーカスが入ったとき。 */
    watch: () => {
      const run = pending;
      stop();
      run?.();
      for (const [type, listener] of Object.entries(listeners)) document.addEventListener(type, listener, true);
    },
    /** 項目からフォーカスが外れたとき。 */
    run: (work: () => void) => {
      if (pressing) return void (pending = work);
      stop();
      work();
    },
  };
}

/**
 * フォームの項目を Field に結び付ける。ラベル・補足・誤りの関連付けは Field と同じ。項目から離れたことも記録する。
 * `FormField({ field: form.field('name'), label: '名前' }, (f, value) => Input({ ...f, value }))`
 */
export function FormField<V>(props: FormFieldProps<V>, control: (field: FieldControl, value: Signal<V>) => Content) {
  const { field, ...rest } = props;
  const press = afterClick();
  const onFocusOut = (event: FocusEvent) => {
    const next = event.relatedTarget as Node | null;
    // 画面の切り替え（ウィンドウを離れただけ）では、離れたことにしない
    if (!document.hasFocus() || (event.currentTarget as Element).contains(next)) return;
    press.run(field.touch);
  };
  return html`<div class="vj-form-field min-w-0" @focusin=${press.watch} @focusout=${onFocusOut}>
    ${Field({ ...rest, error: field.error }, f => control(f, field.value))}
    <p role="status" class="mt-1 text-sm text-fg-muted" ?hidden=${!field.validating()}>${field.validating() ? formText('validating') : ''}</p>
  </div>`;
}
