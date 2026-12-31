import { computed, each, effect, html, onCleanup, signal } from '@hidemikimura/vanji';
import { chevronUpDown, xMark } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { ariaInvalid, flag, optional, textFrameClass, TEXT_NATIVE, type ControlProps } from '../../internal/control';
import { checkHeld } from '../../internal/diagnostics';
import { t } from '../../internal/i18n';
import { isImeKey } from '../../internal/keyboard';
import { followLayout, setPopoverOpen } from '../../internal/overlay';
import { placeFloating } from '../../internal/position';
import { cx, read, uid, type MaybeReactive, model } from '../../internal/props';
import { hiddenValues } from '../../internal/form-values';
import { matchText, type MatchMode } from '../../internal/text-match';
import { chipList } from './chips';

export interface ComboboxOption {
  value: string;
  label: string;
  /** 読みなど、絞り込みで一致させる追加の語（空白・カンマ区切り。'とうきょう tokyo'）。 */
  keywords?: string;
  /** 見出しでまとめるグループ名。 */
  group?: string;
  disabled?: boolean;
}

export interface ComboboxProps extends ControlProps {
  /** 選択肢（{ value, label, keywords?, group?, disabled? } の配列）。 */
  options?: MaybeReactive<readonly ComboboxOption[]>;
  /** 選んでいる値（1 つ選ぶとき）。書き込めるシグナルを渡すと双方向。 */
  value?: MaybeReactive<string>;
  /** 選んでいる値（multiple のとき）。書き込めるシグナルを渡すと双方向。 */
  values?: MaybeReactive<readonly string[]>;
  /** 複数を選ぶ（選んだ項目はチップで並ぶ。値は values）。 */
  multiple?: boolean;
  /** 未選択のときに出す文言。 */
  placeholder?: string;
  /** 選択を解除するボタンを出す。 */
  clearable?: boolean;
  /** 一致のさせ方（既定 contains）。 */
  match?: MatchMode;
  /** 独自の絞り込み。 */
  filter?: (option: ComboboxOption, query: string) => boolean;
  /** 入力した文字から候補を取得する（サーバーへの問い合わせなど）。古い問い合わせは signal で中止される。 */
  load?: (query: string, signal: AbortSignal) => Promise<readonly ComboboxOption[]>;
  /** load を呼ぶまでの待ち時間（既定 250ms）。 */
  loadDelay?: number;
  /** load を呼ぶ最小の文字数（既定 0）。 */
  loadMinLength?: number;
  /** 一覧にない文字を項目として追加できる。onCreate で項目を作る（省略すると文字がそのまま値）。 */
  creatable?: boolean;
  /** 一覧にない文字から項目を作る（サーバーに登録して値を受け取るなど）。失敗したら例外を投げるか、拒否された Promise を返す（項目は追加されない）。 */
  onCreate?: (text: string) => ComboboxOption | Promise<ComboboxOption>;
  /** 選べる数の上限（multiple）。 */
  maxItems?: number;
  /** 選んだ項目（チップ）を並べ替えられる（multiple）。Alt + ← →、またはドラッグ。 */
  reorderable?: boolean;
  /** 選択が変わったとき（最初の値と、すべての値）。 */
  onChange?: (value: string, values: string[]) => void;
  /** チップを並べ替えたとき。 */
  onReorder?: (values: string[]) => void;
  /** 入力した文字が変わったとき。 */
  onSearch?: (query: string) => void;
}

type Row = { kind: 'group'; key: string; label: string } | { kind: 'option'; key: string; option: ComboboxOption } | { kind: 'create'; key: string; text: string };

const LIST =
  'vj-combobox-list fixed inset-auto m-0 max-h-[min(20rem,50dvh)] overflow-auto border-0 bg-surface-overlay p-1 text-sm text-fg shadow-overlay ring-1 ring-inset ring-line [border-radius:var(--vj-radius-overlay)]';
const OPTION = 'flex cursor-default items-center gap-2 rounded-md px-2.5 py-1.5 select-none';
const ICON_BUTTON = 'inline-flex size-6 shrink-0 items-center justify-center rounded-md cursor-pointer text-fg-muted hover:bg-surface-sunken outline-none focus-visible:ring-2 focus-visible:ring-focus';
const CHIP = 'inline-flex h-6 max-w-full items-center gap-0.5 rounded-sm bg-surface-sunken ps-2 pe-0.5 text-sm text-fg';
const DEFAULT_LOAD_DELAY = 250;

