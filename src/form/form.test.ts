import { each, html, root } from '@hidemikimura/vanji';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { Input } from '../components/input/input';
import { $, render } from '../test-utils';
import { createForm, FormField, FormSubmitError, type Form, type FormOptions } from './index';

interface Order {
  title: string;
  email: string;
  address: { city: string };
  tags: string[];
  lines: { id: string; item: string; quantity: string }[];
}
const INITIAL: Order = {
  title: '注文',
  email: 'a@example.com',
  address: { city: '東京' },
  tags: ['x'],
  lines: [
    { id: '1', item: 'りんご', quantity: '1' },
    { id: '2', item: 'みかん', quantity: '2' },
    { id: '3', item: 'ぶどう', quantity: '3' },
  ],
};
const make = (options: Partial<FormOptions<Order>> = {}): Form<Order> => root(() => createForm<Order>({ initial: INITIAL, onSubmit: () => {}, ...options }));
const deferred = <T = void>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => ((resolve = res), (reject = rej)));
  return { promise, resolve, reject };
};
const items = (form: Form<Order>) => form.values().lines.map(l => l.item);

describe('values and dirty state', () => {
  test('tracks changes for the form and each field, and compares with the baseline', () => {
    const form = make();
    const city = form.field('address.city');
    city.value.set('大阪');
    expect([form.dirty(), city.dirty(), form.field('title').dirty()]).toEqual([true, true, false]);
    expect(form.values().address.city).toBe('大阪');
    expect(INITIAL.address.city).toBe('東京');
    city.value.set('東京');
    expect(form.dirty()).toBe(false);
  });

  test('reset restores the baseline or takes a new one', () => {
    const form = make();
    form.field('title').value.set('変更');
    form.field('title').touch();
    form.reset();
    expect([form.values().title, form.dirty(), form.field('title').touched()]).toEqual(['注文', false, false]);
    form.reset({ ...INITIAL, title: '別の注文' });
    expect([form.field('title').value(), form.dirty()]).toEqual(['別の注文', false]);
  });

  test('fields first used by a removed component keep working', () => {
    const form = make();
    root(dispose => {
      form.field('title').value();
      dispose();
    });
    form.field('title').value.set('続き');
    expect(form.field('title').value()).toBe('続き');
  });
});

describe('sync validation', () => {
  const validate: FormOptions<Order>['validate'] = (v, issue) => {
    if (!v.title) issue('title', '入力してください');
    if (v.address.city === v.title) issue('address.city', '件名と違う値にしてください');
    v.lines.forEach((l, i) => Number(l.quantity) > 0 || issue(`lines.${i}.quantity`, '1 以上'));
    if (!v.lines.length) issue('lines', '1 行以上');
  };

  test('shows an error after the field was left, or after a submit', async () => {
    const form = make({ validate });
    const title = form.field('title');
    title.value.set('');
    expect([title.error(), title.issue(), form.valid()]).toEqual(['', '入力してください', false]);
    title.touch();
    expect(title.error()).toBe('入力してください');
    const other = make({ validate, initial: { ...INITIAL, title: '' } });
    expect(await other.submit()).toBe('invalid');
    expect(other.field('title').error()).toBe('入力してください');
  });

  test('showErrors: submit and always', () => {
    const late = make({ validate, showErrors: 'submit' });
    late.field('title').value.set('');
    late.field('title').touch();
    expect(late.field('title').error()).toBe('');
    const early = make({ validate, showErrors: 'always' });
    early.field('title').value.set('');
    expect(early.field('title').error()).toBe('入力してください');
  });

  test('validates across fields', () => {
    const form = make({ validate, showErrors: 'always' });
    form.field('title').value.set('東京');
    expect(form.field('address.city').error()).toBe('件名と違う値にしてください');
  });

  test('form-level issues appear after a submit', async () => {
    const form = make({ validate: (_, issue) => issue('', '合計が違います') });
    expect(form.error()).toBe('');
    expect(await form.submit()).toBe('invalid');
    expect(form.error()).toBe('合計が違います');
  });
});

