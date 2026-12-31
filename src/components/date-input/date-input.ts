import { effect, html, onCleanup, signal, untrack } from '@hidemikimura/vanji';
import { calendarDays } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { ariaInvalid, flag, optional, textFrameClass, TEXT_AFFIX, TEXT_NATIVE, type ControlProps } from '../../internal/control';
import { checkHeld } from '../../internal/diagnostics';
import { currentLocale, t } from '../../internal/i18n';
import { isImeKey } from '../../internal/keyboard';
import { followLayout, setPopoverOpen } from '../../internal/overlay';
import { placeFloating } from '../../internal/position';
import { cx, uid, type MaybeReactive, model } from '../../internal/props';
import { Calendar } from './calendar';
import { clampDate, formatDateTime, fromValue, parseDateTime, parseRange, todayIso, toValue, type DateTimeParts, type IsoDate } from './date-utils';

export interface DateInputProps extends ControlProps {
  /** 値。日付 'YYYY-MM-DD'、time なら 'YYYY-MM-DDTHH:mm'、range なら '開始/終了'。書き込めるシグナルを渡すと双方向。 */
  value?: MaybeReactive<string>;
  /** 期間（開始と終了）を選ぶ。 */
  range?: boolean;
  /** 時刻（時・分）も選ぶ。 */
  time?: boolean;
  /** 選べる最初の日（YYYY-MM-DD）。 */
  min?: IsoDate;
  /** 選べる最後の日（YYYY-MM-DD）。 */
  max?: IsoDate;
  /** 空のときの文言（既定は今日の日付を書式の例にする）。 */
  placeholder?: string;
  /** 手入力させず、カレンダーからだけ選ばせる。 */
  pickerOnly?: boolean;
  /** 並べる月の数（1〜3）。 */
  months?: number;
  /** 分の刻み（既定 1）。 */
  minuteStep?: number;
  /** 週の最初の曜日（0 = 日曜）。 */
  firstDayOfWeek?: number;
  /** 値が確定したとき（カレンダーで選んだ・入力を確定した・クリアした）。 */
  onChange?: (value: string) => void;
}

const POPUP =
  'vj-date-popup fixed inset-auto m-0 border-0 bg-surface-overlay p-3 text-fg shadow-overlay ring-1 ring-inset ring-line [border-radius:var(--vj-radius-overlay)]';
const ICON_BUTTON = 'inline-flex size-7 shrink-0 items-center justify-center rounded-md cursor-pointer text-fg-muted hover:bg-surface-sunken outline-none focus-visible:ring-2 focus-visible:ring-focus';
const FOOT_BUTTON = 'rounded-md px-2.5 py-1 text-sm font-medium cursor-pointer hover:bg-surface-sunken outline-none focus-visible:ring-2 focus-visible:ring-focus';
const SELECT = 'rounded-md bg-surface px-2 py-1 text-sm ring-1 ring-inset ring-line-control';
const HOURS = 24;
const MINUTES = 60;
const pad = (n: number) => String(n).padStart(2, '0');

/** 値を開始と終了の部品に分ける（日付 1 つなら start だけ）。 */
export function splitValue(value: string, range: boolean): { start?: DateTimeParts; end?: DateTimeParts } {
  if (!value) return {};
  if (!range) return { start: fromValue(value) };
  const [a, b] = value.split('/');
  return { start: a ? fromValue(a) : undefined, end: b ? fromValue(b) : undefined };
}

