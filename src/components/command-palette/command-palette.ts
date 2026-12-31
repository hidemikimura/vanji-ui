import { computed, each, effect, html, onCleanup, signal } from '@hidemikimura/vanji';
import { magnifyingGlass } from '../../icons/heroicons';
import { renderIcon } from '../../icons/render';
import { t } from '../../internal/i18n';
import { isImeKey } from '../../internal/keyboard';
import { cx, read, uid, type Content, type MaybeReactive, model } from '../../internal/props';
import { matchText, normalizeText } from '../../internal/text-match';
import { modal } from '../dialog/dialog';

export interface Command {
  /** onSelect に渡す値（一覧の中で一意）。 */
  value: string;
  /** 名前（検索の対象）。 */
  label: string;
  /** 読みなど、検索で一致させる追加の語。 */
  keywords?: string;
  /** まとまりの見出し（同じ group は続けて並べる）。 */
  group?: string;
  /** 名前の前に出すアイコン。 */
  icon?: Content;
  /** 表示するショートカット（'⌘K' など。押しても動かない）。 */
  shortcut?: string;
  /** 選ぶとこのアドレスへ移動する。 */
  href?: string;
  /** 選べなくする（矢印キーでは飛ばす）。 */
  disabled?: boolean;
  /** このコマンドが選ばれたとき。 */
  onSelect?: () => void;
}

export interface CommandPaletteProps {
  /** 開いているか。書き込めるシグナルを渡すと双方向。 */
  open: MaybeReactive<boolean>;
  /** コマンドの一覧（入力に合わせて、この中を絞り込む）。 */
  commands?: MaybeReactive<readonly Command[]>;
  /** サーバーで探す。入力が止まってから呼ぶ。 */
  load?: (query: string, signal: AbortSignal) => readonly Command[] | Promise<readonly Command[]>;
  /** 入力が止まってから load を呼ぶまでのミリ秒（既定 250）。 */
  loadDelay?: number;
  /** load を呼ぶ最小の文字数（既定 0）。 */
  loadMinLength?: number;
  /** 開閉のショートカット（'mod+k' など。mod は macOS で ⌘、ほかで Ctrl）。 */
  hotkey?: string;
  /** パレットの名前（既定「コマンド」）。 */
  label?: string;
  /** 入力欄のプレースホルダー（既定「コマンドやページを検索」）。 */
  placeholder?: string;
  /** 選ばれたとき。false を返すと閉じない・移動しない。 */
  onSelect?: (value: string, command: Command) => boolean | void;
  /** href の移動の仕方（ルーターと組み合わせるとき）。既定は location.assign。 */
  navigate?: (href: string) => void;
}

const LOOK = {
  dialog: 'vj-command-palette mx-auto mt-[12dvh] mb-auto w-[min(calc(100vw-2rem),36rem)] max-w-none overflow-visible border-0 bg-transparent p-0 text-fg backdrop:bg-backdrop',
  panel: 'flex max-h-[min(32rem,70dvh)] flex-col overflow-hidden bg-surface-overlay shadow-overlay ring-1 ring-inset ring-line [border-radius:var(--vj-radius-overlay)]',
  body: 'flex min-h-0 flex-col',
};
const OPTION = 'flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm select-none';
const DEFAULT_LOAD_DELAY = 250;
const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
const EDITABLE = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

/** 文字を入力できる場所か（そこではショートカットを横取りしない）。 */
export const isEditableTarget = (target: EventTarget | null): boolean =>
  target instanceof Element && (target.closest(EDITABLE) !== null || (target as HTMLElement).isContentEditable === true);

/** 'mod+k' のような指定にキーが合うか。 */
export function matchesHotkey(hotkey: string, event: Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'>, mac = isMac()): boolean {
  const parts = hotkey.toLowerCase().split('+').map(p => p.trim());
  const keyName = parts.at(-1);
  const has = (name: string) => parts.includes(name);
  const mod = has('mod');
  const wantMeta = has('meta') || (mod && mac);
  const wantCtrl = has('ctrl') || (mod && !mac);
  return event.key.toLowerCase() === keyName && event.metaKey === wantMeta && event.ctrlKey === wantCtrl && event.altKey === has('alt') && event.shiftKey === has('shift');
}

/** 名前の先頭に一致するものを先に並べる。 */
export function rankCommands(commands: readonly Command[], query: string): Command[] {
  const q = normalizeText(query);
  const hits = commands.filter(c => matchText(query, c.label, c.keywords));
  if (!q) return hits;
  const starts = (c: Command) => normalizeText(c.label).startsWith(q);
  return [...hits.filter(starts), ...hits.filter(c => !starts(c))];
}