describe('rows', () => {
  const validate: FormOptions<Order>['validate'] = (v, issue) => v.lines.forEach((l, i) => l.quantity === '0' && issue(`lines.${i}.quantity`, `${l.item}: 1 以上`));

  test('keeps errors, touched and dirty with their row when rows are moved, removed and added', () => {
    const form = make({ validate });
    const lines = form.list('lines');
    const [apple, orange, grape] = lines.rows();
    orange!.field('quantity').value.set('0');
    orange!.field('quantity').touch();
    const state = () => lines.rows().map(r => [r.field('item').value(), r.field('quantity').error(), r.field('quantity').touched(), r.field('quantity').dirty()]);

    grape!.move(-2);
    expect(items(form)).toEqual(['ぶどう', 'りんご', 'みかん']);
    apple!.remove();
    lines.insert(0, { id: '', item: '新規', quantity: '1' });
    expect(state()).toEqual([
      ['新規', '', false, true],
      ['ぶどう', '', false, false],
      ['みかん', 'みかん: 1 以上', true, true],
    ]);
    expect(lines.rows()[2]).toBe(orange);
    expect(orange!.index()).toBe(2);
  });

  test('moving at the edge does nothing, and undoing an addition is not a change', () => {
    const form = make();
    const lines = form.list('lines');
    lines.rows()[0]!.move(-1);
    expect(form.dirty()).toBe(false);
    lines.append({ id: '', item: '', quantity: '' });
    expect([form.dirty(), lines.dirty()]).toEqual([true, true]);
    lines.rows()[3]!.remove();
    expect(form.dirty()).toBe(false);
  });

  test('gives rows made from one object different keys', () => {
    const blank = { id: '', item: '', quantity: '' };
    const form = make({ initial: { ...INITIAL, lines: [blank, blank] } });
    const lines = form.list('lines');
    lines.append(blank);
    lines.append(blank);
    expect(new Set(lines.rows().map(r => r.key)).size).toBe(4);
    lines.rows()[0]!.field('item').value.set('a');
    expect(items(form)).toEqual(['a', '', '', '']);
  });

  test('a removed row comes back on reset, without its old state', () => {
    const form = make({ validate });
    const row = form.list('lines').rows()[0]!;
    row.field('quantity').value.set('0');
    row.field('quantity').touch();
    row.remove();
    form.reset();
    const back = form.list('lines').rows()[0]!;
    expect([back.field('item').value(), back.field('quantity').value(), back.field('quantity').touched()]).toEqual(['りんご', '1', false]);
  });
});

