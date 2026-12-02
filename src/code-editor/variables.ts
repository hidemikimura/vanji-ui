import { Decoration, EditorView, MatchDecorator, ViewPlugin, WidgetType, type DecorationSet, type ViewUpdate } from '@codemirror/view';
import type { CompletionContext, CompletionResult } from '@codemirror/autocomplete';
import { StateEffect } from '@codemirror/state';

/** 変数の一覧が変わったときに、チップを全部描き直させる。 */
export const refreshVariables = StateEffect.define<null>();

export interface EditorVariable {
  name: string;
  /** 候補に出す説明。 */
  description?: string;
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** 変数の見つけ方（'{{name}}' の name を取り出す）。 */
export const variablePattern = (prefix: string, suffix: string): RegExp => new RegExp(`${escapeRegExp(prefix)}\\s*([\\w.-]+)\\s*${escapeRegExp(suffix)}`, 'g');

class VariableChip extends WidgetType {
  constructor(
    readonly text: string,
    readonly name: string,
    readonly known: boolean,
    readonly unknownLabel: string,
  ) {
    super();
  }
  eq(other: VariableChip) {
    return other.text === this.text && other.known === this.known;
  }
  toDOM() {
    const chip = document.createElement('span');
    chip.className = this.known ? 'vj-code-variable' : 'vj-code-variable vj-code-variable-unknown';
    chip.textContent = this.name;
    if (!this.known) chip.title = this.unknownLabel;
    return chip;
  }
  ignoreEvent() {
    return false;
  }
}

/** 変数をチップで見せる（未定義の変数は赤く、ツールチップ付き）。 */
export function variableChips(prefix: string, suffix: string, known: () => ReadonlySet<string>, unknownLabel: (name: string) => string) {
  const decorator = new MatchDecorator({
    regexp: variablePattern(prefix, suffix),
    decoration: match =>
      Decoration.replace({ widget: new VariableChip(match[0], match[1], known().size === 0 || known().has(match[1]), unknownLabel(match[1])) }),
  });
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      constructor(view: EditorView) {
        this.decorations = decorator.createDeco(view);
      }
      update(update: ViewUpdate) {
        const refresh = update.transactions.some(tr => tr.effects.some(e => e.is(refreshVariables)));
        this.decorations = refresh ? decorator.createDeco(update.view) : decorator.updateDeco(update, this.decorations);
      }
    },
    {
      decorations: plugin => plugin.decorations,
      provide: plugin => EditorView.atomicRanges.of(view => view.plugin(plugin)?.decorations ?? Decoration.none),
    },
  );
}

/** '{{' の入力か Ctrl+Space で、変数の候補を出す。 */
export function variableCompletions(prefix: string, suffix: string, variables: () => readonly EditorVariable[]) {
  const open = escapeRegExp(prefix);
  return (context: CompletionContext): CompletionResult | null => {
    const before = context.matchBefore(new RegExp(`${open}\\s*[\\w.-]*$`));
    if (!before) return null;
    const start = before.from + prefix.length;
    return {
      from: start,
      options: variables().map(v => ({ label: v.name, detail: v.description, apply: `${v.name}${suffix}`, type: 'variable' })),
      validFor: /^[\w.-]*$/,
    };
  };
}