/** コマンドパレット。どこからでも、ページや操作を名前で探して実行する。 */
export function CommandPalette(props: CommandPaletteProps) {
  const id = uid('command');
  const open = model(props.open, false);
  const query = signal('');
  const active = signal(0);
  const loaded = signal<readonly Command[] | null>(null);
  const loading = signal(false);
  const loadError = signal(false);
  const results = computed(() => (props.load ? [...(loaded() ?? [])] : rankCommands(read(props.commands) ?? [], query())));
  const enabled = () => results().filter(c => !c.disabled);
  // 選べない候補は選択中にしない（先頭が選べないときは、次の選べる候補）
  const current = computed((): Command | undefined => {
    const command = results()[active()];
    return command && !command.disabled ? command : enabled()[0];
  });
  const tooShort = () => !!props.load && query().length < (props.loadMinLength ?? 0);
  const optionId = (command: Command) => `${id}-${results().indexOf(command)}`;
  let input!: HTMLInputElement;

  const run = (command: Command | undefined) => {
    if (!command || command.disabled) return;
    command.onSelect?.();
    if (props.onSelect?.(command.value, command) === false) return;
    open.set(false);
    if (command.href) (props.navigate ?? (href => location.assign(href)))(command.href);
  };
  const move = (delta: number) => {
    const list = enabled();
    if (!list.length) return;
    const from = list.indexOf(current()!);
    const next = list[(from + delta + list.length) % list.length];
    active.set(results().indexOf(next));
    document.getElementById(optionId(next))?.scrollIntoView?.({ block: 'nearest' });
  };
  const onKeydown = (event: KeyboardEvent) => {
    if (isImeKey(event)) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      move(event.key === 'ArrowDown' ? 1 : -1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      run(current());
    }
  };

  if (props.hotkey) {
    const hotkey = props.hotkey;
    const onDocumentKeydown = (event: KeyboardEvent) => {
      if (!matchesHotkey(hotkey, event)) return;
      // ほかの入力欄で打っているときは横取りしない（パレットの入力欄では閉じる）
      if (event.target !== input && isEditableTarget(event.target)) return;
      event.preventDefault();
      open.set(!open());
    };
    document.addEventListener('keydown', onDocumentKeydown);
    onCleanup(() => document.removeEventListener('keydown', onDocumentKeydown));
  }
  if (props.load) {
    const load = props.load;
    effect(() => {
      const q = query();
      if (!open()) return;
      if (q.length < (props.loadMinLength ?? 0)) return loaded.set(null);
      const controller = new AbortController();
      const timer = setTimeout(() => {
        loading.set(true);
        loadError.set(false);
        Promise.resolve(load(q, controller.signal)).then(
          list => !controller.signal.aborted && (loaded.set(list), loading.set(false), active.set(0)),
          () => !controller.signal.aborted && (loadError.set(true), loading.set(false)),
        );
      }, props.loadDelay ?? DEFAULT_LOAD_DELAY);
      onCleanup(() => (clearTimeout(timer), controller.abort()));
    });
  }
  // 開くたびに検索語を空にし、最初の候補を選ぶ
  effect(() => {
    if (!open()) return;
    query.set('');
    active.set(0);
    queueMicrotask(() => input?.focus());
  });

  const groupHeading = (command: Command) => {
    const list = results();
    const index = list.indexOf(command);
    return command.group && list[index - 1]?.group !== command.group ? command.group : '';
  };
  const status = () => {
    if (tooShort()) return t('commandPalette.typeToSearch', { min: props.loadMinLength ?? 0 });
    if (loading()) return t('combobox.loading');
    if (loadError()) return t('commandPalette.loadError');
    // load ではまだ読み込んでいない（null）ときは「なし」と出さない
    if (props.load && loaded() === null) return '';
    return results().length ? '' : t('commandPalette.empty');
  };

  const body = html`<div class="flex min-h-0 flex-col">
    <div class="flex items-center gap-2 border-b border-line-divider px-4">
      <span class="text-fg-muted">${renderIcon(magnifyingGlass, 'size-5')}</span>
      <input
        class="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-fg-placeholder"
        role="combobox"
        aria-expanded="true"
        aria-controls=${`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant=${current() ? optionId(current()!) : null}
        aria-label=${props.label ?? t('commandPalette.label')}
        placeholder=${props.placeholder ?? t('commandPalette.placeholder')}
        autocomplete="off"
        .value=${query()}
        ref=${(el: HTMLInputElement) => (input = el)}
        @input=${(e: Event) => (query.set((e.target as HTMLInputElement).value), active.set(0))}
        @keydown=${onKeydown}
      />
    </div>
    <div id=${`${id}-list`} role="listbox" aria-label=${props.label ?? t('commandPalette.label')} class="min-h-0 flex-1 overflow-auto p-2">${each(results(), command => html`<div class="contents">${groupHeading(command) ? html`<div role="presentation" class="px-3 pt-2 pb-1 text-xs font-semibold text-fg-muted">${groupHeading(command)}</div>` : null}<div
        role="option"
        id=${optionId(command)}
        aria-selected=${current() === command ? 'true' : 'false'}
        aria-disabled=${command.disabled ? 'true' : null}
        class=${cx(OPTION, current() === command ? 'bg-surface-accent text-fg-accent' : 'text-fg', command.disabled && 'cursor-not-allowed opacity-(--vj-opacity-disabled)')}
        @click=${() => run(command)}
        @pointermove=${() => !command.disabled && current() !== command && active.set(results().indexOf(command))}
      >${command.icon ? html`<span class="inline-flex shrink-0 text-fg-muted">${command.icon}</span>` : null}<span class="min-w-0 flex-1 truncate">${read(command.label)}</span>${command.shortcut ? html`<kbd class="rounded bg-surface-sunken px-1.5 font-mono text-xs text-fg-muted">${command.shortcut}</kbd>` : null}<span class="text-xs text-fg-muted" aria-hidden="true">${current() === command ? (command.href ? t('commandPalette.navigate') : t('commandPalette.run')) : ''}</span></div></div>`, { key: 'value' })}<p class=${status() ? 'm-0 px-3 py-6 text-center text-sm text-fg-muted' : 'hidden'}>${status()}</p></div>
    <span class="sr-only" role="status" aria-live="polite">${results().length ? t('commandPalette.results', { count: results().length }) : ''}</span>
  </div>`;

  return modal({ open, label: props.label ?? t('commandPalette.label'), hideCloseButton: true }, body, LOOK);
}
