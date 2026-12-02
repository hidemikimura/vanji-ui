import { EditorView } from '@codemirror/view';
import { signal } from '@hidemikimura/vanji';
import { describe, expect, test, vi } from 'vitest';
import { $, render } from '../test-utils';
import { CodeEditor } from './code-editor';
import { variablePattern } from './variables';

describe('CodeEditor', () => {
  test('variable pattern', () => {
    expect([...'Hi {{ name }} and {{user.id}}'.matchAll(variablePattern('{{', '}}'))].map(m => m[1])).toEqual(['name', 'user.id']);
  });

  test('shows the value, marks variables and syncs from the signal', () => {
    const value = signal('こんにちは {{name}} さん {{oops}}');
    const host = render(() => CodeEditor({ value, variables: [{ name: 'name' }], label: '本文', name: 'body' }));
    const content = $(host, '.cm-content');
    expect(content.getAttribute('aria-label')).toBe('本文');
    const chips = [...host.querySelectorAll('.vj-code-variable')];
    expect(chips.map(c => c.textContent)).toEqual(['name', 'oops']);
    expect(chips[1].classList.contains('vj-code-variable-unknown')).toBe(true);
    expect(chips[1].getAttribute('title')).toBe('未定義の変数: oops');
    value.set('別の本文');
    expect(content.textContent).toBe('別の本文');
    expect($<HTMLInputElement>(host, 'input[type=hidden]').value).toBe('別の本文');
  });

  test('reports edits made in the editor', () => {
    const value = signal('');
    const onInput = vi.fn();
    const host = render(() => CodeEditor({ value, onInput }));
    const cm = EditorView.findFromDOM($(host, '.cm-editor'))!;
    cm.dispatch({ changes: { from: 0, insert: 'abc' } });
    expect(value()).toBe('abc');
    expect(onInput).toHaveBeenCalledWith('abc');
  });

  test('disabled and readonly are not editable', () => {
    const disabled = signal(true);
    const host = render(() => CodeEditor({ disabled }));
    expect($(host, '.cm-content').getAttribute('contenteditable')).toBe('false');
    disabled.set(false);
    expect($(host, '.cm-content').getAttribute('contenteditable')).toBe('true');
  });
});