/** 日付・日時・期間の入力。テキストで入力するか、カレンダーから選ぶ。 */
export function DateInput(props: DateInputProps = {}) {
  const id = props.id ?? uid('date');
  const popupId = `${id}-calendar`;
  const withTime = !!props.time;
  const range = !!props.range;
  const value = model(props.value, '');
  const text = signal('');
  const editing = signal(false);
  // 手入力の誤り（読めない・min / max の外）
  const inputError = signal<'format' | 'range' | null>(null);
  const open = signal(false);
  const picking = signal(false);
  const draft = signal<{ start?: DateTimeParts; end?: DateTimeParts }>({});
  const focused = signal<IsoDate>(todayIso());
  let frame!: HTMLElement;
  let input!: HTMLInputElement;
  let popup!: HTMLElement;
  let openButton!: HTMLButtonElement;

  const display = (v: string) => {
    const { start, end } = splitValue(v, range);
    const fmt = (p: DateTimeParts) => formatDateTime(p, currentLocale(), withTime);
    if (!start) return '';
    return range ? (end ? `${fmt(start)} 〜 ${fmt(end)}` : '') : fmt(start);
  };
  const inRange = (p: DateTimeParts) => (!props.min || p.date >= props.min) && (!props.max || p.date <= props.max);
  const errorText = () => {
    if (inputError() !== 'range') return t('date.invalid', { example: example() });
    const day = (iso: IsoDate) => formatDateTime({ date: iso }, currentLocale(), false);
    if (props.min && props.max) return t('date.outOfRange', { min: day(props.min), max: day(props.max) });
    return props.min ? t('date.tooEarly', { min: day(props.min) }) : t('date.tooLate', { max: day(props.max ?? '') });
  };
  const example = () => display(range ? `${todayIso()}/${todayIso()}` : withTime ? `${todayIso()}T09:00` : todayIso());
  const setValue = (next: string) => {
    inputError.set(null);
    editing.set(false);
    if (next === value()) return;
    value.set(next);
    props.onChange?.(next);
    checkHeld(props, { component: 'DateInput', prop: 'value', callbacks: 'onChange', source: props.value, next, handled: !!(props.onChange || props.name), fixed: true });
  };
  const order = (a: DateTimeParts, b: DateTimeParts): [DateTimeParts, DateTimeParts] => (toValue(a, true) <= toValue(b, true) ? [a, b] : [b, a]);
  const commitDraft = () => {
    const { start, end } = draft();
    if (!start || (range && !end)) return;
    if (!range) return setValue(toValue(start, withTime));
    const [a, b] = order(start, end!);
    setValue(`${toValue(a, withTime)}/${toValue(b, withTime)}`);
  };

  const commitText = () => {
    if (!editing()) return;
    const raw = text().trim();
    if (!raw) return setValue('');
    if (range) {
      const parsed = parseRange(raw);
      if (!parsed) return inputError.set('format');
      if (!parsed.every(inRange)) return inputError.set('range');
      const [a, b] = order(parsed[0], parsed[1]);
      return setValue(`${toValue(a, withTime)}/${toValue(b, withTime)}`);
    }
    const parsed = parseDateTime(raw);
    if (!parsed) return inputError.set('format');
    if (!inRange(parsed)) return inputError.set('range');
    setValue(toValue(parsed, withTime));
  };

  const openCalendar = () => {
    if (flag(props.disabled)) return;
    const current = splitValue(value(), range);
    draft.set(current);
    picking.set(false);
    focused.set(clampDate(current.start?.date ?? todayIso(), props.min, props.max));
    open.set(true);
  };
  const closeCalendar = (focusBack: boolean) => {
    open.set(false);
    if (focusBack) (props.pickerOnly ? input : openButton).focus();
  };
  const onSelectDate = (date: IsoDate) => {
    const time = (p?: DateTimeParts) => p?.time ?? '00:00';
    if (!range) {
      draft.set({ start: { date, time: time(draft().start) } });
      commitDraft();
      if (!withTime) closeCalendar(true);
      return;
    }
    if (!picking()) {
      draft.set({ start: { date, time: time(draft().start) }, end: undefined });
      picking.set(true);
      return;
    }
    const [a, b] = order(draft().start!, { date, time: time(draft().end) });
    draft.set({ start: a, end: b });
    picking.set(false);
    commitDraft();
    if (!withTime) closeCalendar(true);
  };
  const setTime = (which: 'start' | 'end', part: 'hour' | 'minute', n: number) => {
    const current = draft()[which];
    if (!current) return;
    const [h, m] = (current.time ?? '00:00').split(':');
    const nextTime = part === 'hour' ? `${pad(n)}:${m}` : `${h}:${pad(n)}`;
    draft.set({ ...draft(), [which]: { ...current, time: nextTime } });
    commitDraft();
  };

  const onKeydown = (event: KeyboardEvent) => {
    if (isImeKey(event)) return;
    if (event.key === 'Enter') commitText();
    else if (event.key === 'ArrowDown' && (event.altKey || props.pickerOnly)) {
      event.preventDefault();
      openCalendar();
    } else if (props.pickerOnly && event.key === ' ') {
      event.preventDefault();
      openCalendar();
    } else if (props.pickerOnly && (event.key === 'Backspace' || event.key === 'Delete')) {
      event.preventDefault();
      setValue('');
    }
  };
  const onTextInput = (event: Event) => {
    // pickerOnly は readonly にせず（readonly だと required が検証されない）、beforeinput で文字を止める。
    // それでも入った文字は、値の表示に戻す
    if (props.pickerOnly) {
      input.value = display(value());
      return;
    }
    // 先に文字を控えてから編集中にする（逆だと、表示の切り替えで入力中の文字が消える）
    text.set((event.target as HTMLInputElement).value);
    editing.set(true);
  };
  const onToggle = (event: Event) => {
    if ((event as ToggleEvent).newState === 'closed' && open()) open.set(false);
  };

  const timeSelect = (which: 'start' | 'end', label: string) => {
    const parts = () => (draft()[which]?.time ?? '00:00').split(':').map(Number);
    const step = Math.max(1, Math.round(props.minuteStep ?? 1));
    return html`<div class="flex items-center gap-2 text-sm"><span class="min-w-16 text-fg-muted">${label}</span>
      <select class=${SELECT} aria-label=${`${label} ${t('date.hour')}`} ?disabled=${!draft()[which]} .value=${String(parts()[0])} @change=${(e: Event) => setTime(which, 'hour', Number((e.target as HTMLSelectElement).value))}>${Array.from({ length: HOURS }, (_, h) => html`<option value=${String(h)}>${pad(h)}</option>`)}</select>
      <span aria-hidden="true">:</span>
      <select class=${SELECT} aria-label=${`${label} ${t('date.minute')}`} ?disabled=${!draft()[which]} .value=${String(parts()[1] - (parts()[1] % step))} @change=${(e: Event) => setTime(which, 'minute', Number((e.target as HTMLSelectElement).value))}>${Array.from({ length: Math.ceil(MINUTES / step) }, (_, i) => html`<option value=${String(i * step)}>${pad(i * step)}</option>`)}</select>
    </div>`;
  };

  const calendar = Calendar({
    selection: () => ({ start: draft().start?.date, end: range ? draft().end?.date : draft().start?.date }),
    focused,
    picking: () => picking(),
    months: props.months,
    firstDayOfWeek: props.firstDayOfWeek,
    min: props.min,
    max: props.max,
    onSelect: onSelectDate,
    onEscape: () => closeCalendar(true),
  });

  const node = html`<div class=${cx('vj-date-input relative', props.class)}>
    <div class=${textFrameClass({ ...props, invalid: () => flag(props.invalid) || !!inputError() }, 'items-center pr-1.5')} ref=${(el: HTMLElement) => (frame = el)}>
      <input
        class=${TEXT_NATIVE}
        id=${id}
        autocomplete="off"
        placeholder=${props.placeholder ?? example()}
        .value=${editing() ? text() : display(value())}
        inputmode=${props.pickerOnly ? 'none' : null}
        aria-readonly=${props.pickerOnly ? 'true' : null}
        ?disabled=${flag(props.disabled)}
        ?required=${flag(props.required)}
        aria-label=${optional(props.label)}
        aria-labelledby=${props.labelledBy ?? null}
        aria-invalid=${flag(props.invalid) || inputError() ? 'true' : ariaInvalid(props)}
        aria-describedby=${[optional(props.describedBy), inputError() ? `${id}-input-error` : null].filter(Boolean).join(' ') || null}
        aria-haspopup=${props.pickerOnly ? 'dialog' : null}
        aria-expanded=${props.pickerOnly ? String(open()) : null}
        ref=${(el: HTMLInputElement) => (input = el)}
        @beforeinput=${(e: InputEvent) => props.pickerOnly && e.preventDefault()}
        @input=${onTextInput}
        @change=${commitText}
        @blur=${commitText}
        @keydown=${onKeydown}
        @click=${() => props.pickerOnly && openCalendar()}
      />
      <span class=${TEXT_AFFIX}><button type="button" class=${ICON_BUTTON} aria-label=${t('date.openCalendar')} aria-haspopup="dialog" aria-expanded=${String(open())} aria-controls=${popupId} ?disabled=${flag(props.disabled)} ref=${(el: HTMLButtonElement) => (openButton = el)} @click=${() => (open() ? closeCalendar(false) : openCalendar())}>${renderIcon(calendarDays, 'size-5')}</button></span>
    </div>
    ${props.name ? html`<input type="hidden" name=${props.name} .value=${value()} ?disabled=${flag(props.disabled)} />` : null}
    <p id=${`${id}-input-error`} class="mt-1 text-sm text-fg-danger" ?hidden=${!inputError()}>${errorText()}</p>
    <div popover="auto" id=${popupId} role="dialog" aria-modal="false" aria-label=${t('date.calendar')} class=${POPUP} ref=${(el: HTMLElement) => (popup = el)} @toggle=${onToggle}>
      ${calendar}
      <p class="m-0 mt-2 text-sm text-fg-accent" aria-live="polite">${picking() ? t('date.pickEnd') : ''}</p>
      ${withTime ? html`<div class="mt-3 flex flex-col gap-2 border-t border-line-divider pt-3">${range ? [timeSelect('start', t('date.startTime')), timeSelect('end', t('date.endTime'))] : timeSelect('start', t('date.time'))}</div>` : null}
      <div class="mt-3 flex items-center justify-between gap-2 border-t border-line-divider pt-3">
        <button type="button" class=${cx(FOOT_BUTTON, 'text-fg-link')} @click=${() => (focused.set(clampDate(todayIso(), props.min, props.max)), onSelectDate(clampDate(todayIso(), props.min, props.max)))}>${t('date.today')}</button>
        <span class="flex gap-1">
          <button type="button" class=${cx(FOOT_BUTTON, 'text-fg-muted')} @click=${() => (setValue(''), draft.set({}), closeCalendar(true))}>${t('date.clear')}</button>
          ${withTime ? html`<button type="button" class=${cx(FOOT_BUTTON, 'text-fg-accent')} @click=${() => closeCalendar(true)}>${t('date.done')}</button>` : null}
        </span>
      </div>
    </div>
  </div>`;

  // 誤りのある入力のままではフォームを送れないようにする
  effect(() => input.setCustomValidity(inputError() ? errorText() : ''));

  effect(() => {
    const isOpen = open();
    setPopoverOpen(popup, isOpen);
    if (!isOpen) return;
    placeFloating(popup, frame, 'bottom-start');
    popup.querySelector<HTMLElement>(`[data-date="${untrack(focused)}"]`)?.focus();
    onCleanup(followLayout(() => placeFloating(popup, frame, 'bottom-start')));
  });
  return node;
}
