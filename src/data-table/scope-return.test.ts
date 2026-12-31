import { root, signal } from '@hidemikimura/vanji';
import { expect, test } from 'vitest';
import { createSelection, createTableQuery } from './index';

test('does not bring back the selection or the page when the scope returns to an earlier value', () => {
  // Arrange
  const tenant = signal('a');
  const query = signal('x');
  const selection = root(() => createSelection({ owner: tenant, query, keepAcrossQueries: true }));
  const table = root(() => createTableQuery({ scope: () => ({ tenant: tenant(), query: query() }), pageSize: 20 }));
  selection.bind(() => [1, 2]).onSelectionChange([1]);
  table.page.set(3);
  expect([selection.count(10), table.page()]).toEqual([1, 3]);

  // Act
  tenant.set('b');
  expect([selection.count(10), table.page()]).toEqual([0, 1]);
  tenant.set('a');

  // Assert
  expect([selection.count(10), table.page()]).toEqual([0, 1]);

  selection.selectAll();
  query.set('y');
  expect(selection.isAll()).toBe(false);
  query.set('x');
  expect(selection.isAll()).toBe(false);
});

test('forgets the selection even when nothing read it while the scope was different', async () => {
  const tenant = signal('a');
  const selection = root(() => createSelection({ owner: tenant, query: () => '' }));
  selection.bind(() => [1, 2]).onSelectionChange([1]);

  tenant.set('b');
  await Promise.resolve();
  tenant.set('a');

  expect(selection.count(10)).toBe(0);
});
