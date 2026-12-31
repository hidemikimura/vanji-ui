import { signal } from '@hidemikimura/vanji';
import { describe, expect, test } from 'vitest';
import { $, render } from '../../test-utils';
import type { SortState } from './sort';
import { Table, type RowKey } from './table';

const columns = ['a', 'b', 'c'].map(key => ({ key, header: key, sortable: true }));
const rows = [1, 2, 3, 4, 5].map(id => ({ id, a: id, b: id, c: id }));
const ENTER = 'Enter';
const SPACE = ' ';

const fire = (el: HTMLElement, type: 'keydown' | 'keyup', key: string, shiftKey: boolean) => el.dispatchEvent(new KeyboardEvent(type, { key, shiftKey, bubbles: true, cancelable: true }));
/** キーボードから作られる click（detail は 0）。Firefox は shiftKey を必ず false にし、Chromium・Safari は押したままの Shift を伝える。 */
const keyboardClick = (el: HTMLElement, shiftKey: boolean) => el.dispatchEvent(new MouseEvent('click', { detail: 0, shiftKey, bubbles: true, cancelable: true }));
/** ブラウザと同じ順のイベント（Enter は keydown の直後、Space は keyup の直後に click）。 */
const press = (el: HTMLElement, key: string, shift: boolean, clickShift: boolean) => {
  fire(el, 'keydown', key, shift);
  if (key === ENTER) keyboardClick(el, clickShift);
  fire(el, 'keyup', key, shift);
  if (key === SPACE) keyboardClick(el, clickShift);
  if (shift) fire(el, 'keyup', 'Shift', false);
};

const setup = () => {
  const sorts = signal<readonly SortState[]>([]);
  const selected = signal<readonly RowKey[]>([]);
  const host = render(() => Table({ columns, rows, sorts, selectable: true, selected }));
  return {
    sorted: () => sorts().map(sort => sort.key),
    chosen: () => [...selected()].sort(),
    headers: [...host.querySelectorAll<HTMLButtonElement>('th button')],
    boxes: [...host.querySelectorAll<HTMLInputElement>('tbody input')],
    all: $<HTMLInputElement>(host, 'thead input'),
  };
};

describe.each([
  ['the click carries Shift (Chromium, Safari)', true],
  ['the click loses Shift (Firefox)', false],
])('Table with Shift on the keyboard: %s', (_, clickShift) => {
  test.each([['Enter', ENTER], ['Space', SPACE]])('Shift+%s on a header adds the column', (_name, key) => {
    const { sorted, headers } = setup();
    press(headers[0], key, false, false);
    press(headers[1], key, true, clickShift);
    press(headers[2], key, true, clickShift);
    expect(sorted()).toEqual(['a', 'b', 'c']);
    press(headers[1], key, false, false);
    expect(sorted()).toEqual(['b']);
  });

  test('Shift+Space on a row selects the range', () => {
    const { chosen, boxes } = setup();
    press(boxes[0], SPACE, false, false);
    press(boxes[3], SPACE, true, clickShift);
    expect(chosen()).toEqual([1, 2, 3, 4]);
  });
});

describe('Table: Shift does not leak into a later click', () => {
  test('a click by script or assistive technology after Shift+Enter sorts by that column only', () => {
    const { sorted, headers } = setup();
    press(headers[0], ENTER, false, false);
    press(headers[1], ENTER, true, false);
    headers[2].click();
    expect(sorted()).toEqual(['c']);
  });

  test('a mouse click uses its own Shift, not the one of an earlier key', () => {
    const { sorted, headers } = setup();
    press(headers[0], ENTER, false, false);
    fire(headers[1], 'keydown', ENTER, true); // click が続かなかったとき（ほかの処理が止めたなど）
    headers[1].dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true }));
    expect(sorted()).toEqual(['b']);
  });

  test('Shift+Enter on a checkbox, which does not click, does not turn the next click into a range', () => {
    const { chosen, boxes } = setup();
    boxes[0].click();
    fire(boxes[3], 'keydown', ENTER, true);
    fire(boxes[3], 'keyup', ENTER, true);
    boxes[3].click();
    expect(chosen()).toEqual([1, 4]);
  });

  test('Shift released before Space is a plain press', () => {
    const { sorted, headers } = setup();
    press(headers[0], ENTER, false, false);
    fire(headers[1], 'keydown', SPACE, true);
    fire(headers[1], 'keyup', SPACE, false);
    keyboardClick(headers[1], false);
    expect(sorted()).toEqual(['b']);
  });
});
