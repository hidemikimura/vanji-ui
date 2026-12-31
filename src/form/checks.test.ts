// ほかの項目に依存する、非同期の検証（checks の dependsOn）。
import { batch, root } from '@hidemikimura/vanji';
import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from 'vitest';
import { createForm, type Form, type FormCheck, type FormOptions } from './index';

interface Account {
  company: string;
  email: string;
  memo: string;
  lines: { warehouse: string; code: string; note: string }[];
}
const INITIAL: Account = {
  company: 'A',
  email: 'user@x',
  memo: '',
  lines: [
    { warehouse: '東', code: 'c1', note: '' },
    { warehouse: '東', code: 'c2', note: '' },
  ],
};
const deferred = <T>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(res => (resolve = res));
  return { promise, resolve };
};
const disposers: (() => void)[] = [];
const make = (options: Partial<FormOptions<Account>>): Form<Account> =>
  root(dispose => {
    disposers.push(dispose);
    return createForm<Account>({ initial: INITIAL, onSubmit: () => {}, showErrors: 'always', ...options });
  });
const wait = (ms = 0) => vi.advanceTimersByTimeAsync(ms);
const USED = 'この会社では使われています';
/** 会社 B では、どのメールアドレスも使われている。 */
const usedInB = () => vi.fn(async (_email: string, { values }: { values: Account }) => (values.company === 'B' ? USED : ''));
/** 応答を、テストから好きな順に返す検証。中止は無視する。 */
const manual = () => {
  const calls: { key: string; signal: AbortSignal; answer: (message: string) => void }[] = [];
  const run = (email: string, { values, signal }: { values: Account; signal: AbortSignal }) => {
    const d = deferred<string>();
    calls.push({ key: `${values.company}:${email}`, signal, answer: d.resolve });
    return d.promise;
  };
  return { calls, run };
};

let warn: MockInstance;
beforeEach(() => {
  vi.useFakeTimers();
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose();
  vi.useRealTimers();
  warn.mockRestore();
});

