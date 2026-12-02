import { signal } from '@hidemikimura/vanji';
import { describe, expect, test } from 'vitest';
import { $, render } from '../../test-utils';
import { SidebarNav } from './sidebar-nav';

describe('SidebarNav (current and compact)', () => {
  const items = [
    { label: 'ダッシュボード', href: '/' },
    { label: '設定', items: [{ label: 'プロフィール', href: '/profile' }, { label: 'チーム', href: '/team' }] },
  ];

  test('changing current updates only aria-current and keeps the DOM and the open state', () => {
    const current = signal('/team');
    const host = render(() => SidebarNav({ items, current }));
    const links = [...host.querySelectorAll('a')];
    const toggle = $<HTMLButtonElement>(host, 'button');
    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    current.set('/');
    expect([...host.querySelectorAll('a')]).toEqual(links);
    expect(links[0].isConnected).toBe(true);
    expect($(host, 'button')).toBe(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(links.map(a => a.getAttribute('aria-current'))).toEqual(['page', null, null]);
    current.set('/profile');
    expect(links.map(a => a.getAttribute('aria-current'))).toEqual([null, 'page', null]);
  });

  test('aria-expanded matches whether the group links are shown, also in compact', () => {
    const compact = signal(false);
    const host = render(() => SidebarNav({ items, compact }));
    const toggle = $<HTMLButtonElement>(host, 'button');
    const panel = $<HTMLUListElement>(host, `#${toggle.getAttribute('aria-controls')}`);
    const shown = () => !panel.classList.contains('hidden');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(shown()).toBe(false);
    compact.set(true);
    // 細い表示では、まとまりの中のリンクはいつも見える
    expect(shown()).toBe(true);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    // 細い表示では開閉しない
    toggle.click();
    expect(shown()).toBe(true);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    compact.set(false);
    expect(shown()).toBe(false);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });
});
