import { html } from '@hidemikimura/vanji';
import { describe, expect, test } from 'vitest';
import { render } from '../../test-utils';
import { Tabs, type TabItem } from './tabs';

const key = (target: Element, k: string) => target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

describe('Tabs (disabled tabs)', () => {
  const items: TabItem[] = [
    { value: 'a', label: 'A', panel: html`<p>a</p>`, disabled: true },
    { value: 'b', label: 'B', panel: 'b' },
    { value: 'c', label: 'C', panel: 'c', disabled: true },
    { value: 'd', label: 'D', panel: 'd' },
    { value: 'e', label: 'E', panel: 'e', disabled: true },
  ];
  const setup = (activation?: 'auto' | 'manual') => {
    const host = render(() => Tabs({ items, activation }));
    const tabs = [...host.querySelectorAll<HTMLButtonElement>('[role=tab]')];
    const selected = () => tabs.find(t => t.getAttribute('aria-selected') === 'true')?.textContent;
    return { tabs, selected };
  };

  test('disabled tabs are never the roving tab stop', () => {
    const { tabs, selected } = setup();
    expect(selected()).toBe('B');
    expect(tabs.map(t => t.tabIndex)).toEqual([-1, 0, -1, -1, -1]);
    tabs[0].click();
    expect(selected()).toBe('B');
  });

  test('arrows, Home and End skip disabled tabs at the ends too', () => {
    const { tabs, selected } = setup();
    key(tabs[1], 'ArrowRight');
    expect(selected()).toBe('D');
    key(tabs[3], 'ArrowRight');
    expect(selected()).toBe('B');
    key(tabs[1], 'ArrowLeft');
    expect(selected()).toBe('D');
    key(tabs[3], 'Home');
    expect(selected()).toBe('B');
    key(tabs[1], 'End');
    expect(selected()).toBe('D');
    expect(document.activeElement).toBe(tabs[3]);
  });

  test('arrow keys still work when focus is on a disabled tab (clicked with the mouse)', () => {
    const { tabs, selected } = setup();
    tabs[2].focus();
    key(tabs[2], 'ArrowRight');
    expect(selected()).toBe('D');
    expect(document.activeElement).toBe(tabs[3]);
    tabs[2].focus();
    key(tabs[2], 'ArrowLeft');
    expect(selected()).toBe('B');
    tabs[4].focus();
    key(tabs[4], 'Home');
    expect(selected()).toBe('B');
  });

  test('manual: Enter on a disabled tab does nothing; arrows from it move focus to an enabled tab', () => {
    const { tabs, selected } = setup('manual');
    tabs[2].focus();
    key(tabs[2], 'Enter');
    expect(selected()).toBe('B');
    key(tabs[2], 'ArrowRight');
    expect(document.activeElement).toBe(tabs[3]);
    expect(tabs.map(t => t.tabIndex)).toEqual([-1, -1, -1, 0, -1]);
    key(tabs[3], 'Enter');
    expect(selected()).toBe('D');
  });
});