describe('checks that depend on other fields', () => {
  test('checks again when only the other field changes, and does not save with the old result', async () => {
    const onSubmit = vi.fn();
    const run = usedInB();
    const form = make({ checks: { email: { run, dependsOn: ['company'], delay: 0 } }, onSubmit });
    const email = form.field('email');
    email.value.set('new@x');
    await wait();
    expect([email.issue(), email.validating()]).toEqual(['', false]);

    form.field('company').value.set('B');
    expect(email.validating()).toBe(true);
    await wait();
    expect(email.error()).toBe(USED);
    expect(await form.submit()).toBe('invalid');
    expect(onSubmit).not.toHaveBeenCalled();
    expect(run).toHaveBeenCalledTimes(2);

    form.field('company').value.set('C');
    expect(email.error()).toBe('');
    expect(await form.submit()).toBe('saved');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  test('checks an unchanged field once a field it depends on has changed, and stops when it is changed back', async () => {
    const run = usedInB();
    const form = make({ checks: { email: { run, dependsOn: ['company'], delay: 0 } } });
    await wait();
    expect(run).not.toHaveBeenCalled();
    form.field('company').value.set('B');
    await wait();
    expect(form.field('email').error()).toBe(USED);
    form.field('company').value.set('A');
    expect([form.field('email').error(), form.field('email').validating()]).toEqual(['', false]);
    await wait();
    expect(run).toHaveBeenCalledTimes(1);
  });

  test('does not check again for fields it does not depend on', async () => {
    const run = usedInB();
    const form = make({ checks: { email: { run, dependsOn: ['company'], delay: 0 } } });
    form.field('company').value.set('C');
    await wait();
    form.field('memo').value.set('x');
    form.list('lines').rows()[0]!.remove();
    form.field('company').value.set('C');
    await wait();
    expect(await form.submit()).toBe('saved');
    expect(run).toHaveBeenCalledTimes(1);
  });

  test('aborts a running check, ignores its late answer, and keeps the newer result (out of order)', async () => {
    const { calls, run } = manual();
    const form = make({ checks: { email: { run, dependsOn: ['company'], delay: 0 } } });
    const email = form.field('email');
    form.field('company').value.set('B');
    await wait();
    form.field('company').value.set('C');
    await wait();
    expect(calls.map(c => [c.key, c.signal.aborted])).toEqual([['B:user@x', true], ['C:user@x', false]]);
    calls[1]!.answer('');
    await wait();
    calls[0]!.answer(USED);
    await wait();
    expect([email.issue(), email.validating()]).toEqual(['', false]);
  });

  test('B → C → B is a new check, not the answer of the first one', async () => {
    const { calls, run } = manual();
    const form = make({ checks: { email: { run, dependsOn: ['company'], delay: 0 } } });
    const email = form.field('email');
    for (const company of ['B', 'C', 'B']) {
      form.field('company').value.set(company);
      await wait();
    }
    expect(calls.map(c => [c.key, c.signal.aborted])).toEqual([['B:user@x', true], ['C:user@x', true], ['B:user@x', false]]);
    calls[0]!.answer('古い応答');
    calls[1]!.answer('古い応答');
    await wait();
    expect([email.issue(), email.validating()]).toEqual(['', true]);
    calls[2]!.answer(USED);
    await wait();
    expect([email.issue(), email.validating()]).toEqual([USED, false]);
  });

  test('gives the value, the dependencies and the form values of one moment', async () => {
    const seen: unknown[] = [];
    const form = make({
      checks: {
        email: {
          dependsOn: ['company'],
          delay: 100,
          run: (email, { values, dependency }) => void seen.push([email, dependency('company'), values.company, values.email, values.memo]),
        },
      },
    });
    form.field('company').value.set('B');
    await wait(50);
    batch(() => {
      form.field('email').value.set('new@x');
      form.field('company').value.set('C');
    });
    await wait(50);
    form.field('memo').value.set('待っている間の入力');
    await wait(50);
    expect(seen).toEqual([['new@x', 'C', 'C', 'new@x', '待っている間の入力']]);

    // 保存の検証は、送る値そのものを調べる
    form.field('company').value.set('D');
    const result = form.submit();
    form.field('memo').value.set('保存を押したあとの入力');
    expect(await result).toBe('saved');
    expect(seen[1]).toEqual(['new@x', 'D', 'D', 'new@x', '待っている間の入力']);
  });

  test('submit right after a change, also inside a batch, uses the current combination', async () => {
    const onSubmit = vi.fn();
    const run = usedInB();
    const form = make({ checks: { email: { run, dependsOn: ['company'] } }, onSubmit });
    form.field('email').value.set('new@x');
    await wait(300);
    let result!: Promise<unknown>;
    batch(() => {
      form.field('company').value.set('B');
      result = form.submit();
    });
    expect(await result).toBe('invalid');
    expect(onSubmit).not.toHaveBeenCalled();
    expect(run).toHaveBeenCalledTimes(2);
  });

  test('does not save when a dependency changes during the check of a submit', async () => {
    const onSubmit = vi.fn();
    const { calls, run } = manual();
    const form = make({ checks: { email: { run, dependsOn: ['company'] } }, onSubmit });
    form.field('company').value.set('C');
    const result = form.submit();
    await wait();
    form.field('company').value.set('B');
    calls[0]!.answer('');
    expect(await result).toBe('failed');
    expect(form.error()).toContain('変わった');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('a failed check is not a pass: submit runs it again', async () => {
    const run = vi.fn(async () => '').mockRejectedValueOnce(new Error('network'));
    const form = make({ checks: { email: { run, dependsOn: ['company'], delay: 0 } } });
    form.field('company').value.set('B');
    await wait();
    expect([form.field('email').issue(), form.field('email').validating()]).toEqual(['', false]);
    expect(await form.submit()).toBe('saved');
    expect(run).toHaveBeenCalledTimes(2);
  });

  test('waits while the field or a dependency has a sync error', async () => {
    const run = usedInB();
    const form = make({ checks: { email: { run, dependsOn: ['company'], delay: 0 } }, validate: (v, issue) => void (v.company || issue('company', '選んでください')) });
    form.field('company').value.set('');
    await wait();
    expect(run).not.toHaveBeenCalled();
    form.field('company').value.set('B');
    await wait();
    expect(form.field('email').error()).toBe(USED);
  });

  test('always: checks saved values too, and still checks again when a dependency changes', async () => {
    const run = usedInB();
    const form = make({ checks: { email: { run, dependsOn: ['company'], delay: 0, always: true } } });
    await wait();
    expect(run).toHaveBeenCalledTimes(1);
    form.field('company').value.set('B');
    await wait();
    form.field('company').value.set('A');
    await wait();
    expect(run.mock.calls.map(([, { values }]) => values.company)).toEqual(['A', 'B', 'A']);
    expect(form.field('email').error()).toBe('');
  });

  test('a saved combination is the new starting point, also after rebase', async () => {
    const run = usedInB();
    const form = make({ checks: { email: { run, dependsOn: ['company'], delay: 0 } } });
    form.field('company').value.set('C');
    await wait();
    expect(await form.submit()).toBe('saved');
    form.field('memo').value.set('x');
    await wait();
    expect(run).toHaveBeenCalledTimes(1);
    // 自分の変更（会社 D）を残して土台が変わる。組み合わせは同じなので、確かめ直さない
    form.field('company').value.set('D');
    await wait();
    form.rebase({ ...INITIAL, memo: 'ほかの人', company: 'E' });
    await wait();
    expect([form.values().company, run.mock.calls.length]).toEqual(['D', 2]);
  });

  test.each(['reset', 'dispose'] as const)('%s aborts the check, and its late answer changes nothing', async action => {
    const { calls, run } = manual();
    const form = make({ checks: { email: { run, dependsOn: ['company'], delay: 0 } } });
    form.field('company').value.set('B');
    await wait();
    if (action === 'reset') form.reset();
    else disposers.splice(0).forEach(dispose => dispose());
    expect(calls[0]!.signal.aborted).toBe(true);
    calls[0]!.answer(USED);
    await wait();
    if (action === 'reset') expect(form.field('email').issue()).toBe('');
    expect(calls).toHaveLength(1);
  });

  test('a wait that has not started yet is cancelled by reset', async () => {
    const run = usedInB();
    const form = make({ checks: { email: { run, dependsOn: ['company'] } } });
    form.field('company').value.set('B');
    form.reset();
    await wait(1000);
    expect(run).not.toHaveBeenCalled();
  });

  test('does not check again when the same content arrives as another object', async () => {
    const run = vi.fn(async () => '');
    const form = make({ checks: { email: { run, dependsOn: ['lines'], delay: 0 } } });
    form.list('lines').rows()[0]!.field('code').value.set('x');
    await wait();
    form.rebase({ ...INITIAL, lines: INITIAL.lines.map(line => ({ ...line })) });
    await wait();
    expect(run).toHaveBeenCalledTimes(1);
  });
});

describe('checks of rows that depend on fields of the same row', () => {
  /** 倉庫「西」には、どの商品もない。 */
  const stock = () => vi.fn(async (code: string, { dependency }: { dependency: (path: 'lines.*.warehouse') => string }) => (dependency('lines.*.warehouse') === '西' ? `${code} は西にありません` : ''));
  const errors = (form: Form<Account>) => form.list('lines').rows().map(row => row.field('code').error());

  test('checks only the row whose dependency changed', async () => {
    const run = stock();
    const form = make({ checks: { 'lines.*.code': { run, dependsOn: ['lines.*.warehouse'], delay: 0 } } });
    form.list('lines').rows()[1]!.field('warehouse').value.set('西');
    form.list('lines').rows()[0]!.field('note').value.set('関係ない項目');
    await wait();
    expect(errors(form)).toEqual(['', 'c2 は西にありません']);
    expect(run.mock.calls.map(c => c[0])).toEqual(['c2']);
  });

  test('the result follows a moved row, and other rows are not affected when a row is removed', async () => {
    const run = stock();
    const form = make({ checks: { 'lines.*.code': { run, dependsOn: ['lines.*.warehouse'], delay: 0 } } });
    const [first, second] = form.list('lines').rows();
    second!.field('warehouse').value.set('西');
    await wait();
    second!.move(-1);
    expect(errors(form)).toEqual(['c2 は西にありません', '']);
    first!.remove();
    expect(errors(form)).toEqual(['c2 は西にありません']);
    await wait();
    expect(run).toHaveBeenCalledTimes(1);
  });

  test('moving a row during its check keeps the check, removing it aborts it', async () => {
    const signals: AbortSignal[] = [];
    const answer = deferred<string>();
    const form = make({ checks: { 'lines.*.code': { run: (_, { signal }) => (signals.push(signal), answer.promise), dependsOn: ['lines.*.warehouse'], delay: 0 } } });
    const [first, second] = form.list('lines').rows();
    first!.field('warehouse').value.set('西');
    second!.field('warehouse').value.set('西');
    await wait();
    first!.move(1);
    expect(signals.map(s => s.aborted)).toEqual([false, false]);
    first!.remove();
    expect(signals.map(s => s.aborted)).toEqual([true, false]);
    answer.resolve('在庫なし');
    await wait();
    expect(errors(form)).toEqual(['在庫なし']);
  });

  test('a form field as a dependency of every row', async () => {
    const run = vi.fn(async (_code: string, { dependency }: { dependency: (path: 'company') => string }) => dependency('company'));
    const form = make({ checks: { 'lines.*.code': { run, dependsOn: ['company'], delay: 0 } } });
    form.field('company').value.set('B');
    await wait();
    expect(errors(form)).toEqual(['B', 'B']);
    expect(run).toHaveBeenCalledTimes(2);
  });

  test('refuses a dependency that points to no single row', () => {
    // @ts-expect-error どの行か決まらない
    expect(() => make({ checks: { email: { run: () => '', dependsOn: ['lines.*.code'] } } })).toThrow(/dependsOn/);
    // @ts-expect-error 無い項目
    void (() => make({ checks: { email: { run: () => '', dependsOn: ['compny'] } } }));
  });
});

describe('diagnostics', () => {
  test('warns once when run reads a field that is not declared', async () => {
    const form = make({ checks: { email: { run: usedInB(), delay: 0 } } });
    form.field('email').value.set('a@x');
    await wait();
    form.field('email').value.set('b@x');
    await wait();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toMatch(/checks\.email.*values\.company.*dependsOn/s);
  });

  test('warns when dependency() is asked for a path that is not declared', async () => {
    const form = make({ checks: { email: { run: (_, { dependency }) => void dependency('company'), dependsOn: ['memo'], delay: 0 } } });
    form.field('email').value.set('a@x');
    await wait();
    expect(warn.mock.calls[0]![0]).toMatch(/dependency\('company'\)/);
  });

  test('is silent for declared fields, the own field, and an explicit empty list', async () => {
    const form = make({
      checks: {
        email: { run: (_, { values }) => void [values.company, values.email], dependsOn: ['company'], delay: 0 },
        memo: { run: (_, { values }) => void values.company, dependsOn: [], delay: 0 },
        'lines.*.code': { run: (_, { values }) => void values.lines, delay: 0 },
      },
    });
    form.field('email').value.set('a@x');
    form.field('memo').value.set('x');
    form.list('lines').rows()[0]!.field('code').value.set('x');
    await wait();
    expect(warn).not.toHaveBeenCalled();
  });
});

test('checks を別に書く型は、dependency を使わないかぎり、これまでどおり通る', async () => {
  type V = { email: string; lines: { code: string }[] };
  const check: FormCheck<V, string> = { run: (value, { values }) => (value === values.lines[0]?.code ? 'x' : '') };
  root(dispose => {
    createForm<V>({ initial: { email: '', lines: [] }, checks: { email: check }, onSubmit: () => {} });
    dispose();
  });
  expect(await check.run('a', { signal: new AbortController().signal, values: { email: 'a', lines: [{ code: 'a' }] } })).toBe('x');
});
