import { computed, html } from '@hidemikimura/vanji';
import { Alert } from '../components/alert/alert';
import { Button } from '../components/button/button';
import { currentLocale } from '../internal/i18n';
import { cx, type Content } from '../internal/props';
import type { Draft, FoundDraft } from './draft';
import type { DraftPath } from './record';
import { draftText } from './text';

export interface DraftBarProps<T extends object> {
  /** 下書きの状態（createDraft）。 */
  draft: Draft<T>;
  /** 項目の名前（`{ email: 'メールアドレス' }`）。復元で変わる項目を伝える文に使う。無い項目は出さない。 */
  labels?: Partial<Record<DraftPath<T>, string>>;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const formatTime = (time: number) => new Intl.DateTimeFormat(currentLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(time);

/** 下書きの状態と、見つかった下書きの復元・破棄。フォームの上に 1 つ置く。 */
export function DraftBar<T extends object>(props: DraftBarProps<T>): Content {
  const { draft, labels = {} } = props;
  // 値が変わるたびに作り直すと、ボタンのフォーカスが外れるので、「ある・ない」だけで切り替える
  const isHeld = computed(() => !!draft.found());
  const hasConflicts = computed(() => !!draft.found()?.conflicts.length);
  const isFailed = computed(() => draft.status() === 'failed');
  const names = (kind: 'fields' | 'conflicts') =>
    ((draft.found() as FoundDraft | undefined)?.[kind] ?? [])
      .map(path => (labels as Record<string, string | undefined>)[path])
      .filter(Boolean)
      .join(draftText('separator'));
  const line = (key: 'changes' | 'conflicts', kind: 'fields' | 'conflicts') => (names(kind) ? html`<p>${draftText(key, { names: names(kind) })}</p>` : null);
  let bar!: HTMLElement;
  /** 答えると、押したボタンが消える。フォーカスがページの先頭へ戻らないよう、この枠に移す */
  const press = async (action: () => unknown) => {
    const hadFocus = bar.contains(document.activeElement);
    await action();
    if (hadFocus && bar.isConnected && (!document.activeElement || document.activeElement === document.body)) bar.focus();
  };
  const Found = () =>
    Alert(
      {
        title: () => (draft.found() ? draftText(draft.found()!.source === 'stored' ? 'stored' : 'otherTab', { time: formatTime(draft.found()!.savedAt) }) : ''),
        actions: () => [
          ...(hasConflicts()
            ? [Button({ size: 'sm', onClick: () => void press(() => draft.restore('current')) }, () => draftText('keepCurrent')), Button({ size: 'sm', onClick: () => void press(() => draft.restore('draft')) }, () => draftText('useDraft'))]
            : [Button({ size: 'sm', onClick: () => void press(() => draft.restore()) }, () => draftText('restore'))]),
          Button({ size: 'sm', onClick: () => void press(draft.discard) }, () => draftText('discard')),
        ],
      },
      () => html`<div>${line('changes', 'fields')}${line('conflicts', 'conflicts')}<p>${draftText('held')}</p></div>`,
    );
  const Failed = () => Alert({ variant: 'warning', actions: Button({ size: 'sm', onClick: () => void press(draft.save) }, () => draftText('retry')) }, () => draftText('failed'));
  const note = () => {
    const status = draft.status();
    if (status === 'pending' || status === 'saving') return draftText(status);
    if (status === 'saved') return draftText('saved', { time: formatTime(draft.savedAt() ?? Date.now()) });
    return draft.dropped() ? draftText(draft.dropped()!) : '';
  };
  // 保存のたびに読み上げるとうるさいので、ふだんの状態は読み上げず、答えの要るものだけを Alert で伝える
  return html`<div class=${cx('vj-draft min-w-0', props.class)} role="group" aria-label=${draftText('label')} tabindex="-1" ref=${(el: HTMLElement) => (bar = el)}>
    ${isHeld() ? Found() : null}
    ${isFailed() ? Failed() : null}
    <p class="text-sm text-fg-muted" ?hidden=${!note()}>${note()}</p>
  </div>`;
}
