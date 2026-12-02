import { signal } from '@hidemikimura/vanji';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { insertionIndex, LONG_PRESS_MS, startPointerDrag } from '../internal/pointer-drag';
import { $, dragTo, pointer, render, setRect } from '../test-utils';
import { Combobox } from './combobox/combobox';
import { DateInput } from './date-input/date-input';
import { DualListbox } from './dual-listbox/dual-listbox';
import { FileInput } from './file-input/file-input';
import { Kanban, type KanbanCardData } from './kanban/kanban';
import { Tree, type TreeNode } from './tree/tree';

afterEach(() => vi.useRealTimers());
const key = (el: Element, k: string, init: KeyboardEventInit = {}) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }));

describe('pointer drag helper', () => {
  const setup = () => {
    const el = document.createElement('div');
    document.body.append(el);
    const calls: string[] = [];
    el.addEventListener('pointerdown', e =>
      startPointerDrag(e as PointerEvent, el, {
        onStart: () => calls.push('start'),
        onMove: (x, y) => calls.push(`move ${x},${y}`),
        onDrop: () => calls.push('drop'),
        onCancel: () => calls.push('cancel'),
      }),
    );
    return { el, calls };
  };

  test('mouse starts after a small movement; a plain click does nothing', () => {
    const { el, calls } = setup();
    pointer(el, 'pointerdown', 0, 0);
    pointer(document, 'pointermove', 2, 0);
    pointer(document, 'pointerup', 2, 0);
    expect(calls).toEqual([]);
    pointer(el, 'pointerdown', 0, 0);
    pointer(document, 'pointermove', 10, 0);
    pointer(document, 'pointerup', 10, 0);
    expect(calls).toEqual(['start', 'move 10,0', 'drop']);
    expect(document.querySelector('.vj-drag-ghost')).toBeNull();
  });

  test('touch needs a long press; moving first means scrolling', () => {
    vi.useFakeTimers();
    const { el, calls } = setup();
    pointer(el, 'pointerdown', 0, 0, 'touch');
    pointer(document, 'pointermove', 0, 30, 'touch');
    vi.advanceTimersByTime(LONG_PRESS_MS);
    expect(calls).toEqual([]);
    pointer(el, 'pointerdown', 0, 0, 'touch');
    vi.advanceTimersByTime(LONG_PRESS_MS);
    expect(calls).toEqual(['start']);
    expect(document.querySelector('.vj-drag-ghost')).not.toBeNull();
    pointer(document, 'pointermove', 0, 40, 'touch');
    key(document.body, 'Escape');
    expect(calls).toEqual(['start', 'move 0,40', 'cancel']);
  });

  test('insertion index for vertical lists and wrapped chips', () => {
    const els = [0, 1, 2].map(() => document.createElement('div'));
    els.forEach((el, i) => setRect(el, { left: 0, top: i * 20, width: 100, height: 20 }));
    expect(insertionIndex(els, 0, 5, 'vertical')).toBe(0);
    expect(insertionIndex(els, 0, 25, 'vertical')).toBe(1);
    expect(insertionIndex(els, 0, 99, 'vertical')).toBe(3);
    // 2 行に折り返したチップ: [a b] / [c]
    setRect(els[0], { left: 0, top: 0, width: 40, height: 20 });
    setRect(els[1], { left: 50, top: 0, width: 40, height: 20 });
    setRect(els[2], { left: 0, top: 30, width: 40, height: 20 });
    expect(insertionIndex(els, 60, 10, 'wrap')).toBe(1);
    expect(insertionIndex(els, 95, 10, 'wrap')).toBe(2);
    expect(insertionIndex(els, 5, 40, 'wrap')).toBe(2);
  });
});

describe('Kanban drag', () => {
  test('dragging a card into another column moves it there', async () => {
    const cards = signal<readonly KanbanCardData[]>([
      { value: 'a', column: 'todo', title: 'A' },
      { value: 'b', column: 'doing', title: 'B' },
    ]);
    const host = render(() => Kanban({ columns: [{ value: 'todo', heading: 'ToDo' }, { value: 'doing', heading: 'Doing' }], cards, renderCard: c => c.title }));
    const [todo, doing] = [...host.querySelectorAll('[data-column]')];
    setRect(todo, { left: 0, top: 0, width: 200, height: 400 });
    setRect(doing, { left: 220, top: 0, width: 200, height: 400 });
    setRect($(host, '[data-card=b]'), { left: 220, top: 0, width: 200, height: 40 });
    dragTo($(host, '[data-card=a]'), 300, 100);
    await Promise.resolve();
    expect(cards().map(c => `${c.value}:${c.column}`)).toEqual(['b:doing', 'a:doing']);
  });
});

describe('DualListbox drag', () => {
  test('dragging a selected item reorders the list', () => {
    const values = signal<readonly string[]>(['a', 'b', 'c']);
    const host = render(() => DualListbox({ options: ['a', 'b', 'c'].map(v => ({ value: v, label: v.toUpperCase() })), values, reorderable: true }));
    const right = host.querySelectorAll('[role=listbox]')[1];
    const items = [...right.querySelectorAll<HTMLElement>('[role=option]')];
    items.forEach((el, i) => setRect(el, { left: 0, top: i * 30, width: 100, height: 30 }));
    dragTo(items[2], 10, 5);
    expect(values()).toEqual(['c', 'a', 'b']);
    expect(host.textContent).toContain('「C」を 1 番目に移動しました');
  });
});

