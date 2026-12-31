// 保存先の遅れ・失敗・ほかの版・サインアウトが重なったときの下書き。
import { root } from '@hidemikimura/vanji';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createForm, FormSubmitError, type Form } from '../form';
import { render } from '../test-utils';
import { browserDrafts, createDraft, DraftBar, DraftConflictError, type Draft, type DraftOptions, type DraftRecord, type DraftStore } from './index';

interface Values {
  name: string;
  memo: string;
  lines: { code: string }[];
}
const INITIAL: Values = { name: '山田', memo: '', lines: [{ code: 'A' }] };
const SCOPE = { tenant: 't1', user: 'u1', form: 'member', record: '1' };
const SECOND = 1000;
const LATENCY = 500;
const disposers: (() => void)[] = [];
const open = (options: Partial<DraftOptions<Values>> = {}, onSubmit: (v: Values) => Promise<void> | void = () => {}) =>
  root(close => {
    disposers.push(close);
    const form = createForm<Values>({ initial: INITIAL, onSubmit });
    return { form, close, draft: createDraft(form, { store: browserDrafts(), scope: SCOPE, fields: ['name', 'memo', 'lines'], version: 1, delay: SECOND, ...options }) };
  });
const wait = async (ms = 0): Promise<void> => void (await vi.advanceTimersByTimeAsync(ms));
const type = (form: Form<Values>, name: string) => form.field('name').value.set(name);
const only = () => JSON.parse(localStorage.getItem(Object.keys(localStorage)[0]!)!) as DraftRecord;

/** 通信に時間のかかるサーバー。lose なら、書いたあとで応答だけを失う */
const server = () => {
  const state: { record?: DraftRecord; lose: boolean } = { lose: false };
  const later = () => new Promise(resolve => setTimeout(resolve, LATENCY));
  const store: DraftStore = {
    read: async () => (await later(), state.record),
    write: async (_, record, expected) => {
      await later();
      if (state.record?.revision !== expected) throw new DraftConflictError();
      state.record = record;
      if (state.lose) throw new Error('timeout');
    },
    remove: async (_, expected) => {
      await later();
      if (expected === undefined || state.record?.revision === expected) state.record = undefined;
    },
  };
  return { state, store };
};

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
});
afterEach(() => {
  disposers.splice(0).forEach(run => run());
  vi.restoreAllMocks();
  vi.useRealTimers();
});

test.each(['discard', 'submit'] as const)('最初の下書きを書いている途中で %s して画面を閉じても、下書きが残らない', async action => {
  const { state, store } = server();
  const { form, close } = open({ store });
  await wait(LATENCY);
  type(form, 'X');
  await wait(SECOND + LATENCY / 2);
  if (action === 'submit') expect(await form.submit()).toBe('saved');
  else form.discard();
  close();
  await wait(5 * SECOND);
  expect(state.record).toBeUndefined();
});

test('サインアウトで消したあと、待っていた保存が書き戻さない。開き直せば、また保存できる', async () => {
  for (const order of ['clear → close', 'close → clear'] as const) {
    const { form, close } = open();
    await wait();
    type(form, order);
    if (order === 'close → clear') close();
    browserDrafts().clear({ tenant: 't1', user: 'u1' });
    close();
    await wait(5 * SECOND);
    expect([order, Object.keys(localStorage)]).toEqual([order, []]);
  }
  const { form } = open();
  await wait();
  type(form, 'また');
  await wait(SECOND);
  expect(only().values.name).toBe('また');
});

test('ほかの利用者の clear は、この画面の保存に影響しない', async () => {
  const { form, draft } = open();
  await wait();
  browserDrafts().clear({ tenant: 't1', user: 'u2' });
  type(form, 'a');
  await wait(SECOND);
  expect(draft.status()).toBe('saved');
});

test('新しい版の画面が保存した下書きは、古い版の画面から消さず、上書きもしない', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const old = open();
  await wait();
  const next = open({ version: 2 });
  type(next.form, 'v2');
  await wait(SECOND);
  type(old.form, 'v1');
  await wait(SECOND);
  expect(old.draft.status()).toBe('failed');
  expect(only()).toMatchObject({ version: 2, values: { name: 'v2' } });
  open();
  await wait(SECOND);
  expect(only().version).toBe(2);
});

