import { effect, root } from '@hidemikimura/vanji';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { createForm, type Form } from '../form';
import { $, render } from '../test-utils';
import { browserDrafts, createDraft, DraftBar, DraftConflictError, type Draft, type DraftOptions, type DraftRecord, type DraftStore } from './index';

interface Values {
  name: string;
  memo: string;
  password: string;
  address: { city: string };
  lines: { id: string; code: string }[];
}
const INITIAL: Values = { name: '山田', memo: '', password: '', address: { city: '東京' }, lines: [{ id: '1', code: 'A' }] };
const SCOPE = { tenant: 't1', user: 'u1', form: 'member', record: '1' };
const SECOND = 1000;
const DAY = 86_400_000;

const disposers: (() => void)[] = [];
interface Screen {
  form: Form<Values>;
  draft: Draft<Values>;
  close: () => void;
  write: (name: 'name' | 'memo' | 'password', value: string) => void;
}
/** フォームと下書きを持つ画面 1 つ */
const open = (options: Partial<DraftOptions<Values>> = {}, initial = INITIAL, onSubmit: (v: Values) => Promise<void> | void = () => {}): Screen =>
  root(close => {
    disposers.push(close);
    const form = createForm<Values>({ initial, onSubmit });
    const draft = createDraft(form, { store: browserDrafts(), scope: SCOPE, fields: ['name', 'memo', 'address.city', 'lines'], version: 1, delay: SECOND, ...options });
    return { form, draft, close, write: (name, value) => form.field(name).value.set(value) };
  });
const wait = async (ms = 0): Promise<void> => {
  await vi.advanceTimersByTimeAsync(ms);
};
const keys = () => Object.keys(localStorage);
const saved = (key = keys()[0]!) => JSON.parse(localStorage.getItem(key)!) as DraftRecord;

/** 答えをテストが決める保存先（サーバーなど） */
const slowStore = () => {
  const calls: { kind: string; record?: DraftRecord; expected?: string; done: () => Promise<void>; fail: (e: unknown) => Promise<void> }[] = [];
  const call = (kind: string, record?: DraftRecord, expected?: string) =>
    new Promise<void>((resolve, reject) => {
      calls.push({ kind, record, expected, done: () => (resolve(), wait()), fail: e => (reject(e), wait()) });
    });
  const store: DraftStore = { read: async () => undefined, write: (_, record, expected) => call('write', record, expected), remove: (_, expected) => call('remove', undefined, expected) };
  return { store, calls };
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-31T10:00:00Z'));
  localStorage.clear();
});
afterEach(() => {
  disposers.splice(0).forEach(run => run());
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('自動保存', () => {
  test('一定時間後に、選んだ項目の変更だけを保存する。form.dirty は変えない', async () => {
    const { form, draft, write } = open();
    await wait(5 * SECOND);
    expect([keys(), draft.status()]).toEqual([[], 'idle']);
    write('name', '佐藤');
    write('password', 'secret');
    expect(draft.status()).toBe('pending');
    await wait(SECOND - 1);
    expect(keys()).toEqual([]);
    await wait(1);
    expect(saved()).toMatchObject({ values: { name: '佐藤' }, base: { name: '山田' }, version: 1 });
    expect(localStorage.getItem(keys()[0]!)).not.toContain('secret');
    expect([draft.status(), draft.savedAt(), form.dirty()]).toEqual(['saved', Date.now(), true]);
  });

  test('打ち続けても、遅くとも delay ごとに保存する', async () => {
    const { write } = open();
    for (let i = 0; i < 12; i++) {
      write('name', `n${i}`);
      await wait(100);
    }
    expect(saved().values.name).toBe('n9');
  });

  test('選んでいない項目だけの変更では保存しない', async () => {
    const { draft, write } = open();
    write('password', 'x');
    await wait(5 * SECOND);
    expect([keys(), draft.status()]).toEqual([[], 'idle']);
  });

  test('保存中の入力は、前の保存が終わってから保存する。遅い前の保存が、新しい下書きを上書きしない', async () => {
    const { store, calls } = slowStore();
    const { draft, write } = open({ store });
    write('name', 'a');
    await wait(SECOND);
    write('name', 'b');
    await wait(5 * SECOND);
    expect([calls.length, draft.status()]).toEqual([1, 'saving']);
    await calls[0]!.done();
    expect(draft.status()).toBe('saving');
    expect(calls.map(c => c.record?.values.name)).toEqual(['a', 'b']);
    expect(calls[1]!.expected).toBe(calls[0]!.record!.revision);
    await calls[1]!.done();
    expect(draft.status()).toBe('saved');
  });

  test('失敗を知らせ、入力を残し、save で再試行できる。自動では繰り返さない', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    const screen = open();
    await wait();
    screen.write('name', 'a');
    await wait(SECOND);
    expect([screen.draft.status(), screen.form.values().name]).toEqual(['failed', 'a']);
    await wait(60 * SECOND);
    expect(write).toHaveBeenCalledTimes(1);
    write.mockRestore();
    expect(await screen.draft.save()).toBe(true);
    expect([screen.draft.status(), saved().values.name]).toEqual(['saved', 'a']);
  });

  test('JSON にできない値は、黙って落とさず失敗にする', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { draft, form } = open();
    form.field('memo').value.set(new Date() as unknown as string);
    await wait(SECOND);
    expect([draft.status(), keys()]).toEqual(['failed', []]);
  });

  test('画面が隠れたとき・部品が消えたときは、待たずに保存する', async () => {
    const first = open();
    first.write('name', 'hidden');
    const state = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    await wait();
    expect(saved().values.name).toBe('hidden');
    state.mockRestore();
    first.write('name', 'closed');
    first.close();
    await wait();
    expect(saved().values.name).toBe('closed');
  });
});

