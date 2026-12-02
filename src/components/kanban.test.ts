import { html, signal } from '@hidemikimura/vanji';
import { describe, expect, test, vi } from 'vitest';
import { $, render } from '../test-utils';
import { moveCard } from './kanban/board';
import { Kanban, type KanbanCardData } from './kanban/kanban';

type Task = KanbanCardData & { points: number };
const columns = [
  { value: 'todo', heading: '未着手' },
  { value: 'doing', heading: '作業中' },
  { value: 'done', heading: '完了' },
];
const initial: Task[] = [
  { value: 't1', column: 'todo', title: '設計', points: 3 },
  { value: 't2', column: 'todo', title: '実装', points: 5 },
  { value: 't3', column: 'doing', title: 'レビュー', points: 1, locked: true },
];
const key = (el: Element, k: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, altKey: true, bubbles: true, cancelable: true }));
const titles = (host: HTMLElement, column: number) => [...host.querySelectorAll('section')[column].querySelectorAll('[data-card]')].map(el => el.getAttribute('aria-label'));

describe('moveCard', () => {
  test('moves within and across columns immutably', () => {
    const across = moveCard(initial, { value: 't1', from: 'todo', to: 'doing', index: 0 });
    expect(across.map(c => `${c.value}:${c.column}`)).toEqual(['t2:todo', 't1:doing', 't3:doing']);
    const down = moveCard(initial, { value: 't1', from: 'todo', to: 'todo', index: 1 });
    expect(down.map(c => c.value)).toEqual(['t2', 't1', 't3']);
    const toEmpty = moveCard(initial, { value: 't2', from: 'todo', to: 'done', index: 0 });
    expect(toEmpty.at(-1)).toMatchObject({ value: 't2', column: 'done' });
    expect(initial[0].column).toBe('todo');
  });
});

describe('Kanban', () => {
  const setup = (onMove?: () => boolean | void) => {
    const cards = signal<readonly Task[]>(initial);
    const host = render(() => Kanban({ columns, cards, label: 'タスク', onMove, renderCard: c => html`<strong>${c.title}</strong>` }));
    return { host, cards };
  };

  test('renders columns with counts and an empty state', () => {
    const { host } = setup();
    expect(host.querySelectorAll('section')[0].getAttribute('aria-label')).toBe('未着手（2 件）');
    expect(titles(host, 0)).toEqual(['設計', '実装']);
    expect(host.querySelectorAll('section')[2].textContent).toContain('カードがありません');
  });

  test('Alt + arrows move cards and announce', async () => {
    const { host, cards } = setup();
    key($(host, '[data-card=t1]'), 'ArrowDown');
    await Promise.resolve();
    expect(titles(host, 0)).toEqual(['実装', '設計']);
    key($(host, '[data-card=t1]'), 'ArrowRight');
    await Promise.resolve();
    expect(cards().find(c => c.value === 't1')?.column).toBe('doing');
    expect(host.textContent).toContain('「設計」を「作業中」の 2 件中 2 番目に移動しました');
  });

  test('locked cards do not move; onMove can reject', async () => {
    const onMove = vi.fn(() => false);
    const { host, cards } = setup(onMove);
    key($(host, '[data-card=t3]'), 'ArrowLeft');
    await Promise.resolve();
    expect(host.textContent).toContain('移動できません');
    key($(host, '[data-card=t1]'), 'ArrowRight');
    await Promise.resolve();
    expect(onMove).toHaveBeenCalledWith({ value: 't1', from: 'todo', to: 'doing', index: 0 });
    expect(cards()).toBe(initial);
    expect(host.textContent).toContain('「設計」は移動できませんでした');
  });

  test('move button then "move here" target', async () => {
    const { host, cards } = setup();
    $<HTMLButtonElement>(host, '[data-card=t2] button').click();
    const targets = host.querySelectorAll<HTMLButtonElement>('[data-drop-here]');
    expect(targets.length).toBe(6);
    host.querySelectorAll('section')[2].querySelector<HTMLButtonElement>('[data-drop-here]')!.click();
    await Promise.resolve();
    expect(cards().find(c => c.value === 't2')?.column).toBe('done');
    expect(host.querySelectorAll('[data-drop-here]').length).toBe(0);
  });
});