test('保存できたのに応答を失ったときは、自分の下書きをほかの画面のものとしない', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const { state, store } = server();
  const { form, draft } = open({ store });
  await wait(LATENCY);
  state.lose = true;
  type(form, 'a');
  await wait(SECOND + LATENCY);
  expect(draft.status()).toBe('failed');
  state.lose = false;
  type(form, 'ab');
  await wait(5 * SECOND);
  expect([draft.status(), draft.found(), state.record?.values.name]).toEqual(['saved', undefined, 'ab']);
});

test('応答を失った下書きも、取り消すと消える', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const { state, store } = server();
  const { form, draft } = open({ store });
  await wait(LATENCY);
  state.lose = true;
  type(form, 'a');
  await wait(SECOND + LATENCY);
  expect(state.record).toBeDefined();
  form.reset();
  await wait(SECOND);
  expect([state.record, draft.status()]).toEqual([undefined, 'idle']);
});

const store = (values: Partial<Record<keyof Values, unknown>>) =>
  browserDrafts().write.call(null, (browserDrafts().read('t1/u1/member/1'), 't1/u1/member/1'), { revision: 'r', savedAt: Date.now(), expiresAt: null, version: 1, values, base: Object.fromEntries(Object.keys(values).map(k => [k, INITIAL[k as keyof Values]])) }, undefined);

test('行が null の下書きと、accepts が認めない下書きは、壊れているとして捨てる', async () => {
  for (const [values, options] of [
    [{ lines: [null] }, {}],
    [{ name: 5 }, { accepts: (v: Readonly<Record<string, unknown>>) => v.name === undefined || typeof v.name === 'string' }],
    [{ lines: null }, { accepts: (v: Readonly<Record<string, unknown>>) => (v.lines as unknown[]).length >= 0 }],
  ] as const) {
    store(values);
    const { draft, close } = open(options);
    await wait();
    expect([values, draft.dropped(), Object.keys(localStorage)]).toEqual([values, 'broken', []]);
    close();
  }
});

test('復元しても、画面に無い項目のサーバーの誤りは、フォーム全体の誤りに出る', async () => {
  store({ memo: '下書き' });
  const { form, draft } = open({}, () => {
    throw new FormSubmitError({ fields: { memo: '長すぎます' } });
  });
  await wait();
  draft.restore();
  expect(form.values().memo).toBe('下書き');
  await form.submit();
  expect(form.error()).toBe('長すぎます');
});

test('complete は下書きを消し、そのあとの入力を保存しない', async () => {
  const { form, draft } = open();
  await wait();
  type(form, 'a');
  await wait(SECOND);
  expect(await draft.complete()).toBe(true);
  type(form, 'b');
  await wait(5 * SECOND);
  expect(Object.keys(localStorage)).toEqual([]);
});

test.each(['下書きを復元', '下書きを破棄'])('「%s」を押したあと、フォーカスは下書きの枠に残る', async name => {
  store({ name: 'a' });
  const app = document.createElement('div');
  document.body.append(app);
  let draft!: Draft<Values>;
  render(() => DraftBar({ draft: (draft = open().draft) }) as Node);
  await wait();
  const button = [...document.querySelectorAll('button')].find(b => b.textContent!.includes(name))!;
  button.focus();
  button.click();
  await wait();
  expect(draft.found()).toBeUndefined();
  expect(document.activeElement?.classList).toContain('vj-draft');
});

test('再試行のあいだ、失敗の知らせとボタンは作り直されない', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const failing: DraftStore = { read: () => undefined, write: () => Promise.reject(new Error('offline')), remove: () => {} };
  let form!: Form<Values>;
  render(() => {
    const screen = open({ store: failing });
    form = screen.form;
    return DraftBar({ draft: screen.draft }) as Node;
  });
  await wait();
  type(form, 'a');
  await wait(SECOND);
  const button = document.querySelector('button')!;
  button.focus();
  button.click();
  await wait();
  expect(document.activeElement).toBe(button);
});
