import { effect, html, onCleanup, signal } from '@hidemikimura/vanji';
import { ariaInvalid, flag, optional, textFrameClass, TEXT_NATIVE, type ControlProps } from '../../internal/control';
import { t } from '../../internal/i18n';
import { followLayout, setPopoverOpen } from '../../internal/overlay';
import { placeFloating } from '../../internal/position';
import { checkHeld } from '../../internal/diagnostics';
import { isImeKey } from '../../internal/keyboard';
import { cx, uid, type MaybeReactive, model } from '../../internal/props';
import { hslToRgb, parseColor, rgbToHsl, toHex, type Hsla } from './color-utils';

export interface ColorInputProps extends ControlProps {
  /** 値（小文字の '#rrggbb'、alpha で透けた色は '#rrggbbaa'、未選択は ''）。書き込めるシグナルを渡すと双方向。 */
  value?: MaybeReactive<string>;
  /** 透明度も選べるようにする。 */
  alpha?: boolean;
  /** 候補の色（既定は 12 色）。 */
  presets?: readonly string[];
  /** 空のときの文言（既定 #RRGGBB）。 */
  placeholder?: string;
  /** スライダーを動かすたび・入力のたび。 */
  onInput?: (value: string) => void;
  /** 確定したとき（入力の確定・スライダーを離す・候補・クリア）。 */
  onChange?: (value: string) => void;
}

export const DEFAULT_PRESETS = ['#dc2626', '#ea580c', '#d97706', '#16a34a', '#0d9488', '#0284c7', '#4f46e5', '#9333ea', '#db2777', '#374151', '#9ca3af', '#ffffff'];
const POPUP = 'vj-color-popup fixed inset-auto m-0 w-64 border-0 bg-surface-overlay p-3 text-sm text-fg shadow-overlay ring-1 ring-inset ring-line [border-radius:var(--vj-radius-overlay)]';
const SWATCH = 'relative size-6 shrink-0 cursor-pointer overflow-hidden rounded-md ring-1 ring-inset ring-line outline-none focus-visible:ring-2 focus-visible:ring-focus';
const CHECKER = 'bg-[repeating-conic-gradient(#d1d5db_0_25%,#fff_0_50%)] bg-[length:8px_8px]';
const SLIDER = 'h-3 w-full cursor-pointer appearance-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-focus [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow [&::-webkit-slider-thumb]:ring-1 [&::-webkit-slider-thumb]:ring-black/20 [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white';
const FALLBACK: Hsla = { h: 243, s: 75, l: 59, a: 1 };

