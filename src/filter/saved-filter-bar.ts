import { html, signal } from '@hidemikimura/vanji';
import { Alert } from '../components/alert/alert';
import { Button } from '../components/button/button';
import { Input } from '../components/input/input';
import { Select } from '../components/select/select';
import { trash } from '../icons/heroicons';
import { renderIcon } from '../icons/render';
import { flag } from '../internal/control';
import { isImeKey } from '../internal/keyboard';
import { cx, type MaybeReactive } from '../internal/props';
import type { SavedFilters } from './saved';
import { filterText } from './text';

export interface SavedFilterBarProps {
  /** 保存した条件の状態（createSavedFilters）。 */
  saved: SavedFilters;
  /** 操作できなくする。 */
  disabled?: MaybeReactive<boolean>;
  /** 保存した条件を選んで、検索に使う条件が決まったとき。filter.applied() を見ていれば要らない。 */
  onApply?: () => void;
  /** 外側の要素に足すクラス。 */
  class?: string;
}

const ERRORS = { load: 'savedLoadError', save: 'savedSaveError', remove: 'savedRemoveError' } as const;
const MAX_NAME = 60;

/** 保存した条件を選ぶ・いまの条件に名前を付けて保存する・消す。 */
export function SavedFilterBar(props: SavedFilterBarProps) {
  const { saved } = props;
  const name = signal('');
  const disabled = () => flag(props.disabled) || saved.busy();
  const save = async () => {
    if (await saved.save(name())) name.set('');
  };
  const onKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || isImeKey(event)) return;
    event.preventDefault();
    void save();
  };
  const select = (id: string, event: Event) => {
    if (saved.select(id)?.ok) props.onApply?.();
    // 使えない条件で検索しなかったときは、選んだ見た目も戻す
    (event.target as HTMLSelectElement).value = saved.selected();
  };
  return html`<div class=${cx('vj-saved-filters flex min-w-0 flex-col gap-2', props.class)}>
    <div class="flex flex-wrap items-center gap-2">
      <div class="w-56 max-w-full">${Select({ label: () => filterText('saved'), placeholder: filterText('saved'), value: () => saved.selected(), options: () => saved.items().map(item => ({ value: item.id, label: item.name })), disabled: () => disabled() || !saved.items().length, onChange: select })}</div>
      ${saved.removable ? Button({ variant: 'ghost', iconOnly: true, label: () => filterText('savedRemove'), disabled: () => disabled() || !saved.selected(), onClick: () => void saved.remove(saved.selected()) }, renderIcon(trash)) : null}
      <div class="w-48 max-w-full">${Input({ label: () => filterText('savedName'), placeholder: () => filterText('savedName'), value: name, maxlength: MAX_NAME, disabled: () => flag(props.disabled), onKeydown })}</div>
      ${Button({ disabled: () => disabled() || !name().trim(), loading: () => saved.busy(), onClick: () => void save() }, () => filterText('savedSave'))}
    </div>
    <div role="status">${saved.broken() ? Alert({ variant: 'warning' }, filterText('savedBroken', { name: saved.broken() })) : null}</div>
    <div role="alert">${saved.error() ? html`<p class="text-sm text-fg-danger">${filterText(ERRORS[saved.error()!])} ${saved.error() === 'load' ? Button({ size: 'sm', onClick: () => void saved.reload() }, () => filterText('retry')) : null}</p>` : null}</div>
  </div>`;
}