describe('正式な保存・取り消しとの関係', () => {
  test('正式に保存できたら、下書きを消す。失敗したら残す', async () => {
    let ok = false;
    const { form, draft, write } = open({}, INITIAL, async () => {
      if (!ok) throw new Error('down');
    });
    write('name', 'a');
    await wait(SECOND);
    expect(await form.submit()).toBe('failed');
    await wait(SECOND);
    expect(keys()).toHaveLength(1);
    ok = true;
    expect(await form.submit()).toBe('saved');
    await wait();
    expect([keys(), draft.status(), draft.savedAt()]).toEqual([[], 'idle', undefined]);
  });

  test('正式な保存の途中に続けた入力は、新しい基準からの下書きになる', async () => {
    let finish!: () => void;
    const { form, write } = open({}, INITIAL, () => new Promise<void>(resolve => (finish = resolve)));
    write('name', 'a');
    await wait(SECOND);
    const done = form.submit();
    await wait();
    write('memo', 'later');
    finish();
    await done;
    await wait(SECOND);
    expect(saved()).toMatchObject({ values: { memo: 'later' }, base: { memo: '' } });
    expect(saved().values).not.toHaveProperty('name');
  });

  test.each([['reset', (s: Screen) => s.form.reset()], ['discard', (s: Screen) => s.form.discard()], ['元の値に戻す', (s: Screen) => s.write('name', '山田')]])('%s で下書きも消える', async (_, act) => {
    const screen = open();
    screen.write('name', 'a');
    await wait(SECOND);
    act(screen);
    await wait();
    expect(keys()).toEqual([]);
  });

  test('保存中に取り消したら、あとから終わった保存も消す', async () => {
    const { store, calls } = slowStore();
    const { form, write } = open({ store });
    write('name', 'a');
    await wait(SECOND);
    form.reset();
    await wait(SECOND);
    await calls[0]!.done();
    await wait(SECOND);
    expect(calls.map(c => [c.kind, c.expected])).toEqual([['write', undefined], ['remove', calls[0]!.record!.revision]]);
  });

  test('complete: onSubmit の中で画面を離れても、下書きを残さない', async () => {
    const screen: Screen = open({}, INITIAL, async (): Promise<void> => {
      void screen.draft.complete();
      screen.close();
    });
    screen.write('name', 'a');
    await wait(SECOND);
    screen.write('name', 'ab'); // まだ保存していない分も、あとから書かない
    await screen.form.submit();
    await wait(5 * SECOND);
    expect(keys()).toEqual([]);
  });
});

