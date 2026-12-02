import { html, signal } from '@hidemikimura/vanji';
import { describe, expect, test, vi } from 'vitest';
import { $, render } from '../test-utils';
import { Avatar, AvatarGroup } from './avatar/avatar';
import { initials } from './avatar/initials';
import { Banner } from './banner/banner';
import { Breadcrumb } from './breadcrumb/breadcrumb';
import { DescriptionList } from './description-list/description-list';
import { EmptyState } from './empty-state/empty-state';
import { PageHeader } from './page-header/page-header';
import { Pagination, pageRange } from './pagination/pagination';
import { clampProgress, Progress } from './progress/progress';
import { Skeleton } from './skeleton/skeleton';
import { Stepper, stepStatus } from './stepper/stepper';
import { Tag, TagGroup } from './tag/tag';

describe('Avatar', () => {
  test('initials for Latin and Japanese names', () => {
    expect(initials('Taro Yamada')).toBe('TY');
    expect(initials('ada lovelace byron')).toBe('AB');
    expect(initials('山田 太郎')).toBe('山');
    expect(initials('  ')).toBe('');
  });

  test('shows initials, an image, and falls back when the image fails', () => {
    const src = signal<string | undefined>(undefined);
    const host = render(() => Avatar({ name: 'Hanako Sato', src }));
    const avatar = $(host, '.vj-avatar');
    expect(avatar.getAttribute('role')).toBe('img');
    expect(avatar.getAttribute('aria-label')).toBe('Hanako Sato');
    expect(avatar.textContent).toBe('HS');
    src.set('/a.png');
    const img = $<HTMLImageElement>(avatar, 'img');
    img.dispatchEvent(new Event('error'));
    expect(avatar.querySelector('img')).toBeNull();
    expect(avatar.textContent).toBe('HS');
  });

  test('without a name it is decorative and shows an icon', () => {
    const host = render(() => Avatar());
    const avatar = $(host, '.vj-avatar');
    expect(avatar.getAttribute('aria-hidden')).toBe('true');
    expect(avatar.querySelector('svg')).not.toBeNull();
  });

  test('group shows up to max and summarises the rest', () => {
    const people = [{ name: 'A' }, { name: 'B' }, { name: 'C' }, { name: 'D' }];
    const host = render(() => AvatarGroup({ people, max: 2, label: '担当者' }));
    expect(host.querySelectorAll('.vj-avatar').length).toBe(2);
    const more = $(host, '[role=img]:not(.vj-avatar)');
    expect(more.textContent).toBe('+2');
    expect(more.getAttribute('aria-label')).toBe('ほか 2 人（C、D）');
    expect($(host, '[role=group]').getAttribute('aria-label')).toBe('担当者');
  });
});

describe('Tag', () => {
  test('removable tags call onRemove and move focus to the next tag', () => {
    const tags = signal(['東京', '大阪', '福岡']);
    const host = render(() =>
      TagGroup({ label: '地域' }, () => tags().map(name => Tag({ removable: true, onRemove: v => tags.update(l => l.filter(x => x !== v)) }, name))),
    );
    const buttons = () => [...host.querySelectorAll<HTMLButtonElement>('.vj-tag-remove')];
    expect(buttons()[0].getAttribute('aria-label')).toBe('東京 を外す');
    buttons()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true }));
    expect(tags()).toEqual(['大阪', '福岡']);
    expect(host.textContent).not.toContain('東京');
  });

  test('passes value when given', () => {
    const onRemove = vi.fn();
    const host = render(() => Tag({ removable: true, value: 'tokyo', onRemove }, '東京'));
    $<HTMLButtonElement>(host, 'button').click();
    expect(onRemove).toHaveBeenCalledWith('tokyo');
  });
});

describe('Banner, Progress, Skeleton, EmptyState', () => {
  test('banner role and dismiss', () => {
    const host = render(() => Banner({ variant: 'danger', dismissible: true, actions: html`<a href="#">詳細</a>` }, '障害が発生しています'));
    const banner = $(host, '.vj-banner');
    expect(banner.getAttribute('role')).toBe('alert');
    $<HTMLButtonElement>(banner, 'button').click();
    expect(banner.hidden).toBe(true);
  });

  test('progress values, clamping and indeterminate', () => {
    expect(clampProgress(150, 100)).toBe(100);
    expect(clampProgress(-1, 100)).toBe(0);
    expect(clampProgress(Number.NaN, 100)).toBeUndefined();
    const value = signal<number | undefined>(25);
    const host = render(() => Progress({ value, max: 50, label: '取り込み', showValue: true }));
    const bar = $(host, '[role=progressbar]');
    expect(bar.getAttribute('aria-valuenow')).toBe('25');
    expect(bar.getAttribute('aria-valuemax')).toBe('50');
    expect(bar.textContent).toContain('50%');
    value.set(undefined);
    expect(bar.hasAttribute('aria-valuenow')).toBe(false);
    expect(bar.hasAttribute('data-indeterminate')).toBe(true);
  });

  test('skeleton lines are clamped and hidden from assistive tech', () => {
    const host = render(() => Skeleton({ lines: 99 }));
    const skeleton = $(host, '.vj-skeleton');
    expect(skeleton.children.length).toBe(20);
    expect(skeleton.getAttribute('aria-hidden')).toBe('true');
    const circle = render(() => Skeleton({ variant: 'circle', width: '3rem' }));
    expect($(circle, '.vj-skeleton').getAttribute('style')).toContain('3rem');
  });

  test('empty state heading level', () => {
    const host = render(() => EmptyState({ heading: '注文はまだありません', description: '最初の注文を作りましょう', level: 9 }));
    expect($(host, '[role=heading]').getAttribute('aria-level')).toBe('6');
    expect(host.textContent).toContain('最初の注文を作りましょう');
  });
});

