import { signal } from '@hidemikimura/vanji';
import { insertionIndex, startPointerDrag } from '../../internal/pointer-drag';
import { t } from '../../internal/i18n';

export interface ChipListOptions {
  values: () => readonly string[];
  /** 並べ替えた結果を確定する。 */
  reorder: (next: string[]) => void;
  remove: (value: string) => void;
  labelOf: (value: string) => string;
  reorderable: boolean;
  focusInput: () => void;
  announce: (text: string) => void;
}

/**
 * 選んだ項目（チップ）の操作: ← → で移動、Delete / Backspace で外す、Alt + ← → とドラッグで並べ替え（reorderable）。
 * 入力欄の先頭で ← を押すと、最後のチップへ移る。
 */
export function chipList(options: ChipListOptions) {
  let list: HTMLElement | undefined;
  const dragging = signal<string | undefined>(undefined);
  const dropLine = signal<number | undefined>(undefined);
  const chips = () => [...(list?.querySelectorAll<HTMLElement>('[data-chip]') ?? [])];
  const focusAt = (index: number) => {
    const els = chips();
    if (index >= els.length) return options.focusInput();
    els[Math.max(0, index)]?.focus();
  };
  const focusValue = (value: string) => queueMicrotask(() => chips().find(el => el.dataset.chip === value)?.focus());

  const moveTo = (value: string, index: number) => {
    const rest = options.values().filter(v => v !== value);
    const next = [...rest.slice(0, index), value, ...rest.slice(index)];
    if (next.every((v, i) => v === options.values()[i])) return;
    options.reorder(next);
    options.announce(t('combobox.moved', { label: options.labelOf(value), pos: index + 1 }));
    // 並べ替えで要素が動くとフォーカスが外れるので、戻す
    focusValue(value);
  };

  const onKeydown = (value: string, event: KeyboardEvent) => {
    const index = options.values().indexOf(value);
    if (event.altKey && options.reorderable && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault();
      const to = index + (event.key === 'ArrowLeft' ? -1 : 1);
      if (to >= 0 && to < options.values().length) moveTo(value, to);
      return;
    }
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        return focusAt(index - 1);
      case 'ArrowRight':
        event.preventDefault();
        return focusAt(index + 1);
      case 'Delete':
      case 'Backspace': {
        event.preventDefault();
        const next = options.values()[index + 1];
        options.remove(value);
        if (next) focusValue(next);
        else options.focusInput();
        return;
      }
      case 'Escape':
        event.preventDefault();
        options.focusInput();
    }
  };

  const onPointerDown = (value: string, event: PointerEvent) => {
    if (!options.reorderable) return;
    const others = () => chips().filter(el => el.dataset.chip !== value);
    startPointerDrag(event, event.currentTarget as HTMLElement, {
      onStart: () => dragging.set(value),
      onMove: (x, y) => dropLine.set(insertionIndex(others(), x, y, 'wrap')),
      onDrop: () => {
        const at = dropLine();
        dragging.set(undefined);
        dropLine.set(undefined);
        if (at !== undefined) moveTo(value, at);
      },
      onCancel: () => (dragging.set(undefined), dropLine.set(undefined)),
    });
  };

  /** 挿入位置の線を、このチップの前に出すか。 */
  const lineBefore = (value: string) => {
    const at = dropLine();
    return at !== undefined && value !== dragging() && options.values().filter(v => v !== dragging()).indexOf(value) === at;
  };

  return {
    ref: (el: HTMLElement) => (list = el),
    onKeydown,
    onPointerDown,
    /** 入力欄から最後のチップへ。 */
    focusLast: () => focusAt(options.values().length - 1),
    dragging,
    lineBefore,
  };
}