describe('復元', () => {
  /** 前の画面で下書きを残して閉じる */
  const leave = async (change: (s: Screen) => void = s => s.write('name', '下書き')) => {
    const screen = open();
    change(screen);
    await wait(SECOND);
    screen.close();
  };

  test('自動では反映しない。restore で反映し、保存していない変更になる', async () => {
    await leave(s => {
      s.write('name', '下書き');
      s.form.field('address.city').value.set('大阪');
      s.form.list('lines').append({ id: '', code: 'B' });
    });
    const { form, draft } = open();
    await wait();
    expect(form.values()).toEqual(INITIAL);
    expect(draft.status()).toBe('held');
    expect(draft.found()).toMatchObject({ source: 'stored', fields: ['name', 'address.city', 'lines'], conflicts: [] });
    draft.restore();
    expect(form.values()).toMatchObject({ name: '下書き', address: { city: '大阪' }, lines: [{ id: '1', code: 'A' }, { id: '', code: 'B' }] });
    expect([form.dirty(), draft.found(), draft.status()]).toEqual([true, undefined, 'saved']);
  });

  test('答えるまでは、新しい入力で前の下書きを上書きしない', async () => {
    await leave();
    const { draft, write } = open();
    await wait();
    write('memo', '新しい入力');
    await wait(5 * SECOND);
    expect([saved().values, draft.status()]).toEqual([{ name: '下書き' }, 'held']);
    draft.restore();
    await wait(SECOND);
    expect(saved().values).toEqual({ name: '下書き', memo: '新しい入力' });
  });

  test('discard は下書きだけを捨て、いまの入力から保存を始める', async () => {
    await leave();
    const { form, draft, write } = open();
    await wait();
    write('memo', 'x');
    draft.discard();
    await wait(SECOND);
    expect([saved().values, form.values().name]).toEqual([{ memo: 'x' }, '山田']);
    write('memo', '');
    await wait();
    expect(keys()).toEqual([]);
  });

  test('下書きのあとにサーバーの値が変わった項目は、既定では上書きしない', async () => {
    await leave(s => {
      s.write('name', '下書き');
      s.write('memo', '下書きのメモ');
    });
    const latest = { ...INITIAL, name: 'ほかの人が変えた' };
    const a = open({}, latest);
    await wait();
    expect(a.draft.found()).toMatchObject({ fields: ['name', 'memo'], conflicts: ['name'] });
    a.draft.restore();
    expect(a.form.values()).toMatchObject({ name: 'ほかの人が変えた', memo: '下書きのメモ' });
    a.close();
    await wait();
    localStorage.clear();
    await leave();
    const b = open({}, latest);
    await wait();
    b.draft.restore('draft');
    expect(b.form.values().name).toBe('下書き');
  });

  test('確認が出ているあいだに入力した項目も、上書きしない', async () => {
    await leave();
    const { form, draft, write } = open();
    await wait();
    write('name', 'いま入力した');
    expect(draft.found()!.conflicts).toEqual(['name']);
    draft.restore();
    expect(form.values().name).toBe('いま入力した');
  });

  test('いまの値と同じ下書き（保存は届いたが、消す前に閉じたなど）は、聞かずに消す', async () => {
    await leave();
    const { draft } = open({}, { ...INITIAL, name: '下書き' });
    await wait();
    expect([draft.found(), draft.status(), keys()]).toEqual([undefined, 'idle', []]);
  });

  test('テナント・利用者・レコードの違う下書きは出ない', async () => {
    await leave();
    for (const part of ['tenant', 'user', 'form', 'record'] as const) {
      const { draft } = open({ scope: { ...SCOPE, [part]: 'other' } });
      await wait();
      expect(draft.found()).toBeUndefined();
    }
    const { draft } = open({ scope: { tenant: 't1/u1', user: 'member', form: '1', record: 'x' } });
    await wait();
    expect(draft.found()).toBeUndefined();
  });

  test('所有者の決まらない下書きは作れない', () => {
    expect(() => open({ scope: { ...SCOPE, user: '' } })).toThrow('scope.user');
    expect(() => open({ scope: { ...SCOPE, tenant: undefined as unknown as string } })).toThrow('scope.tenant');
  });

  test('読み込みの途中で画面を離れたら、遅れて届いた下書きを使わない', async () => {
    let answer!: (r: unknown) => void;
    const store: DraftStore = { read: () => new Promise(resolve => (answer = resolve)), write: vi.fn(), remove: vi.fn() };
    const { draft, close } = open({ store });
    const seen = vi.fn();
    root(() => effect(() => seen(draft.dropped())));
    await wait();
    close();
    answer({ revision: 'r', savedAt: Date.now(), expiresAt: null, version: 1, values: { name: 'x' }, base: { name: '山田' } });
    await wait();
    expect(store.write).not.toHaveBeenCalled();
    expect(store.remove).not.toHaveBeenCalled();
    expect(seen).toHaveBeenCalledTimes(1);
  });
});

