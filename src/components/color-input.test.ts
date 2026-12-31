import { signal } from '@hidemikimura/vanji';
import { describe, expect, test, vi } from 'vitest';
import { $, render } from '../test-utils';
import { ColorInput } from './color-input/color-input';
import { hslToRgb, parseColor, rgbToHsl, toHex } from './color-input/color-utils';

describe('color utils', () => {
  test('parses hex in many forms', () => {
    expect(parseColor('#4F46E5')).toEqual({ r: 79, g: 70, b: 229, a: 1 });
    expect(parseColor('４６ｅ')).toEqual({ r: 68, g: 102, b: 238, a: 1 });
    expect(parseColor('#4f46e580')).toBeUndefined();
    expect(parseColor('#4f46e580', true)?.a).toBe(0.5);
    expect(parseColor('red')).toBeUndefined();
  });

  test('round-trips through HSL', () => {
    expect(toHex(hslToRgb(rgbToHsl(parseColor('#ff8000')!)))).toBe('#ff8000');
    expect(toHex({ r: 255, g: 255, b: 255, a: 1 })).toBe('#ffffff');
    expect(toHex({ r: 0, g: 0, b: 0, a: 0.5 })).toBe('#00000080');
    expect(rgbToHsl({ r: 255, g: 0, b: 0, a: 1 })).toEqual({ h: 0, s: 100, l: 50, a: 1 });
  });
});

describe('ColorInput', () => {
  test('normalises typed colors and flags invalid input', () => {
    const value = signal('');
    const onChange = vi.fn();
    const host = render(() => ColorInput({ value, onChange }));
    const input = $<HTMLInputElement>(host, 'input:not([type=range])');
    input.value = '#4F46E5';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('change'));
    expect(value()).toBe('#4f46e5');
    expect(onChange).toHaveBeenCalledWith('#4f46e5');
    input.value = 'nope';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('change'));
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(value()).toBe('#4f46e5');
  });

  test('the invalid message names the format that alpha accepts', () => {
    const typeText = (input: HTMLInputElement, text: string) => {
      input.value = text;
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new Event('change'));
    };
    const plain = render(() => ColorInput({}));
    typeText($<HTMLInputElement>(plain, 'input:not([type=range])'), 'nope');
    expect($(plain, 'p').textContent).toBe('#RRGGBB の形で入力してください');
    const withAlpha = render(() => ColorInput({ alpha: true }));
    typeText($<HTMLInputElement>(withAlpha, 'input:not([type=range])'), 'nope');
    expect($(withAlpha, 'p').textContent).toBe('#RRGGBB または #RRGGBBAA の形で入力してください');
  });

  test('submits the committed value with a hidden input and blocks submit while invalid', () => {
    const form = document.createElement('form');
    document.body.append(form);
    const value = signal('#4f46e5');
    const host = render(() => ColorInput({ value, name: 'color' }));
    form.append(host);
    const input = $<HTMLInputElement>(host, 'input:not([type=range]):not([type=hidden])');
    expect(input.hasAttribute('name')).toBe(false);
    expect(new FormData(form).getAll('color')).toEqual(['#4f46e5']);
    input.value = 'nope';
    input.dispatchEvent(new Event('input'));
    expect(new FormData(form).getAll('color')).toEqual(['#4f46e5']);
    input.dispatchEvent(new Event('change'));
    expect(form.checkValidity()).toBe(false);
    expect(input.validationMessage).toBe('#RRGGBB の形で入力してください');
    input.value = '#00ff00';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('change'));
    expect(form.checkValidity()).toBe(true);
    expect(new FormData(form).getAll('color')).toEqual(['#00ff00']);
  });

  test('popup sliders and presets change the value', () => {
    const value = signal('#ff0000');
    const host = render(() => ColorInput({ value }));
    $<HTMLButtonElement>(host, 'button[aria-label="色を選ぶ"]').click();
    const hue = $<HTMLInputElement>(host, 'input[type=range]');
    expect(document.activeElement).toBe(hue);
    hue.value = '120';
    hue.dispatchEvent(new Event('input'));
    expect(value()).toBe('#00ff00');
    $<HTMLButtonElement>(host, 'button[aria-label="#4f46e5"]').click();
    expect(value()).toBe('#4f46e5');
    expect($(host, 'button[aria-label="#4f46e5"]').getAttribute('aria-pressed')).toBe('true');
  });

  test('a read-only getter value follows outside changes', () => {
    const source = signal('#111111');
    const host = render(() => ColorInput({ value: () => source() }));
    const input = $<HTMLInputElement>(host, 'input:not([type=range])');
    expect(input.value).toBe('#111111');
    source.set('#222222');
    expect(input.value).toBe('#222222');
  });

  test('alpha adds an opacity slider', () => {
    const value = signal('#000000');
    const host = render(() => ColorInput({ value, alpha: true }));
    $<HTMLButtonElement>(host, 'button[aria-label="色を選ぶ"]').click();
    const sliders = host.querySelectorAll<HTMLInputElement>('input[type=range]');
    expect(sliders.length).toBe(4);
    sliders[3].value = '0.5';
    sliders[3].dispatchEvent(new Event('input'));
    expect(value()).toBe('#00000080');
  });
});
