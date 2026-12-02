import { signal } from '@hidemikimura/vanji';
import { describe, expect, test, vi } from 'vitest';
import { $, render } from '../test-utils';
import { Tree, type TreeNode } from './tree/tree';
import { checkState, toggleCheck, visibleNodes } from './tree/tree-model';

const nodes: TreeNode[] = [
  { value: 'food', label: '食品', children: [{ value: 'veg', label: '野菜' }, { value: 'fruit', label: '果物' }] },
  { value: 'drink', label: '飲料', children: [{ value: 'tea', label: 'お茶' }] },
  { value: 'misc', label: 'その他' },
];
const key = (el: Element, k: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
const active = () => (document.activeElement as HTMLElement).dataset.value;

describe('tree model', () => {
  test('visible nodes follow expansion', () => {
    expect(visibleNodes(nodes, new Set(['food'])).map(v => [v.node.value, v.level])).toEqual([['food', 1], ['veg', 2], ['fruit', 2], ['drink', 1], ['misc', 1]]);
  });

  test('tri-state checks', () => {
    const one = toggleCheck(nodes, nodes[0].children![0], new Set());
    expect(one).toEqual(['veg']);
    expect(checkState(nodes[0], new Set(one))).toBe('mixed');
    const both = toggleCheck(nodes, nodes[0].children![1], new Set(one));
    expect(new Set(both)).toEqual(new Set(['veg', 'fruit', 'food']));
    expect(toggleCheck(nodes, nodes[0], new Set(both))).toEqual([]);
  });
});

describe('Tree', () => {
  test('keyboard navigation expands, collapses and moves to parent / child', () => {
    const expanded = signal<readonly string[]>([]);
    const host = render(() => Tree({ nodes, expanded, label: 'カテゴリ' }));
    const first = $<HTMLElement>(host, '[data-value=food]');
    expect(first.tabIndex).toBe(0);
    first.focus();
    key(first, 'ArrowRight');
    expect(expanded()).toEqual(['food']);
    expect(first.getAttribute('aria-expanded')).toBe('true');
    key(first, 'ArrowRight');
    expect(active()).toBe('veg');
    key(document.activeElement!, 'ArrowLeft');
    expect(active()).toBe('food');
    key(document.activeElement!, 'ArrowLeft');
    expect(expanded()).toEqual([]);
    key(document.activeElement!, 'End');
    expect(active()).toBe('misc');
    key(document.activeElement!, '*');
    expect(new Set(expanded())).toEqual(new Set(['food', 'drink']));
  });

  test('single selection', () => {
    const value = signal('');
    const host = render(() => Tree({ nodes, selection: 'single', value }));
    const misc = $<HTMLElement>(host, '[data-value=misc]');
    misc.focus();
    key(misc, 'Enter');
    expect(value()).toBe('misc');
    expect(misc.getAttribute('aria-selected')).toBe('true');
  });

  test('multiple selection with mixed parents', () => {
    const values = signal<readonly string[]>([]);
    const host = render(() => Tree({ nodes, selection: 'multiple', values, expanded: ['food'] }));
    ($(host, '[data-value=veg] > div') as HTMLElement).click();
    expect(values()).toEqual(['veg']);
    expect($(host, '[data-value=food]').getAttribute('aria-checked')).toBe('mixed');
    ($(host, '[data-value=food] > div') as HTMLElement).click();
    expect(new Set(values())).toEqual(new Set(['food', 'veg', 'fruit']));
  });

  test('lazy children load on expand', async () => {
    const tree = signal<readonly TreeNode[]>([{ value: 'root', label: 'ルート', lazy: true }]);
    let resolve!: () => void;
    const onExpand = vi.fn(
      () =>
        new Promise<void>(r => {
          resolve = () => {
            tree.set([{ value: 'root', label: 'ルート', children: [{ value: 'child', label: '子' }] }]);
            r();
          };
        }),
    );
    const host = render(() => Tree({ nodes: tree, onExpand }));
    const rootItem = $<HTMLElement>(host, '[data-value=root]');
    rootItem.focus();
    key(rootItem, 'ArrowRight');
    expect(onExpand).toHaveBeenCalled();
    expect(host.textContent).toContain('読み込み中');
    resolve();
    await Promise.resolve();
    expect(host.querySelector('[data-value=child]')).not.toBeNull();
    expect(host.textContent).not.toContain('読み込み中');
  });
});