describe('期限・版・壊れた下書き', () => {
  const put = (record: unknown) => localStorage.setItem(KEY, typeof record === 'string' ? record : JSON.stringify(record));
  const KEY = 'vanji-ui-draft/t1/u1/member/1';
  const record = (over: object = {}): object => ({ revision: 'r', savedAt: Date.now(), expiresAt: Date.now() + DAY, version: 1, values: { name: '下書き' }, base: { name: '山田' }, ...over });

  test.each([
    ['期限切れ', record.bind(null, { expiresAt: 0 }), 'expired'],
    ['古い版', record.bind(null, { version: 0 }), 'version'],
    ['JSON ではない', () => '{"rev', 'broken'],
    ['形が違う', record.bind(null, { values: null }), 'broken'],
    ['値の種類が違う', record.bind(null, { values: { lines: 'x' }, base: { lines: [] } }), 'broken'],
  ] as [string, () => unknown, string][])('%s 下書きは、使わずに消して知らせる', async (_, make, reason) => {
    put(make());
    const { form, draft, write } = open();
    await wait();
    expect([draft.found(), draft.dropped(), keys(), form.values()]).toEqual([undefined, reason, [], INITIAL]);
    write('name', 'a');
    await wait(SECOND);
    expect(saved().values).toEqual({ name: 'a' });
  });

  test('migrate で、古い形を読み替えられる', async () => {
    put(record({ version: 0, values: { fullName: '下書き' }, base: { fullName: '山田' } }));
    const { draft } = open({ migrate: (values, from) => (from === 0 ? { name: values.fullName } : undefined) });
    await wait();
    expect(draft.found()).toMatchObject({ fields: ['name'], conflicts: [] });
  });

  test('fields から外した項目が下書きにあっても、反映しない', async () => {
    put(record({ values: { name: 'x', password: 'injected' }, base: { name: '山田', password: '' } }));
    const { form, draft } = open();
    await wait();
    draft.restore('draft');
    expect(form.values()).toMatchObject({ name: 'x', password: '' });
  });

  test('maxAge を過ぎたものは出ない。ほかのレコードの期限切れも、保存のときに片付ける', async () => {
    const a = open({ maxAge: DAY });
    a.write('name', 'a');
    await wait(SECOND);
    a.close();
    await wait(DAY);
    const b = open({ scope: { ...SCOPE, record: '2' } });
    b.write('name', 'b');
    await wait(SECOND);
    expect(keys()).toEqual(['vanji-ui-draft/t1/u1/member/2']);
  });
});

