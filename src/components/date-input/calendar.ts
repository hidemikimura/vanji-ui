import { computed, effect, html, signal, type Signal } from '@hidemikimura/vanji';
import { chevronLeft, chevronRight } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { currentLocale, t } from '../../internal/i18n';
import { cx } from '../../internal/props';
import { addDays, addMonths, clampDate, daysInMonth, fromIso, monthGrid, monthLabel, todayIso, toIso, weekday, weekdayLabels, type IsoDate } from './date-utils';

export interface CalendarSelection {
  start?: IsoDate;
  end?: IsoDate;
}

export interface CalendarProps {
  /** 選んでいる日（期間なら開始と終了）。 */
  selection: () => CalendarSelection;
  /** フォーカスのある日。表示する月もこれで決まる。 */
  focused: Signal<IsoDate>;
  /** 期間の終了を選んでいる途中（開始からホバー中の日までを強調する）。 */
  picking?: () => boolean;
  /** 並べる月の数（1〜3）。 */
  months?: number;
  /** 週の最初の曜日（0 = 日曜）。 */
  firstDayOfWeek?: number;
  /** 選べる最初の日（YYYY-MM-DD）。 */
  min?: IsoDate;
  /** 選べる最後の日（YYYY-MM-DD）。 */
  max?: IsoDate;
  /** 日を選んだとき（クリック・Enter・Space）。 */
  onSelect: (date: IsoDate) => void;
  /** Esc が押されたとき。 */
  onEscape?: () => void;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const NAV_BUTTON = 'inline-flex size-8 items-center justify-center rounded-md cursor-pointer text-fg-muted hover:bg-surface-sunken outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-(--vj-opacity-disabled) disabled:cursor-not-allowed';
const DAY = 'inline-flex size-9 items-center justify-center rounded-md text-sm tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-focus';
const MAX_MONTHS = 3;
const MONTHS_IN_YEAR = 12;
/** 範囲（min / max）がないときに、年の選択欄に出す前後の年数。 */
const YEARS_BEFORE = 100;
const YEARS_AFTER = 20;
const HEADER_SELECT = 'cursor-pointer rounded-md bg-transparent py-1 ps-1.5 pe-1 text-sm font-semibold text-fg hover:bg-surface-sunken outline-none focus-visible:ring-2 focus-visible:ring-focus';

/** その言語で年が月より先に来るか（日本語は 2026年12月、英語は December 2026）。 */
const yearBeforeMonth = (locale: string): boolean => {
  const parts = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' }).formatToParts(new Date(Date.UTC(2000, 0, 1)));
  return parts.findIndex(p => p.type === 'year') < parts.findIndex(p => p.type === 'month');
};
const DAYS_IN_WEEK = 7;

/** 月のカレンダー（WAI-ARIA の date picker の grid）。矢印キー・PageUp / PageDown（Shift で年）・Home / End。 */
export function Calendar(props: CalendarProps) {
  const months = Math.min(MAX_MONTHS, Math.max(1, Math.round(props.months ?? 1)));
  const firstDay = ((props.firstDayOfWeek ?? 0) % DAYS_IN_WEEK + DAYS_IN_WEEK) % DAYS_IN_WEEK;
  const hovered = signal<IsoDate | undefined>(undefined);
  const today = todayIso();
  /** 表示の起点の月（フォーカスのある日が見える範囲から外れたときだけ動かす）。 */
  const anchor = signal(props.focused().slice(0, 7));
  const visibleMonths = computed(() => {
    return Array.from({ length: months }, (_, i) => fromIso(addMonths(`${anchor()}-01`, i))).map(d => ({ year: d.year, month: d.month }));
  });
  effect(() => {
    const ym = props.focused().slice(0, 7);
    const first = anchor();
    const last = addMonths(`${first}-01`, months - 1).slice(0, 7);
    if (ym < first) anchor.set(ym);
    else if (ym > last) anchor.set(addMonths(`${ym}-01`, -(months - 1)).slice(0, 7));
  });

  const disabled = (date: IsoDate) => (!!props.min && date < props.min) || (!!props.max && date > props.max);
  const ends = (date: IsoDate) => {
    const { start, end } = props.selection();
    return date === start || date === end;
  };
  const inRange = (date: IsoDate) => {
    const { start, end } = props.selection();
    const last = props.picking?.() ? hovered() : end;
    if (!start || !last) return false;
    const [a, b] = start <= last ? [start, last] : [last, start];
    return date > a && date < b;
  };
  const move = (date: IsoDate) => props.focused.set(clampDate(date, props.min, props.max));
  const select = (date: IsoDate) => {
    if (disabled(date)) return;
    props.focused.set(date);
    props.onSelect(date);
  };

  let root!: HTMLElement;
  const onKeydown = (event: KeyboardEvent) => {
    const date = props.focused();
    const offsetToWeekStart = (weekday(date) - firstDay + DAYS_IN_WEEK) % DAYS_IN_WEEK;
    const keys: Record<string, () => IsoDate> = {
      ArrowLeft: () => addDays(date, -1),
      ArrowRight: () => addDays(date, 1),
      ArrowUp: () => addDays(date, -DAYS_IN_WEEK),
      ArrowDown: () => addDays(date, DAYS_IN_WEEK),
      Home: () => addDays(date, -offsetToWeekStart),
      End: () => addDays(date, DAYS_IN_WEEK - 1 - offsetToWeekStart),
      PageUp: () => addMonths(date, event.shiftKey ? -12 : -1),
      PageDown: () => addMonths(date, event.shiftKey ? 12 : 1),
    };
    if (keys[event.key]) {
      event.preventDefault();
      move(keys[event.key]());
      // 更新は同期的に終わっているので、そのまま新しい日へフォーカスを移せる（月が作り直されても）
      root.querySelector<HTMLElement>(`[data-date="${props.focused()}"]`)?.focus();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      select(date);
    } else if (event.key === 'Escape' && props.onEscape) {
      event.preventDefault();
      event.stopPropagation();
      props.onEscape();
    }
  };
  const dayCell = (date: IsoDate | null) =>
    date === null
      ? html`<td role="gridcell"></td>`
      : html`<td role="gridcell" aria-selected=${ends(date) ? 'true' : 'false'} class=${inRange(date) ? 'bg-surface-accent' : ''}><button
          type="button"
          data-date=${date}
          tabindex=${props.focused() === date ? '0' : '-1'}
          aria-label=${new Intl.DateTimeFormat(currentLocale(), { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))}
          aria-current=${date === today ? 'date' : null}
          ?disabled=${disabled(date)}
          class=${cx(DAY, ends(date) ? 'bg-primary-600 font-semibold text-fg-on-primary' : 'text-fg hover:bg-item-hover', date === today && !ends(date) && 'font-semibold text-fg-accent', disabled(date) ? 'cursor-not-allowed opacity-(--vj-opacity-disabled)' : 'cursor-pointer')}
          @click=${() => select(date)}
          @pointerenter=${() => hovered.set(date)}
        >${String(fromIso(date).day)}</button></td>`;

  /** 見出しの月・年の選択欄（最初の月だけ）。選ぶとその月へ移る。 */
  const jumpTo = (year: number, month: number) => {
    const { day } = fromIso(props.focused());
    props.focused.set(clampDate(toIso(year, month, Math.min(day, daysInMonth(year, month))), props.min, props.max));
  };
  const yearRange = (year: number) => {
    const from = props.min ? fromIso(props.min).year : year - YEARS_BEFORE;
    const to = props.max ? fromIso(props.max).year : year + YEARS_AFTER;
    return Array.from({ length: to - from + 1 }, (_, i) => from + i);
  };
  const monthDisabled = (year: number, month: number) =>
    (!!props.min && toIso(year, month, daysInMonth(year, month)) < props.min) || (!!props.max && toIso(year, month, 1) > props.max);
  const monthYearSelects = (view: { year: number; month: number }) => {
    const yearSelect = html`<select class=${HEADER_SELECT} aria-label=${t('date.year')} .value=${String(view.year)} @change=${(e: Event) => jumpTo(Number((e.target as HTMLSelectElement).value), view.month)}>${yearRange(view.year).map(y => html`<option value=${String(y)}>${new Intl.DateTimeFormat(currentLocale(), { year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, 0, 1)))}</option>`)}</select>`;
    const monthSelect = html`<select class=${HEADER_SELECT} aria-label=${t('date.month')} .value=${String(view.month)} @change=${(e: Event) => jumpTo(view.year, Number((e.target as HTMLSelectElement).value))}>${Array.from({ length: MONTHS_IN_YEAR }, (_, i) => i + 1).map(m => html`<option value=${String(m)} ?disabled=${monthDisabled(view.year, m)}>${new Intl.DateTimeFormat(currentLocale(), { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2000, m - 1, 1)))}</option>`)}</select>`;
    const yearFirst = yearBeforeMonth(currentLocale());
    return html`<span class="flex items-center gap-1"><span class="sr-only" aria-live="polite">${monthLabel(view.year, view.month, currentLocale())}</span>${yearFirst ? [yearSelect, monthSelect] : [monthSelect, yearSelect]}</span>`;
  };

  const monthView = (view: { year: number; month: number }, index: number) =>
    html`<div class="flex flex-col gap-2">
      <div class="flex h-8 items-center justify-between gap-2">
        ${index === 0 ? html`<button type="button" class=${NAV_BUTTON} aria-label=${t('date.previousMonth')} @click=${() => move(addMonths(props.focused(), -1))}>${renderIcon(chevronLeft, 'size-5')}</button>` : html`<span class="size-8"></span>`}
        ${index === 0 ? monthYearSelects(view) : html`<span class="text-sm font-semibold text-fg">${monthLabel(view.year, view.month, currentLocale())}</span>`}
        ${index === months - 1 ? html`<button type="button" class=${NAV_BUTTON} aria-label=${t('date.nextMonth')} @click=${() => move(addMonths(props.focused(), 1))}>${renderIcon(chevronRight, 'size-5')}</button>` : html`<span class="size-8"></span>`}
      </div>
      <table role="grid" class="border-collapse" aria-label=${monthLabel(view.year, view.month, currentLocale())}>
        <thead><tr>${weekdayLabels(currentLocale(), firstDay, 'narrow').map((label, i) => html`<th scope="col" class="size-9 text-xs font-medium text-fg-muted" abbr=${weekdayLabels(currentLocale(), firstDay, 'long')[i]}>${label}</th>`)}</tr></thead>
        <tbody>${monthGrid(view.year, view.month, firstDay).map(week => html`<tr>${week.map(dayCell)}</tr>`)}</tbody>
      </table>
    </div>`;

  return html`<div class=${cx('vj-calendar flex gap-6', props.class)} ref=${(el: HTMLElement) => (root = el)} @keydown=${onKeydown} @pointerleave=${() => hovered.set(undefined)}>${visibleMonths().map(monthView)}</div>`;
}