/** 色の入力。'#rrggbb' を入力するか、色相・彩度・明度のスライダー、または候補から選ぶ。 */
export function ColorInput(props: ColorInputProps = {}) {
  const id = props.id ?? uid('color');
  const value = model(props.value, '');
  const text = signal<string | null>(null);
  const invalid = signal(false);
  const open = signal(false);
  const hsl = signal<Hsla>(FALLBACK);
  let frame!: HTMLElement;
  let popup!: HTMLElement;
  let swatchButton!: HTMLButtonElement;
  let input!: HTMLInputElement;

  const emitInput = (next: string) => {
    value.set(next);
    props.onInput?.(next);
    checkHeld(props, { component: 'ColorInput', prop: 'value', callbacks: 'onInput / onChange', source: props.value, next, handled: !!(props.onInput || props.onChange || props.name), fixed: true });
  };
  const emitChange = () => props.onChange?.(value());
  const syncFromValue = () => {
    const rgba = parseColor(value(), props.alpha);
    hsl.set(rgba ? rgbToHsl(rgba) : FALLBACK);
  };
  const setHsl = (patch: Partial<Hsla>) => {
    hsl.set({ ...hsl(), ...patch });
    emitInput(toHex(hslToRgb(hsl())));
  };
  const commitText = () => {
    const raw = text();
    if (raw === null) return;
    if (!raw.trim()) {
      text.set(null);
      invalid.set(false);
      emitInput('');
      return emitChange();
    }
    const rgba = parseColor(raw, props.alpha);
    if (!rgba) return invalid.set(true);
    invalid.set(false);
    text.set(null);
    emitInput(toHex(rgba));
    emitChange();
  };
  const choose = (preset: string) => {
    const rgba = parseColor(preset, true);
    if (!rgba) return;
    emitInput(toHex(rgba));
    syncFromValue();
    emitChange();
  };
  const toggle = () => {
    if (flag(props.disabled)) return;
    if (!open()) syncFromValue();
    open.set(!open());
  };
  const slider = (label: string, key: keyof Hsla, max: number, track: () => string, step = 1) =>
    html`<label class="flex flex-col gap-1"><span class="text-xs text-fg-muted">${label}</span><input
      type="range"
      class=${SLIDER}
      min="0"
      max=${String(max)}
      step=${String(step)}
      style=${`background: ${track()}`}
      .value=${String(hsl()[key])}
      @input=${(e: Event) => setHsl({ [key]: Number((e.target as HTMLInputElement).value) })}
      @change=${emitChange}
    /></label>`;
  const presets = props.presets ?? DEFAULT_PRESETS;
  const errorText = () => t(props.alpha ? 'color.invalidAlpha' : 'color.invalid');

  const node = html`<div class=${cx('vj-color-input relative', props.class)}>
    <div class=${textFrameClass({ ...props, invalid: () => flag(props.invalid) || invalid() }, 'items-center pl-1.5')} ref=${(el: HTMLElement) => (frame = el)}>
      <button type="button" class=${cx(SWATCH, CHECKER)} aria-label=${t('color.open')} aria-haspopup="dialog" aria-expanded=${String(open())} ?disabled=${flag(props.disabled)} ref=${(el: HTMLButtonElement) => (swatchButton = el)} @click=${toggle}><span class="absolute inset-0" style=${`background: ${value() || 'transparent'}`}></span></button>
      <input
        class=${cx(TEXT_NATIVE, 'font-mono')}
        id=${id}
        autocomplete="off"
        spellcheck="false"
        placeholder=${props.placeholder ?? (props.alpha ? '#RRGGBBAA' : '#RRGGBB')}
        .value=${text() ?? value()}
        ?disabled=${flag(props.disabled)}
        ?required=${flag(props.required)}
        aria-label=${optional(props.label)}
        aria-labelledby=${props.labelledBy ?? null}
        aria-invalid=${invalid() ? 'true' : ariaInvalid(props)}
        aria-describedby=${[optional(props.describedBy), invalid() ? `${id}-input-error` : null].filter(Boolean).join(' ') || null}
        ref=${(el: HTMLInputElement) => (input = el)}
        @input=${(e: Event) => text.set((e.target as HTMLInputElement).value)}
        @change=${commitText}
        @keydown=${(e: KeyboardEvent) => e.key === 'Enter' && !isImeKey(e) && commitText()}
      />
    </div>
    ${props.name ? html`<input type="hidden" name=${props.name} .value=${value()} ?disabled=${flag(props.disabled)} />` : null}
    <p id=${`${id}-input-error`} class="mt-1 text-sm text-fg-danger" ?hidden=${!invalid()}>${errorText()}</p>
    <div popover="auto" role="dialog" aria-label=${t('color.dialog')} class=${POPUP} ref=${(el: HTMLElement) => (popup = el)} @toggle=${(e: Event) => (e as ToggleEvent).newState === 'closed' && open() && open.set(false)} @keydown=${(e: KeyboardEvent) => e.key === 'Escape' && (e.preventDefault(), open.set(false), swatchButton.focus())}>
      <div class="flex flex-col gap-3">
        <div class=${cx('h-10 overflow-hidden rounded-md ring-1 ring-inset ring-line', CHECKER)}><div class="size-full" style=${`background: ${value() || toHex(hslToRgb(hsl()))}`}></div></div>
        ${slider(t('color.hue'), 'h', 360, () => 'linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)')}
        ${slider(t('color.saturation'), 's', 100, () => `linear-gradient(to right, hsl(${hsl().h} 0% ${hsl().l}%), hsl(${hsl().h} 100% ${hsl().l}%))`)}
        ${slider(t('color.lightness'), 'l', 100, () => `linear-gradient(to right, #000, hsl(${hsl().h} ${hsl().s}% 50%), #fff)`)}
        ${props.alpha ? slider(t('color.alpha'), 'a', 1, () => `linear-gradient(to right, transparent, hsl(${hsl().h} ${hsl().s}% ${hsl().l}%))`, 0.01) : null}
        <div role="group" aria-label=${t('color.presets')} class="grid grid-cols-6 gap-1.5">${presets.map(preset => html`<button type="button" class=${SWATCH} style=${`background: ${preset}`} aria-label=${preset} aria-pressed=${value() === preset.toLowerCase() ? 'true' : 'false'} @click=${() => choose(preset)}></button>`)}</div>
        <div class="flex justify-end"><button type="button" class="rounded-md px-2.5 py-1 text-sm text-fg-muted cursor-pointer hover:bg-surface-sunken" @click=${() => (emitInput(''), emitChange(), open.set(false), swatchButton.focus())}>${t('color.clear')}</button></div>
      </div>
    </div>
  </div>`;

  // 誤りのある入力のままではフォームを送れないようにする
  effect(() => input.setCustomValidity(invalid() ? errorText() : ''));

  effect(() => {
    const isOpen = open();
    setPopoverOpen(popup, isOpen);
    if (!isOpen) return;
    placeFloating(popup, frame, 'bottom-start');
    popup.querySelector<HTMLElement>('input[type=range]')?.focus();
    onCleanup(followLayout(() => placeFloating(popup, frame, 'bottom-start')));
  });
  return node;
}
