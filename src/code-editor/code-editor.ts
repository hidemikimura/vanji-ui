import { autocompletion, completionKeymap } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { json } from '@codemirror/lang-json';
import { defaultHighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState, type Extension } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, placeholder as placeholderExt } from '@codemirror/view';
import { computed, effect, html, onCleanup, signal } from '@hidemikimura/vanji';
import { ariaInvalid, flag, optional, textFrameClass, type ControlProps } from '../internal/control';
import { t } from '../internal/i18n';
import { cx, isWritable, read, type MaybeReactive } from '../internal/props';
import { refreshVariables, variableChips, variableCompletions, type EditorVariable } from './variables';

export type { EditorVariable } from './variables';
export type CodeEditorLanguage = 'text' | 'html' | 'json';

export interface CodeEditorProps extends Omit<ControlProps, 'size'> {
  /** 値。書き込めるシグナルを渡すと双方向。 */
  value?: MaybeReactive<string>;
  /** 空のときに出す文言。 */
  placeholder?: string;
  /** 読み取り専用（選択・コピーはできる）。 */
  readonly?: MaybeReactive<boolean>;
  /** 色分けする言語（html は使うときに読み込む）。 */
  language?: CodeEditorLanguage;
  /** 最小の行数（既定 6）。 */
  rows?: number;
  /** 行番号を出す。 */
  lineNumbers?: boolean;
  /** 使える変数。'{{name}}' をチップで見せ、'{{' か Ctrl+Space で候補を出す。 */
  variables?: MaybeReactive<readonly EditorVariable[]>;
  /** 変数の始まりの記号（既定 {{）。 */
  variablePrefix?: string;
  /** 変数の終わりの記号（既定 }}）。 */
  variableSuffix?: string;
  /** 編集のたび（外から value を変えたときは呼ばれない）。 */
  onInput?: (value: string) => void;
  /** 値を変えて、フォーカスが外れたとき。 */
  onChange?: (value: string) => void;
}

const DEFAULT_ROWS = 6;
const LINE_HEIGHT_EM = 1.5;

const theme = (rows: number) =>
  EditorView.theme({
    '&': { backgroundColor: 'transparent', color: 'var(--vj-color-text)', fontSize: 'var(--vj-font-size-sm)' },
    '&.cm-focused': { outline: 'none' },
    '.cm-content': { fontFamily: 'var(--vj-font-mono)', minHeight: `${rows * LINE_HEIGHT_EM}em`, padding: '0.375rem 0', caretColor: 'var(--vj-color-text)' },
    '.cm-line': { lineHeight: String(LINE_HEIGHT_EM) },
    '.cm-scroller': { fontFamily: 'var(--vj-font-mono)' },
    '.cm-gutters': { backgroundColor: 'transparent', borderRight: '1px solid var(--vj-color-ring-divider)', color: 'var(--vj-color-text-muted)' },
    '.cm-placeholder': { color: 'var(--vj-color-text-placeholder)' },
    '.vj-code-variable': {
      display: 'inline-block',
      padding: '0 0.375rem',
      margin: '0 1px',
      borderRadius: 'var(--vj-radius-sm)',
      backgroundColor: 'var(--vj-color-surface-accent-strong)',
      color: 'var(--vj-color-text-accent)',
      fontFamily: 'var(--vj-font-sans)',
      fontSize: '0.9em',
    },
    '.vj-code-variable-unknown': { backgroundColor: 'var(--vj-color-surface-danger)', color: 'var(--vj-color-text-danger)' },
    '.cm-tooltip.cm-tooltip-autocomplete': { border: '0', borderRadius: 'var(--vj-radius-md)', boxShadow: 'var(--vj-shadow-overlay)', backgroundColor: 'var(--vj-color-surface-overlay)' },
  });

/** コード・テンプレートの編集欄（CodeMirror 6）。`@hidemikimura/vanji-ui/code-editor` から読み込む。 */
export function CodeEditor(props: CodeEditorProps = {}) {
  const value = isWritable<string>(props.value) ? props.value : signal(read(props.value) ?? '');
  const variables = () => read(props.variables) ?? [];
  const knownNames = computed(() => new Set(variables().map(v => v.name)));
  const prefix = props.variablePrefix ?? '{{';
  const suffix = props.variableSuffix ?? '}}';
  const editable = new Compartment();
  const language = new Compartment();
  const attributes = new Compartment();
  let host!: HTMLElement;
  let committed = value();
  let applyingExternal = false;

  const editableExtensions = (): Extension => [EditorView.editable.of(!flag(props.disabled)), EditorState.readOnly.of(flag(props.readonly) || flag(props.disabled))];
  const contentAttributes = (): Extension =>
    EditorView.contentAttributes.of(
      Object.fromEntries(
        Object.entries({
          id: props.id,
          'aria-label': optional(props.label),
          'aria-labelledby': props.labelledBy,
          'aria-describedby': optional(props.describedBy),
          'aria-invalid': ariaInvalid(props),
          'aria-required': flag(props.required) ? 'true' : null,
        }).filter((entry): entry is [string, string] => !!entry[1]),
      ),
    );

  const node = html`<div class=${cx('vj-code-editor', props.class)}>
    <div class=${textFrameClass(props, 'block px-0 min-h-0')} ref=${(el: HTMLElement) => (host = el)}></div>
    ${props.name ? html`<input type="hidden" name=${props.name} .value=${value()} />` : null}
  </div>`;

  const view = new EditorView({
    parent: host,
    state: EditorState.create({
      doc: value(),
      extensions: [
        theme(props.rows ?? DEFAULT_ROWS),
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap, ...completionKeymap]),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        props.lineNumbers ? lineNumbers() : [],
        props.placeholder ? placeholderExt(props.placeholder) : [],
        EditorView.lineWrapping,
        language.of(props.language === 'json' ? json() : []),
        editable.of(editableExtensions()),
        attributes.of(contentAttributes()),
        variableChips(prefix, suffix, () => knownNames(), name => t('codeEditor.unknownVariable', { name })),
        autocompletion({ override: [variableCompletions(prefix, suffix, variables)], icons: false }),
        EditorView.updateListener.of(update => {
          if (!update.docChanged || applyingExternal) return;
          const text = update.state.doc.toString();
          value.set(text);
          props.onInput?.(text);
        }),
        EditorView.domEventHandlers({
          blur: () => {
            if (value() !== committed) {
              committed = value();
              props.onChange?.(committed);
            }
          },
        }),
      ],
    }),
  });
  if (props.language === 'html') {
    void import('@codemirror/lang-html').then(mod => view.dispatch({ effects: language.reconfigure(mod.html()) }));
  }

  // シグナル → エディタ（外から値を変えたとき）
  effect(() => {
    const next = value();
    const current = view.state.doc.toString();
    if (next === current) return;
    applyingExternal = true;
    view.dispatch({ changes: { from: 0, to: current.length, insert: next } });
    applyingExternal = false;
    committed = next;
  });
  effect(() => view.dispatch({ effects: [editable.reconfigure(editableExtensions()), attributes.reconfigure(contentAttributes())] }));
  // 変数の一覧が変わったら、チップ（未定義の印）を描き直す
  effect(() => {
    knownNames();
    view.dispatch({ effects: refreshVariables.of(null) });
  });
  onCleanup(() => view.destroy());
  return node;
}