describe('Combobox chips', () => {
  const options = ['a', 'b', 'c'].map(v => ({ value: v, label: v.toUpperCase() }));

  test('keyboard: ← from the input, Alt+← → to reorder, Delete to remove', async () => {
    const values = signal<readonly string[]>(['a', 'b', 'c']);
    const onReorder = vi.fn();
    const host = render(() => Combobox({ options, values, multiple: true, reorderable: true, onReorder }));
    const input = $<HTMLInputElement>(host, 'input');
    input.focus();
    key(input, 'ArrowLeft');
    expect((document.activeElement as HTMLElement).dataset.chip).toBe('c');
    key(document.activeElement!, 'ArrowLeft', { altKey: true });
    expect(values()).toEqual(['a', 'c', 'b']);
    expect(onReorder).toHaveBeenCalledWith(['a', 'c', 'b']);
    await Promise.resolve();
    expect((document.activeElement as HTMLElement).dataset.chip).toBe('c');
    key(document.activeElement!, 'Delete');
    expect(values()).toEqual(['a', 'b']);
    await Promise.resolve();
    expect((document.activeElement as HTMLElement).dataset.chip).toBe('b');
    expect(host.textContent).toContain('Alt キーを押しながら ← → で並べ替え');
  });

  test('drag reorders chips', () => {
    const values = signal<readonly string[]>(['a', 'b', 'c']);
    const host = render(() => Combobox({ options, values, multiple: true, reorderable: true }));
    const chips = [...host.querySelectorAll<HTMLElement>('[data-chip]')];
    chips.forEach((el, i) => setRect(el, { left: i * 50, top: 0, width: 40, height: 20 }));
    dragTo(chips[0].querySelector('span')!, 105, 10);
    expect(values()).toEqual(['b', 'a', 'c']);
  });
});

describe('FileInput folders', () => {
  const fileEntry = (fullPath: string) => ({
    name: fullPath.split('/').pop()!,
    fullPath,
    isFile: true,
    isDirectory: false,
    file: (ok: (f: File) => void) => ok(new File(['x'], fullPath.split('/').pop()!, { type: 'application/pdf' })),
  });
  const dirEntry = (fullPath: string, children: unknown[]) => {
    let read = false;
    return {
      name: fullPath.split('/').pop()!,
      fullPath,
      isFile: false,
      isDirectory: true,
      createReader: () => ({ readEntries: (ok: (e: unknown[]) => void) => ok(read ? [] : ((read = true), children)) }),
    };
  };
  const dropFolder = (zone: Element) => {
    const folder = dirEntry('/docs', [fileEntry('/docs/a.pdf'), fileEntry('/docs/.DS_Store'), dirEntry('/docs/sub', [fileEntry('/docs/sub/b.pdf')])]);
    const event = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'dataTransfer', { value: { items: [{ kind: 'file', webkitGetAsEntry: () => folder }], files: [new File([], 'docs')] } });
    zone.dispatchEvent(event);
  };

  test('multiple: adds the files inside with relative paths, skipping hidden files', async () => {
    const files = signal<readonly File[]>([]);
    const upload = vi.fn(async (_f: File, ctx: { path: string }) => ctx.path);
    const host = render(() => FileInput({ files, multiple: true, upload }));
    dropFolder($(host, '.border-dashed'));
    await new Promise(r => setTimeout(r));
    expect(files().map(f => f.name)).toEqual(['docs/a.pdf', 'docs/sub/b.pdf']);
    expect(upload.mock.calls.map(c => c[1].path)).toEqual(['docs/a.pdf', 'docs/sub/b.pdf']);
  });

  test('single: folders are refused with a reason', async () => {
    const host = render(() => FileInput({}));
    dropFolder($(host, '.border-dashed'));
    await new Promise(r => setTimeout(r));
    expect($(host, 'li').dataset.status).toBe('rejected');
    expect($(host, 'li').textContent).toContain('フォルダーは追加できません');
  });
});

describe('Calendar month / year selects', () => {
  test('jump to another month and year; months outside min are disabled', () => {
    const host = render(() => DateInput({ value: '2026-09-15', min: '2026-03-10' }));
    $<HTMLButtonElement>(host, 'button[aria-label="カレンダーを開く"]').click();
    const year = $<HTMLSelectElement>(host, 'select[aria-label="年"]');
    const month = $<HTMLSelectElement>(host, 'select[aria-label="月"]');
    expect(year.value).toBe('2026');
    expect(year.options[0].value).toBe('2026');
    expect(month.value).toBe('9');
    expect(month.options[1].disabled).toBe(true);
    expect(month.options[2].disabled).toBe(false);
    year.value = '2028';
    year.dispatchEvent(new Event('change'));
    expect(host.querySelector('[data-date="2028-09-15"]')).not.toBeNull();
    const month2 = $<HTMLSelectElement>(host, 'select[aria-label="月"]');
    month2.value = '2';
    month2.dispatchEvent(new Event('change'));
    expect(host.querySelector('[data-date="2028-02-15"]')).not.toBeNull();
  });
});

describe('Tree checkedValues', () => {
  test('leaves keeps only leaf values', () => {
    const nodes: TreeNode[] = [{ value: 'food', label: '食品', children: [{ value: 'veg', label: '野菜' }, { value: 'fruit', label: '果物' }] }];
    const values = signal<readonly string[]>([]);
    const host = render(() => Tree({ nodes, selection: 'multiple', checkedValues: 'leaves', values, expanded: ['food'] }));
    ($(host, '[data-value=food] > div') as HTMLElement).click();
    expect(values()).toEqual(['veg', 'fruit']);
    expect($(host, '[data-value=food]').getAttribute('aria-checked')).toBe('true');
    ($(host, '[data-value=veg] > div') as HTMLElement).click();
    expect(values()).toEqual(['fruit']);
    expect($(host, '[data-value=food]').getAttribute('aria-checked')).toBe('mixed');
  });
});