/** 絞り込みできるセレクト（WAI-ARIA の combobox）。 */
export function Combobox(props: ComboboxProps) {
  const id = props.id ?? uid('combobox');
  const listId = `${id}-list`;
  const single = model(props.value, '');
  const many = model<readonly string[]>(props.values, []);
  const selected = (): readonly string[] => (props.multiple ? many() : single() ? [single()] : []);
  const query = signal('');
  const editing = signal(false);
  const open = signal(false);
  const active = signal(-1);
  const loaded = signal<readonly ComboboxOption[] | null>(null);
  const loading = signal(false);
  const loadError = signal(false);
  const created = signal<readonly ComboboxOption[]>([]);
  const creating = signal(false);
  const createError = signal<string | null>(null);
  const known = new Map<string, ComboboxOption>();

  const allOptions = computed(() => {
    const list = [...(loaded() ?? read(props.options) ?? []), ...created()];
    for (const option of list) known.set(option.value, option);
    return list;
  });
  // いまの選択肢を先に読む（名前が変われば、欄のラベルも追従する）。known は、load で一覧から外れた項目の名前を残すため
  const labelOf = (value: string) => allOptions().find(o => o.value === value)?.label ?? known.get(value)?.label ?? value;
  const atMax = () => !!props.multiple && props.maxItems !== undefined && many().length >= props.maxItems;
  const matches = (option: ComboboxOption) => (props.filter ? props.filter(option, query()) : props.load ? true : matchText(query(), option.label, option.keywords, props.match));
  const rows = computed<Row[]>(() => {
    const visible = allOptions().filter(matches);
    const out: Row[] = [];
    let group: string | undefined;
    for (const option of visible) {
      if (option.group && option.group !== group) out.push({ kind: 'group', key: `g:${option.group}`, label: option.group });
      group = option.group;
      out.push({ kind: 'option', key: `o:${option.value}`, option });
    }
    const text = query().trim();
    if (props.creatable && text && !allOptions().some(o => o.label === text)) out.push({ kind: 'create', key: `c:${text}`, text });
    return out;
  });
  const choices = () => rows().filter(row => row.kind !== 'group');
  const isDisabled = (row: Row) => row.kind === 'option' && (!!row.option.disabled || (atMax() && !selected().includes(row.option.value)));
  const optionId = (index: number) => `${id}-option-${index}`;
  const indexOf = (row: Row) => choices().findIndex(r => r.key === row.key);
  const isSelectedRow = (row: Row) => row.kind === 'option' && selected().includes(row.option.value);

  let frame!: HTMLElement;
  let input!: HTMLInputElement;
  let list!: HTMLElement;
  const announcement = signal('');

  const commit = () => {
    const values = [...selected()];
    props.onChange?.(values[0] ?? '', values);
    const prop = props.multiple ? 'values' : 'value';
    checkHeld(props, { component: 'Combobox', prop, callbacks: 'onChange', source: props[prop], next: props.multiple ? values : (values[0] ?? ''), handled: !!(props.onChange || props.name), fixed: true });
  };
  const choose = (option: ComboboxOption) => {
    if (option.disabled) return;
    if (props.multiple) {
      const current = many();
      if (current.includes(option.value)) many.set(current.filter(v => v !== option.value));
      else if (!atMax()) many.set([...current, option.value]);
      query.set('');
    } else {
      single.set(option.value);
      editing.set(false);
      query.set('');
      open.set(false);
    }
    commit();
  };
  const create = async (text: string) => {
    creating.set(true);
    createError.set(null);
    try {
      const option = props.onCreate ? await props.onCreate(text) : { value: text, label: text };
      created.update(list => [...list, option]);
      choose(option);
    } catch {
      // 作れなかったときは追加せず、一覧と読み上げで知らせる
      const message = t('combobox.createError', { text });
      createError.set(message);
      announcement.set(message);
    } finally {
      creating.set(false);
    }
  };
  const pick = (row: Row | undefined) => {
    if (!row || isDisabled(row) || creating()) return;
    if (row.kind === 'option') choose(row.option);
    else if (row.kind === 'create') void create(row.text);
  };
  const removeValue = (value: string) => {
    many.set(many().filter(v => v !== value));
    commit();
    input.focus();
  };
  const chipControls = chipList({
    values: () => many(),
    reorder: next => {
      many.set(next);
      props.onReorder?.(next);
      commit();
    },
    remove: value => {
      many.set(many().filter(v => v !== value));
      commit();
    },
    labelOf,
    reorderable: !!props.reorderable,
    focusInput: () => input.focus(),
    announce: text => announcement.set(text),
  });
  const clear = () => {
    if (props.multiple) many.set([]);
    else single.set('');
    query.set('');
    commit();
    input.focus();
  };
  const move = (delta: number) => {
    const list = choices();
    if (!list.length) return active.set(-1);
    let next = active();
    for (let i = 0; i < list.length; i++) {
      next = (next + delta + list.length) % list.length;
      if (!isDisabled(list[next])) break;
    }
    active.set(next);
    document.getElementById(optionId(next))?.scrollIntoView?.({ block: 'nearest' });
  };

  const onInput = (event: Event) => {
    const text = (event.target as HTMLInputElement).value;
    // 先に文字を控えてから編集中にする（逆だと、表示の切り替えで入力欄が一度空になり、IME の変換中の文字が二重になる）
    query.set(text);
    editing.set(true);
    createError.set(null);
    announcement.set('');
    active.set(-1);
    open.set(true);
    props.onSearch?.(text);
  };
  const onKeydown = (event: KeyboardEvent) => {
    if (isImeKey(event)) return;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        event.preventDefault();
        if (!open()) open.set(true);
        move(event.key === 'ArrowDown' ? 1 : -1);
        return;
      case 'Enter':
        if (!open() || active() < 0) return;
        event.preventDefault();
        pick(choices()[active()]);
        return;
      case 'Escape':
        if (open()) {
          event.preventDefault();
          open.set(false);
        } else if (query()) {
          query.set('');
          editing.set(false);
        }
        return;
      case 'ArrowLeft':
        if (props.multiple && many().length && input.selectionStart === 0 && input.selectionEnd === 0) {
          event.preventDefault();
          chipControls.focusLast();
        }
        return;
      case 'Backspace':
        if (props.multiple && !query() && many().length) removeValue(many()[many().length - 1]);
        return;
      case 'Tab':
        open.set(false);
    }
  };
  const onFocusOut = (event: FocusEvent) => {
    const next = event.relatedTarget as Node | null;
    if (next && (frame.contains(next) || list.contains(next))) return;
    open.set(false);
    editing.set(false);
    query.set('');
  };

  // load: 入力が止まってから取得し、古い取得は中止する
  if (props.load) {
    const load = props.load;
    effect(() => {
      const q = query();
      if (!open()) return;
      if (q.length < (props.loadMinLength ?? 0)) {
        loaded.set([]);
        return;
      }
      const controller = new AbortController();
      const timer = setTimeout(() => {
        loading.set(true);
        loadError.set(false);
        load(q, controller.signal).then(
          options => !controller.signal.aborted && (loaded.set(options), loading.set(false)),
          () => !controller.signal.aborted && (loadError.set(true), loading.set(false)),
        );
      }, props.loadDelay ?? DEFAULT_LOAD_DELAY);
      onCleanup(() => (clearTimeout(timer), controller.abort()));
    });
  }

  const inputValue = () => (props.multiple || editing() ? query() : labelOf(single()));
  const status = () => {
    if (loading() || creating()) return t('combobox.loading');
    if (createError()) return createError();
    if (loadError()) return t('combobox.loadError');
    if (props.load && query().length < (props.loadMinLength ?? 0)) return t('combobox.typeToSearch', { min: props.loadMinLength ?? 0 });
    if (!choices().length) return t('combobox.noResults');
    if (atMax()) return t('combobox.maxReached', { max: props.maxItems ?? 0 });
    return '';
  };
  const node = html`<div class=${cx('vj-combobox relative', props.class)} @focusout=${onFocusOut}>
    <div class=${textFrameClass(props, 'flex-wrap items-center gap-1 py-1 pr-1.5')} ref=${(el: HTMLElement) => (frame = el)} @click=${(e: MouseEvent) => e.target === frame && input.focus()}>
      ${props.multiple ? html`<span class="contents" role="list" aria-label=${t('combobox.selectedList')} ref=${chipControls.ref}>${each(many(), value => html`<span
        data-chip=${value}
        role="listitem"
        tabindex="-1"
        aria-describedby=${`${id}-chip-hint`}
        class=${cx(CHIP, 'outline-none focus-visible:ring-2 focus-visible:ring-focus', props.reorderable && 'cursor-grab select-none [-webkit-touch-callout:none]', chipControls.dragging() === value && 'opacity-40', chipControls.lineBefore(value) && 'shadow-[-3px_0_0_0_var(--vj-color-ring-focus)]')}
        @keydown=${(e: KeyboardEvent) => chipControls.onKeydown(value, e)}
        @pointerdown=${(e: PointerEvent) => chipControls.onPointerDown(value, e)}
      ><span class="truncate">${labelOf(value)}</span><button type="button" tabindex="-1" class=${cx(ICON_BUTTON, 'size-5')} aria-label=${t('combobox.remove', { label: labelOf(value) })} @click=${() => removeValue(value)}>${renderIcon(xMark, 'size-3.5')}</button></span>`)}</span>` : null}
      <input
        class=${cx(TEXT_NATIVE, 'min-w-16')}
        id=${id}
        role="combobox"
        autocomplete="off"
        aria-autocomplete="list"
        aria-controls=${listId}
        aria-expanded=${open() ? 'true' : 'false'}
        aria-activedescendant=${open() && active() >= 0 ? optionId(active()) : null}
        aria-label=${optional(props.label)}
        aria-labelledby=${props.labelledBy ?? null}
        aria-invalid=${ariaInvalid(props)}
        aria-describedby=${optional(props.describedBy)}
        placeholder=${selected().length && props.multiple ? null : props.placeholder ?? null}
        .value=${inputValue()}
        ?disabled=${flag(props.disabled)}
        ?required=${flag(props.required) && !selected().length}
        ref=${(el: HTMLInputElement) => (input = el)}
        @input=${onInput}
        @keydown=${onKeydown}
        @click=${() => open.set(true)}
      />
      ${props.clearable ? html`<button type="button" tabindex="-1" class=${cx(ICON_BUTTON, !selected().length && 'invisible')} aria-label=${t('combobox.clear')} @click=${clear}>${renderIcon(xMark, 'size-4')}</button>` : null}
      <button type="button" tabindex="-1" class=${ICON_BUTTON} aria-label=${t('combobox.toggle')} @click=${() => (open.set(!open()), input.focus())}>${renderIcon(chevronUpDown, 'size-5')}</button>
    </div>
    ${props.name ? hiddenValues(props.name, () => (props.multiple ? many() : [single()]), () => flag(props.disabled)) : null}
    <div popover="manual" id=${listId} role="listbox" class=${LIST} aria-multiselectable=${props.multiple ? 'true' : null} aria-busy=${loading() || creating() ? 'true' : null} ref=${(el: HTMLElement) => (list = el)} @pointerdown=${(e: PointerEvent) => e.preventDefault()}>${each(rows(), row =>
      row.kind === 'group'
        ? html`<div role="presentation" class="px-2.5 pt-2 pb-1 text-xs font-semibold text-fg-muted">${row.label}</div>`
        : html`<div
            role="option"
            id=${optionId(indexOf(row))}
            class=${cx(OPTION, active() === indexOf(row) && 'bg-item-hover', isDisabled(row) ? 'opacity-(--vj-opacity-disabled)' : 'cursor-pointer')}
            aria-selected=${isSelectedRow(row) ? 'true' : 'false'}
            aria-disabled=${isDisabled(row) ? 'true' : null}
            @click=${() => pick(row)}
            @pointermove=${() => active() !== indexOf(row) && active.set(indexOf(row))}
          ><span class=${cx('size-4 shrink-0 text-icon-accent', !isSelectedRow(row) && 'invisible')} aria-hidden="true">✓</span>${row.kind === 'option' ? row.option.label : t('combobox.create', { text: row.text })}</div>`, { key: 'key' })}<div class=${status() ? 'px-2.5 py-1.5 text-fg-muted' : 'hidden'}>${status()}</div></div>
    <span class="sr-only" role="status" aria-live="polite">${announcement() || (open() && choices().length ? t('combobox.results', { count: choices().length }) : '')}</span>
    ${props.multiple ? html`<span id=${`${id}-chip-hint`} class="sr-only">${props.reorderable ? t('combobox.reorderHint') : t('combobox.chipHint')}</span>` : null}
  </div>`;

  // 送るのは隠し入力の値なので、選ばずに文字だけ入れたときも必須を満たさないようにする
  effect(() => input.setCustomValidity(flag(props.required) && !selected().length && query() ? t('combobox.required') : ''));

  effect(() => {
    const isOpen = open() && !flag(props.disabled);
    setPopoverOpen(list, isOpen);
    if (!isOpen) return active.set(-1);
    list.style.width = `${frame.getBoundingClientRect().width}px`;
    placeFloating(list, frame, 'bottom-start');
    onCleanup(followLayout(() => placeFloating(list, frame, 'bottom-start')));
  });
  return node;
}
