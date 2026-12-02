import { html, signal } from '@hidemikimura/vanji';
import { describe, expect, test } from 'vitest';
import { $, render } from '../../test-utils';
import { Kanban, type KanbanCardData } from './kanban';

const columns = [
  { value: 'todo', heading: '未着手' },
  { value: 'doing', heading: '作業中' },
];
const initial: KanbanCardData[] = [
  { value: 't1', column: 'todo', title: '設計' },
  { value: 't2', column: 'doing', title: 'レビュー', locked: true },
];
const setup = () => render(() => Kanban({ columns, cards: signal<readonly KanbanCardData[]>(initial), renderCard: c => html`<strong>${c.title}</strong>` }));

describe('Kanban accessibility', () => {
  test('the move button is reachable with Tab', () => {
    const host = setup();
    expect($<HTMLButtonElement>(host, '[data-card=t1] button').tabIndex).toBe(0);
  });

  test('locked cards show a lock and are described as not movable', () => {
    const host = setup();
    const card = $(host, '[data-card=t2]');
    expect(card.dataset.locked).toBe('');
    expect(card.querySelector('svg[data-lock]')).not.toBeNull();
    const described = card.getAttribute('aria-describedby') ?? '';
    const text = described.split(' ').map(id => document.getElementById(id)?.textContent).join(' ');
    expect(text).toContain('移動できません');
    expect($(host, '[data-card=t1]').hasAttribute('data-locked')).toBe(false);
  });
});