describe('DescriptionList, PageHeader, Breadcrumb', () => {
  test('content passed as a getter stays reactive', () => {
    const count = signal(1);
    const host = render(() => DescriptionList({ items: [{ label: '件数', value: () => `${count()} 件` }] }));
    expect($(host, 'dd').textContent).toBe('1 件');
    count.set(2);
    expect($(host, 'dd').textContent).toBe('2 件');
  });

  test('description list uses dt/dd', () => {
    const host = render(() => DescriptionList({ items: [{ label: '名前', value: '山田' }, { label: 'メール', value: 'a@example.com' }] }));
    expect([...host.querySelectorAll('dt')].map(d => d.textContent)).toEqual(['名前', 'メール']);
    expect(host.querySelectorAll('dd').length).toBe(2);
  });

  test('page header with breadcrumb and actions', () => {
    const host = render(() =>
      PageHeader({ heading: '注文一覧', description: '今月の注文', breadcrumb: Breadcrumb({ items: [{ label: 'ホーム', href: '/' }, { label: '注文' }] }), actions: html`<button>新規</button>` }),
    );
    expect($(host, '[role=heading]').getAttribute('aria-level')).toBe('1');
    const links = host.querySelectorAll('nav a');
    expect(links.length).toBe(1);
    expect($(host, '[aria-current=page]').textContent).toBe('注文');
    expect($(host, 'nav').getAttribute('aria-label')).toBe('パンくずリスト');
  });
});

describe('Stepper', () => {
  const steps = [
    { value: 'info', label: '基本情報' },
    { value: 'pay', label: '支払い', description: 'カード' },
    { value: 'done', label: '確認' },
  ];

  test('stepStatus', () => {
    expect(stepStatus(['a', 'b', 'c'], 'b', 0)).toBe('complete');
    expect(stepStatus(['a', 'b', 'c'], 'b', 1)).toBe('current');
    expect(stepStatus(['a', 'b', 'c'], 'x', 0)).toBe('upcoming');
  });

  test('marks current step and lets you go back when navigable', () => {
    const value = signal('pay');
    const onChange = vi.fn((v: string) => value.set(v));
    const host = render(() => Stepper({ steps, value, navigable: true, onChange }));
    const items = [...host.querySelectorAll('li')];
    expect(items[1].getAttribute('aria-current')).toBe('step');
    expect(items[0].textContent).toContain('1/3');
    expect(items[0].textContent).toContain('：済');
    const back = $<HTMLButtonElement>(items[0], 'button');
    back.click();
    expect(onChange).toHaveBeenCalledWith('info');
    expect(items[0].getAttribute('aria-current')).toBe('step');
    expect(items[0].querySelector('button')).toBeNull();
  });
});

describe('Pagination', () => {
  test('pageRange collapses long ranges', () => {
    expect(pageRange(1, 5, 1)).toEqual([1, 2, 3, 4, 5]);
    expect(pageRange(1, 20, 1)).toEqual([1, 2, 3, 4, 5, 'ellipsis', 20]);
    expect(pageRange(10, 20, 1)).toEqual([1, 'ellipsis', 9, 10, 11, 'ellipsis', 20]);
    expect(pageRange(20, 20, 1)).toEqual([1, 'ellipsis', 16, 17, 18, 19, 20]);
  });

  test('changes the page, keeps the clicked button, and shows the summary', () => {
    const page = signal(1);
    const host = render(() => Pagination({ page, total: 95, pageSize: 10 }));
    expect(host.textContent).toContain('95 件中 1〜10 件');
    const prev = $<HTMLButtonElement>(host, 'button[aria-label="前のページ"]');
    expect(prev.disabled).toBe(true);
    const two = $<HTMLButtonElement>(host, 'button[aria-label="2 ページ目"]');
    two.click();
    expect(page()).toBe(2);
    expect(two.isConnected).toBe(true);
    expect(two.getAttribute('aria-current')).toBe('page');
    expect(prev.disabled).toBe(false);
    $<HTMLButtonElement>(host, 'button[aria-label="次のページ"]').click();
    expect(page()).toBe(3);
    expect(host.textContent).toContain('21〜30');
  });

  test('renders links with hrefTemplate', () => {
    const host = render(() => Pagination({ page: 2, totalPages: 3, hrefTemplate: '?page={page}' }));
    expect($<HTMLAnchorElement>(host, 'a[aria-label="3 ページ目"]').getAttribute('href')).toBe('?page=3');
    expect($(host, 'a[aria-current=page]').textContent).toBe('2');
  });
});
