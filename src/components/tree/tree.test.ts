import { html, signal } from '@hidemikimura/vanji';
import { describe, expect, test } from 'vitest';
import { $, render } from '../../test-utils';
import { Tree, type TreeNode } from './tree';

const nodes: TreeNode[] = [
  { value: 'food', label: '食品', children: [{ value: 'veg', label: '野菜' }, { value: 'fruit', label: '果物' }] },
  { value: 'misc', label: 'その他' },
];
const key = (el: Element, k: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
const formOf = (host: HTMLElement) => $<HTMLFormElement>(host, 'form');

describe('Tree form value', () => {
  test('single: submits the selected value under name', () => {
    const value = signal('misc');
    const host = render(() => html`<form>${Tree({ nodes, selection: 'single', value, name: 'cat' })}</form>`);
    expect(new FormData(formOf(host)).getAll('cat')).toEqual(['misc']);
    value.set('');
    expect(new FormData(formOf(host)).getAll('cat')).toEqual([]);
  });

  test('multiple: submits each checked value under name', () => {
    const values = signal<readonly string[]>(['veg', 'fruit', 'food']);
    const host = render(() => html`<form>${Tree({ nodes, selection: 'multiple', values, name: 'cat' })}</form>`);
    expect(new FormData(formOf(host)).getAll('cat')).toEqual(['veg', 'fruit', 'food']);
  });

  test('none: submits nothing', () => {
    const host = render(() => html`<form>${Tree({ nodes, name: 'cat' })}</form>`);
    expect(new FormData(formOf(host)).getAll('cat')).toEqual([]);
  });

  test('required blocks submission until something is selected', () => {
    const value = signal('');
    const host = render(() => html`<form>${Tree({ nodes, selection: 'single', value, name: 'cat', required: true })}</form>`);
    expect($(host, '[role=tree]').getAttribute('aria-required')).toBe('true');
    expect(formOf(host).checkValidity()).toBe(false);
    value.set('misc');
    expect(formOf(host).checkValidity()).toBe(true);
  });
});

describe('Tree appearance', () => {
  test('invalid sets aria-invalid and the invalid ring', () => {
    const invalid = signal(true);
    const host = render(() => Tree({ nodes, invalid }));
    const tree = $(host, '[role=tree]');
    expect(tree.getAttribute('aria-invalid')).toBe('true');
    expect(tree.className).toContain('ring-invalid');
    invalid.set(false);
    expect(tree.getAttribute('aria-invalid')).toBeNull();
    expect(tree.className).not.toContain('ring-invalid');
  });

  test('size changes the row height and text', () => {
    const host = render(() => Tree({ nodes, size: 'lg' }));
    const row = $(host, '[data-value=misc] > div');
    expect(row.className).toContain('text-base');
    expect(row.className).not.toContain('text-sm');
  });
});

describe('Tree without selection', () => {
  test('Enter and Space toggle an expandable item', () => {
    const expanded = signal<readonly string[]>([]);
    const host = render(() => Tree({ nodes, expanded }));
    const food = $<HTMLElement>(host, '[data-value=food]');
    food.focus();
    key(food, 'Enter');
    expect(expanded()).toEqual(['food']);
    key(food, ' ');
    expect(expanded()).toEqual([]);
  });
});

describe('Tree disabled', () => {
  test('keyboard and mouse change nothing', () => {
    const expanded = signal<readonly string[]>([]);
    const host = render(() => Tree({ nodes, expanded, disabled: true }));
    const food = $<HTMLElement>(host, '[data-value=food]');
    food.focus();
    key(food, 'Enter');
    key(food, ' ');
    key(food, 'ArrowRight');
    key(food, '*');
    ($(food, ':scope > div') as HTMLElement).click();
    ($(food, ':scope > div > span') as HTMLElement).click();
    expect(expanded()).toEqual([]);
  });

  test('selection does not change and nothing is submitted', () => {
    const value = signal('misc');
    const host = render(() => html`<form>${Tree({ nodes, selection: 'single', value, name: 'cat', disabled: true })}</form>`);
    const food = $<HTMLElement>(host, '[data-value=food]');
    food.focus();
    key(food, 'Enter');
    ($(food, ':scope > div') as HTMLElement).click();
    expect(value()).toBe('misc');
    expect(new FormData(formOf(host)).getAll('cat')).toEqual([]);
  });
});