describe('async validation', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  test('ignores an old result that arrives after a newer one', async () => {
    const answers = new Map<string, ReturnType<typeof deferred<string>>>();
    const run = vi.fn((value: string) => {
      const d = deferred<string>();
      answers.set(value, d);
      return d.promise;
    });
    const form = make({ checks: { email: { run, delay: 100 } }, showErrors: 'always' });
    const email = form.field('email');
    email.value.set('old@x');
    await vi.advanceTimersByTimeAsync(100);
    email.value.set('new@x');
    await vi.advanceTimersByTimeAsync(100);
    expect(run.mock.calls.map(c => c[0])).toEqual(['old@x', 'new@x']);

    answers.get('new@x')!.resolve('');
    await vi.advanceTimersByTimeAsync(0);
    answers.get('old@x')!.resolve('使われています');
    await vi.advanceTimersByTimeAsync(0);
    expect([email.error(), email.validating()]).toEqual(['', false]);
  });

  test('waits for typing to stop, skips unchanged and invalid values, and never shows a result for another value', async () => {
    const run = vi.fn(async (value: string) => (value === 'used@x' ? '使われています' : ''));
    const form = make({ checks: { email: { run } }, showErrors: 'always', validate: (v, issue) => void (v.email.includes('@') || issue('email', '形')) });
    const email = form.field('email');
    await vi.advanceTimersByTimeAsync(1000);
    email.value.set('used');
    email.value.set('used@');
    email.value.set('used@x');
    expect(email.validating()).toBe(true);
    await vi.advanceTimersByTimeAsync(300);
    expect(run).toHaveBeenCalledTimes(1);
    expect(email.error()).toBe('使われています');
    email.value.set('free@x');
    expect(email.error()).toBe('');
  });

  test('submit checks at once and does not save when the check fails or finds an error', async () => {
    const onSubmit = vi.fn();
    const run = vi.fn(async (value: string): Promise<string> => {
      if (value === 'down@x') throw new Error('network');
      return value === 'used@x' ? '使われています' : '';
    });
    const form = make({ checks: { email: { run, delay: 10_000 } }, onSubmit });
    form.field('email').value.set('used@x');
    expect(await form.submit()).toBe('invalid');
    expect(form.field('email').error()).toBe('使われています');
    form.field('email').value.set('down@x');
    expect(await form.submit()).toBe('failed');
    expect(form.error()).toContain('確認できませんでした');
    expect(onSubmit).not.toHaveBeenCalled();
    form.field('email').value.set('free@x');
    expect(await form.submit()).toBe('saved');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  test('does not save when the checked value changes during the check', async () => {
    const onSubmit = vi.fn();
    const answer = deferred<string>();
    const form = make({ checks: { email: { run: () => answer.promise } }, onSubmit });
    form.field('email').value.set('a@x');
    const result = form.submit();
    form.field('email').value.set('b@x');
    expect(await result).toBe('failed');
    expect(onSubmit).not.toHaveBeenCalled();
    expect(form.error()).toContain('変わった');
  });

  test('checks fields of rows, and the result follows the row', async () => {
    const run = vi.fn(async (value: string) => (value === '欠番' ? '扱っていません' : ''));
    const form = make({ checks: { 'lines.*.item': { run, delay: 0 } }, showErrors: 'always' });
    const [first, second] = form.list('lines').rows();
    second!.field('item').value.set('欠番');
    await vi.advanceTimersByTimeAsync(0);
    first!.remove();
    expect(form.list('lines').rows()[0]!.field('item').error()).toBe('扱っていません');
    expect(run).toHaveBeenCalledTimes(1);
  });
});

describe('saving', () => {
  test('sends once, and keeps input typed while saving as a change', async () => {
    const answer = deferred();
    const onSubmit = vi.fn(() => answer.promise);
    const form = make({ onSubmit });
    form.field('title').value.set('保存する値');
    const first = form.submit();
    expect(form.saving()).toBe(true);
    expect(await form.submit()).toBe('busy');
    form.field('email').value.set('later@x');
    answer.resolve();
    expect(await first).toBe('saved');
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect([form.saving(), form.field('title').dirty(), form.field('email').dirty(), form.field('email').value()]).toEqual([false, false, true, 'later@x']);
  });

  test('keeps the input when saving fails, and does not show the raw error', async () => {
    const form = make({ onSubmit: () => Promise.reject(new Error('SQL error 42')) });
    form.field('title').value.set('残す');
    expect(await form.submit()).toBe('failed');
    expect([form.field('title').value(), form.dirty(), form.saving()]).toEqual(['残す', true, false]);
    expect(form.error()).toContain('保存できませんでした');
    expect(form.error()).not.toContain('SQL');
  });

  test('puts server errors on the row they were sent for, until its value changes', async () => {
    const answer = deferred();
    const form = make({ onSubmit: () => answer.promise });
    const [first, second] = form.list('lines').rows();
    first!.field('quantity').value();
    second!.field('quantity').value();
    const result = form.submit();
    second!.move(-1);
    answer.reject(new FormSubmitError({ fields: { 'lines.1.quantity': '在庫がありません', unknown: '未知の項目' }, form: '確認してください' }));
    expect(await result).toBe('failed');
    expect([second!.field('quantity').error(), first!.field('quantity').error()]).toEqual(['在庫がありません', '']);
    expect(form.error()).toBe('確認してください 未知の項目');
    second!.field('quantity').value.set('1');
    expect(second!.field('quantity').error()).toBe('');
  });

  test('takes values from the server, and keeps the row keys', async () => {
    const form = make({ onSubmit: v => ({ ...v, title: v.title.trim(), lines: v.lines.map((l, i) => ({ ...l, id: l.id || `new-${i}` })) }) });
    form.list('lines').append({ id: '', item: '梨', quantity: '1' });
    form.field('title').value.set(' 件名 ');
    const keys = form.list('lines').rows().map(r => r.key);
    expect(await form.submit()).toBe('saved');
    expect([form.values().title, form.values().lines[3]!.id, form.dirty()]).toEqual(['件名', 'new-3', false]);
    expect(form.list('lines').rows().map(r => r.key)).toEqual(keys);
  });

  test('reset during a save cancels it, and the late answer changes nothing', async () => {
    const answer = deferred<Order>();
    let abort!: AbortSignal;
    const form = make({ onSubmit: (_, ctx) => ((abort = ctx.signal), answer.promise) });
    form.field('title').value.set('x');
    const result = form.submit();
    await vi.waitFor(() => expect(abort).toBeDefined());
    form.reset();
    expect([abort.aborted, form.saving()]).toEqual([true, false]);
    answer.resolve({ ...INITIAL, title: '遅い応答' });
    expect(await result).toBe('cancelled');
    expect(form.values().title).toBe('注文');
  });

  test('save() waits for a save that is already running', async () => {
    const answer = deferred();
    const onSubmit = vi.fn(() => answer.promise);
    const form = make({ onSubmit });
    void form.submit();
    const saved = form.save();
    answer.resolve();
    expect(await saved).toBe(true);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  test('rebase keeps my changes on top of newer values', () => {
    const form = make();
    form.field('title').value.set('自分の変更');
    form.list('lines').rows()[1]!.field('quantity').value.set('20');
    form.rebase({
      ...INITIAL,
      email: 'other@x',
      lines: [{ id: '9', item: '追加', quantity: '9' }, { id: '2', item: '温州みかん', quantity: '2' }, { id: '3', item: 'ぶどう', quantity: '3' }],
    });
    const { title, email, lines } = form.values();
    expect([title, email]).toEqual(['自分の変更', 'other@x']);
    expect(lines).toEqual([{ id: '2', item: '温州みかん', quantity: '20' }, { id: '3', item: 'ぶどう', quantity: '3' }, { id: '9', item: '追加', quantity: '9' }]);
    expect(form.dirty()).toBe(true);
  });
});

describe('FormField', () => {
  test('binds the label, hint and error, writes the value, and moves focus to the first error', async () => {
    let form!: Form<Order>;
    const host = render(() => {
      form = createForm<Order>({ initial: INITIAL, onSubmit: () => {}, validate: (v, issue) => void (v.title || issue('title', '入力してください')) });
      return html`<form novalidate @submit=${form.handleSubmit}>
        ${FormField({ field: form.field('title'), label: '件名', hint: '短く', required: true }, (f, value) => Input({ ...f, value }))}
        ${each(form.list('lines').rows(), row => html`<div>${FormField({ field: row.field('item'), label: '品名' }, (f, value) => Input({ ...f, value }))}</div>`, { key: 'key' })}
        <button>保存</button>
      </form>`;
    });
    const input = $<HTMLInputElement>(host, 'input');
    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(form.values().title).toBe('');
    $(host, 'form').dispatchEvent(new Event('submit', { cancelable: true }));
    await vi.waitFor(() => expect(document.activeElement).toBe(input));
    const described = input.getAttribute('aria-describedby')!.split(' ').map(id => document.getElementById(id)!.textContent);
    expect([input.getAttribute('aria-invalid'), described, input.labels![0]!.textContent]).toEqual(['true', ['短く', '入力してください'], '件名']);

    const rowInputs = () => [...host.querySelectorAll('input')].slice(1);
    const [, second] = rowInputs();
    form.list('lines').rows()[0]!.remove();
    expect(rowInputs()[0]).toBe(second);
  });

  test.each([
    ['mouse', ['pointerdown', 'focus', 'pointerup', 'click']],
    ['touch', ['pointerdown', 'pointerup', 'focus', 'click']],
    ['drag without a click', ['pointerdown', 'focus', 'pointerup']],
  ])('shows the error only after the press is over, so that the button being pressed does not move (%s)', async (_, steps) => {
    const host = render(() => {
      const form = createForm<Order>({ initial: { ...INITIAL, title: '' }, onSubmit: () => {}, validate: (v, issue) => void (v.title || issue('title', '入力してください')) });
      return html`<div>${FormField({ field: form.field('title'), label: '件名' }, (f, value) => Input({ ...f, value }))}<button>保存</button></div>`;
    });
    vi.spyOn(document, 'hasFocus').mockReturnValue(true);
    const input = $<HTMLInputElement>(host, 'input');
    const button = $(host, 'button');
    const invalid = () => input.getAttribute('aria-invalid') === 'true';

    input.focus();
    for (const step of steps) {
      if (step === 'focus') button.focus();
      else button.dispatchEvent(new Event(step, { bubbles: true }));
      expect(invalid()).toBe(false);
    }
    await vi.waitFor(() => expect(invalid()).toBe(true));
  });

  test('shows the error at once when the field is left with the keyboard', () => {
    const host = render(() => {
      const form = createForm<Order>({ initial: { ...INITIAL, title: '' }, onSubmit: () => {}, validate: (v, issue) => void (v.title || issue('title', '入力してください')) });
      return html`<div>${FormField({ field: form.field('title'), label: '件名' }, (f, value) => Input({ ...f, value }))}<button>保存</button></div>`;
    });
    vi.spyOn(document, 'hasFocus').mockReturnValue(true);
    $(host, 'input').focus();
    $(host, 'button').focus();
    expect($(host, 'input').getAttribute('aria-invalid')).toBe('true');
  });
});
