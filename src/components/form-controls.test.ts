import { computed, signal } from '@hidemikimura/vanji';
import { describe, expect, test, vi } from 'vitest';
import { $, render } from '../test-utils';
import { Checkbox } from './checkbox/checkbox';
import { Field } from './field/field';
import { Input } from './input/input';
import { RadioGroup } from './radio-group/radio-group';
import { Select } from './select/select';
import { Switch } from './switch/switch';
import { Textarea } from './textarea/textarea';

const type = (el: HTMLInputElement | HTMLTextAreaElement, value: string) => {
  el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
};

describe('Input', () => {
  test('binds a writable signal in both directions', () => {
    const name = signal('山田');
    const host = render(() => Input({ value: name }));
    const input = $<HTMLInputElement>(host, 'input');
    expect(input.value).toBe('山田');
    type(input, '佐藤');
    expect(name()).toBe('佐藤');
    name.set('鈴木');
    expect(input.value).toBe('鈴木');
  });

  test('reports input and change values to callbacks', () => {
    const onInput = vi.fn();
    const onChange = vi.fn();
    const host = render(() => Input({ onInput, onChange }));
    const input = $<HTMLInputElement>(host, 'input');
    type(input, 'abc');
    input.dispatchEvent(new Event('change'));
    expect(onInput).toHaveBeenCalledWith('abc', expect.any(Event));
    expect(onChange).toHaveBeenCalledWith('abc', expect.any(Event));
  });

  test('sets aria-invalid and disabled from signals', () => {
    const invalid = signal(false);
    const disabled = signal(false);
    const host = render(() => Input({ invalid, disabled, type: 'email', placeholder: 'mail' }));
    const input = $<HTMLInputElement>(host, 'input');
    expect(input.type).toBe('email');
    expect(input.placeholder).toBe('mail');
    expect(input.getAttribute('aria-invalid')).toBeNull();
    invalid.set(true);
    disabled.set(true);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.disabled).toBe(true);
  });
});

describe('Field', () => {
  test('connects label, hint and error to the control', () => {
    const name = signal('');
    const error = computed(() => (name() ? '' : '名前を入力してください'));
    const host = render(() => Field({ label: '名前', hint: '姓と名', error, required: true }, f => Input({ ...f, value: name })));
    const input = $<HTMLInputElement>(host, 'input');
    const label = $<HTMLLabelElement>(host, 'label');
    expect(label.htmlFor).toBe(input.id);
    expect(input.required).toBe(true);
    const described = () => (input.getAttribute('aria-describedby') ?? '').split(' ').map(id => document.getElementById(id)?.textContent);
    expect(described()).toEqual(['姓と名', '名前を入力してください']);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    type(input, '山田');
    expect(described()).toEqual(['姓と名']);
    expect(input.getAttribute('aria-invalid')).toBeNull();
    expect(host.textContent).toContain('必須');
  });
});

describe('Textarea', () => {
  test('binds value and rows', () => {
    const text = signal('a');
    const host = render(() => Textarea({ value: text, rows: 5 }));
    const textarea = $<HTMLTextAreaElement>(host, 'textarea');
    expect(textarea.rows).toBe(5);
    expect(textarea.value).toBe('a');
    type(textarea, 'b');
    expect(text()).toBe('b');
  });
});

describe('Select', () => {
  const options = [
    { value: 'admin', label: '管理者' },
    { value: 'editor', label: '編集者' },
    { value: 'viewer', label: '閲覧者', disabled: true },
  ];

  test('renders options with a placeholder and binds the value', () => {
    const role = signal('editor');
    const host = render(() => Select({ value: role, options, placeholder: true }));
    const select = $<HTMLSelectElement>(host, 'select');
    expect([...select.options].map(o => o.textContent)).toEqual(['選択してください', '管理者', '編集者', '閲覧者']);
    expect(select.value).toBe('editor');
    expect(select.options[3].disabled).toBe(true);
    select.value = 'admin';
    select.dispatchEvent(new Event('change'));
    expect(role()).toBe('admin');
    role.set('editor');
    expect(select.value).toBe('editor');
  });

  test('follows a reactive option list', () => {
    const list = signal([{ value: 'a', label: 'A' }]);
    const host = render(() => Select({ options: list }));
    list.update(l => [...l, { value: 'b', label: 'B' }]);
    expect($<HTMLSelectElement>(host, 'select').options.length).toBe(2);
  });
});

describe('Checkbox and Switch', () => {
  test('checkbox toggles a signal and shows indeterminate', () => {
    const agree = signal(false);
    const indeterminate = signal(true);
    const host = render(() => Checkbox({ checked: agree, indeterminate }, '同意する'));
    const input = $<HTMLInputElement>(host, 'input');
    expect(input.indeterminate).toBe(true);
    expect(host.textContent).toContain('同意する');
    input.click();
    expect(agree()).toBe(true);
    indeterminate.set(false);
    expect(input.indeterminate).toBe(false);
  });

  test('switch has the switch role and reports changes', () => {
    const onChange = vi.fn();
    const host = render(() => Switch({ onChange, label: '通知' }));
    const input = $<HTMLInputElement>(host, 'input');
    expect(input.getAttribute('role')).toBe('switch');
    expect(input.getAttribute('aria-label')).toBe('通知');
    input.click();
    expect(onChange).toHaveBeenCalledWith(true, expect.any(Event));
  });
});

describe('RadioGroup', () => {
  test('selects one option and follows the signal', () => {
    const plan = signal<string | undefined>('free');
    const host = render(() =>
      RadioGroup({
        value: plan,
        options: [
          { value: 'free', label: '無料' },
          { value: 'pro', label: 'プロ', description: '月 1,000 円' },
        ],
      }),
    );
    const radios = [...host.querySelectorAll<HTMLInputElement>('input[type=radio]')];
    expect(host.querySelector('[role=radiogroup]')).not.toBeNull();
    expect(radios.map(r => r.checked)).toEqual([true, false]);
    expect(radios[0].name).toBe(radios[1].name);
    radios[1].click();
    expect(plan()).toBe('pro');
    plan.set('free');
    expect(radios.map(r => r.checked)).toEqual([true, false]);
    expect(host.textContent).toContain('月 1,000 円');
  });

  test('segmented appearance renders the labels', () => {
    const host = render(() => RadioGroup({ appearance: 'segmented', options: [{ value: 'd', label: '日' }, { value: 'w', label: '週' }] }));
    expect(host.textContent?.replace(/\s/g, '')).toBe('日週');
  });
});
