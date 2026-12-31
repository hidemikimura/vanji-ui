import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from 'vitest';
import { apiExports, apiMembers } from '../../site/plugins/api';
import { timingOf } from './component-doc';

const root = resolve(import.meta.dirname, '../..');
/** Drawer は Dialog の、CodeEditor は CodeMirror の処理で書き戻す。Kanban・Tabs は isWritable で直接書く */
const WRITES = /(?:model|writeBack|held)(?:<[^(]*>)?\(props\.(\w+)|props\.(\w+)\.set\(/g;

const writtenProps = (dir: string): string[] => {
  const files = readdirSync(resolve(root, dir)).filter(f => f.endsWith('.ts') && !f.endsWith('.test.ts'));
  return [...new Set(files.flatMap(f => [...readFileSync(resolve(root, dir, f), 'utf8').matchAll(WRITES)].map(m => (m[1] ?? m[2])!)))];
};

test('every prop a component writes back to is documented as two-way', () => {
  const props = apiExports().filter(e => e.kind === 'interface' && /Props$/.test(e.name));
  const dirs = [...new Set(props.map(e => e.file.replace(/\/[^/]+$/, '')))].filter(dir => dir.startsWith('src/components/'));
  const undocumented = dirs.flatMap(dir => {
    const members = props.filter(e => e.file.startsWith(`${dir}/`)).flatMap(e => apiMembers(e.name) ?? []);
    return writtenProps(dir).filter(name => !members.some(m => m.name === name && ['双方向', 'シグナルが必須'].includes(timingOf(m)))).map(name => `${dir}: ${name}`);
  });
  expect(dirs.length).toBeGreaterThan(40);
  expect(undocumented).toEqual([]);
}, 30_000);

test('classifies when a prop is read from its type', () => {
  const timing = (type: string, name: string) => timingOf(apiMembers(type)!.find(m => m.name === name)!);

  expect(timing('InputProps', 'value')).toBe('双方向');
  expect(timing('InputProps', 'placeholder')).toBe('追従');
  expect(timing('InputProps', 'type')).toBe('作成時');
  expect(timing('InputProps', 'onInput')).toBe('コールバック');
  expect(timing('ComboboxProps', 'load')).toBe('関数');
  expect(timing('DialogProps', 'footer')).toBe('中身');
  expect(timing('TableProps', 'disabled')).toBe('追従');
}, 30_000);
