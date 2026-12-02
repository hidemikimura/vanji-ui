import { describe, expectTypeOf, test } from 'vitest';
import type { CodeEditorProps } from '../code-editor/code-editor';
import type { CheckboxProps } from '../components/checkbox/checkbox';
import type { DualListboxProps } from '../components/dual-listbox/dual-listbox';
import type { FileInputProps } from '../components/file-input/file-input';
import type { InputProps } from '../components/input/input';
import type { SelectProps } from '../components/select/select';
import type { SwitchProps } from '../components/switch/switch';
import type { TextareaProps } from '../components/textarea/textarea';
import type { ControlProps } from './control';

// 部品が使わない ControlProps のメンバーは、型から外す（API の表にも出ない）。
// 型だけの試験なので、npx tsc --noEmit で確かめる。

describe('ControlProps members a component ignores are not in its props', () => {
  test('single controls labelled by <label for> have no labelledBy', () => {
    expectTypeOf<InputProps>().not.toHaveProperty('labelledBy');
    expectTypeOf<TextareaProps>().not.toHaveProperty('labelledBy');
    expectTypeOf<SelectProps>().not.toHaveProperty('labelledBy');
    expectTypeOf<CheckboxProps>().not.toHaveProperty('labelledBy');
    expectTypeOf<SwitchProps>().not.toHaveProperty('labelledBy');
  });

  test('FileInput, CodeEditor and DualListbox have no size', () => {
    expectTypeOf<DualListboxProps>().not.toHaveProperty('size');
    expectTypeOf<FileInputProps>().not.toHaveProperty('size');
    expectTypeOf<CodeEditorProps>().not.toHaveProperty('size');
  });

  test('the members they do use are kept', () => {
    expectTypeOf<InputProps>().toHaveProperty('describedBy');
    expectTypeOf<FileInputProps>().toHaveProperty('labelledBy');
    expectTypeOf<CodeEditorProps>().toHaveProperty('labelledBy');
    expectTypeOf<ControlProps>().toHaveProperty('labelledBy');
  });
});
