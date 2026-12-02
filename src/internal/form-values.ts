import { each, html } from '@hidemikimura/vanji';

/** 値ごとに 1 つの hidden 入力欄を作る（ネイティブの複数選択と同じ送り方）。 */
export const hiddenValues = (name: string, values: () => readonly string[], disabled: () => boolean) =>
  html`<span hidden>${each(values(), value => html`<input type="hidden" name=${name} .value=${value} ?disabled=${disabled()} />`)}</span>`;

/**
 * required を効かせるための、見えない入力欄。値が無いあいだだけ required になり、フォームの送信を止める。
 * 送信を止めたときの吹き出しの位置は、place（absolute の位置のクラス）で決める。親に relative が要る。
 * 送信を止めるとブラウザがこの欄にフォーカスを移すので、打った文字は消す（文字が入ると required を満たしてしまう）。
 */
export const requiredCarrier = (required: () => boolean, disabled: () => boolean, place: string) =>
  html`<input class=${`pointer-events-none absolute size-px opacity-0 ${place}`} tabindex="-1" aria-hidden="true" .value=${''} ?required=${required()} ?disabled=${disabled()} @input=${(event: Event) => ((event.currentTarget as HTMLInputElement).value = '')} />`;