describe('ほかのタブ', () => {
  test('同じレコードを両方で編集したら、後から保存する側は上書きせずに知らせる', async () => {
    const a = open();
    const b = open();
    await wait();
    a.write('name', 'タブ A');
    await wait(SECOND);
    b.write('memo', 'タブ B');
    await wait(SECOND);
    expect(saved().values).toEqual({ name: 'タブ A' });
    expect(b.draft.found()).toMatchObject({ source: 'other-tab', fields: ['name'] });
    b.draft.discard(); // この画面の入力で上書きする
    await wait(SECOND);
    expect(saved().values).toEqual({ memo: 'タブ B' });
    a.write('name', 'タブ A2');
    await wait(SECOND);
    expect([a.draft.status(), saved().values]).toEqual(['held', { memo: 'タブ B' }]);
  });

  test('ほかのタブの下書きは、こちらの取り消しでは消えない', async () => {
    const a = open();
    const b = open();
    await wait();
    a.write('name', 'a');
    await wait(SECOND);
    b.write('name', 'b');
    b.form.reset();
    await wait(SECOND);
    expect(saved().values).toEqual({ name: 'a' });
  });

  test('ほかのタブが正式に保存して消したあとは、そのまま新しく保存する', async () => {
    const a = open();
    a.write('name', 'a');
    await wait(SECOND);
    localStorage.clear();
    a.write('name', 'aa');
    await wait(SECOND);
    expect([a.draft.status(), saved().values.name]).toEqual(['saved', 'aa']);
  });
});

test('読み込みに失敗したら保存を待たせ、再試行で読み直す', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const read = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValue(undefined);
  const write = vi.fn(async () => {});
  const screen = open({ store: { read, write, remove: vi.fn() } });
  await wait();
  expect(screen.draft.status()).toBe('failed');
  screen.write('name', 'a');
  expect(await screen.draft.save()).toBe(true);
  expect([read.mock.calls.length, write.mock.calls.length, screen.draft.status()]).toEqual([2, 1, 'saved']);
});

test('browserDrafts: サインアウトで、その利用者の下書きだけを消す', () => {
  const store = browserDrafts();
  const record: DraftRecord = { revision: 'r', savedAt: 0, expiresAt: null, version: 1, values: {}, base: {} };
  for (const key of ['t1/u1/f/1', 't1/u1/f/2', 't1/u2/f/1']) void store.write(key, record, undefined);
  localStorage.setItem('unrelated', 'x');
  store.clear({ tenant: 't1', user: 'u1' });
  expect(keys().sort()).toEqual(['unrelated', 'vanji-ui-draft/t1/u2/f/1']);
  expect(() => store.write('t1/u2/f/1', record, 'old')).toThrow(DraftConflictError);
});

test('秘密らしい名前の項目を選ぶと、開発中は警告する', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  open({ fields: ['name', 'password'] });
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('password'));
});

test('DraftBar: 下書き保存済みと正式な保存を区別して伝え、復元・破棄・再試行を選べる', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const button = (host: ParentNode, name: string): HTMLButtonElement => [...host.querySelectorAll('button')].find(b => b.textContent!.trim() === name)!;
  const first = open();
  first.write('name', '下書き');
  await wait(SECOND);
  const host = render(() => DraftBar({ draft: first.draft }));
  expect(host.textContent).toContain('下書きを保存しました');
  expect(host.textContent).toContain('まだ正式には保存していません');
  first.close();

  const second = open({}, { ...INITIAL, name: 'サーバーの値' });
  const bar = render(() => DraftBar({ draft: second.draft, labels: { name: '名前' } }));
  await wait();
  expect($(bar, '[role=status]').textContent).toContain('保存していない下書きがあります');
  expect(bar.textContent).toContain('名前');
  button(bar, '下書きの値で復元').click();
  expect(second.form.values().name).toBe('下書き');
  await wait();
  expect(bar.querySelector('[role=status]')).toBeNull();

  const fail = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('full');
  });
  second.write('name', 'x');
  await wait(SECOND);
  expect($(bar, '[role=alert]').textContent).toContain('下書きを保存できませんでした');
  fail.mockRestore();
  button(bar, 'もう一度保存する').click();
  await wait();
  expect(second.draft.status()).toBe('saved');
});
