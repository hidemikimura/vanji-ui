import { batch, computed, effect, onCleanup, root, signal, untrack, type ReadSignal, type Signal } from '@hidemikimura/vanji';
import { createChecks, type CheckTarget, type FormCheck } from './checks';
import type { CheckPath, ErrorPath, FieldPath, ListPath, PathValue, RowOf } from './paths';
import { createRowKeys, equal, isRecord } from './row-keys';
import { formText } from './text';

export type { CheckContext, FormCheck } from './checks';

/** 誤りを出す時期。touched: 項目から離れたあと。submit: 保存を押したあと。always: すぐ。 */
export type ShowErrors = 'touched' | 'submit' | 'always';
/** 保存の結果。invalid: 検証の誤り。failed: 保存の失敗。busy: 前の保存の途中。cancelled: リセットなどで取り消した。 */
export type SubmitResult = 'saved' | 'invalid' | 'failed' | 'busy' | 'cancelled';

/** サーバーの誤り。fields の場所の行は番号で書く（'lines.0.quantity'）。 */
export interface FormErrors {
  fields?: Readonly<Record<string, string>>;
  form?: string;
}

/** onSubmit の中で投げると、項目ごとの誤りとフォーム全体の誤りになる。 */
export class FormSubmitError extends Error {
  readonly errors: FormErrors;
  constructor(errors: FormErrors) {
    super(errors.form ?? 'form submit error');
    this.name = 'FormSubmitError';
    this.errors = errors;
  }
}

export interface FormOptions<T extends object> {
  /** 初期値（保存済みの値）。変更したかどうかは、これと比べて決める。 */
  initial: T;
  /**
   * 保存する。値をそのまま返すか何も返さなければ成功、例外なら失敗（入力は残る）。項目ごとの誤りは FormSubmitError を投げる。
   * サーバーが整えた値を返すと、それが新しい基準になる（値の型は initial で決まる）。
   */
  onSubmit: (values: T, context: { signal: AbortSignal }) => Promise<NoInfer<T> | void> | NoInfer<T> | void;
  /** 同期の検証。誤りを issue(場所, 文言) で知らせる。ほかの項目の値も見られる。フォーム全体の誤りは場所を '' にする。 */
  validate?: (values: T, issue: (path: ErrorPath<T> | '' | readonly PropertyKey[], message: string) => void) => void;
  /** 非同期の検証（重複の確認など）。行の中の項目は 'lines.*.code' と書く。 */
  checks?: { readonly [P in CheckPath<T>]?: FormCheck<T, PathValue<T, P>> };
  /** 誤りを出す時期（既定 touched）。サーバーの誤りは、いつでも出す。 */
  showErrors?: ShowErrors;
  /** FormSubmitError 以外の失敗の文言。既定は「保存できませんでした…」（例外の中身は出さない）。 */
  errorMessage?: (error: unknown) => string;
}

/** 1 つの項目の状態。value は書き込めるシグナルなので、部品の value にそのまま渡せる。 */
export interface FormFieldState<V> {
  value: Signal<V>;
  /** 画面に出す誤り（出す時期になっていなければ ''）。Field の error に渡す。 */
  error: () => string;
  /** 出す時期に関係なく、いまの誤り。 */
  issue: () => string;
  /** 保存済みの値から変わっているか。 */
  dirty: () => boolean;
  /** 一度離れたか。 */
  touched: () => boolean;
  /** 非同期の検証中か。 */
  validating: () => boolean;
  /** 離れたことにする（FormField を使わないとき、@focusout で呼ぶ）。 */
  touch: () => void;
}

/** 行 1 つ。key は、並べ替えても、ほかの行を消しても変わらない。 */
export interface FormRow<R> {
  readonly key: string;
  /** いまの位置（0 から）。 */
  index: () => number;
  /** 行の中の項目。 */
  field: <P extends FieldPath<R>>(path: P) => FormFieldState<PathValue<R, P>>;
  /** 行の中の、行の配列。 */
  list: <P extends ListPath<R>>(path: P) => FormList<RowOf<R, P>>;
  remove: () => void;
  /** 前後へ動かす（-1 で 1 つ上）。端では何もしない。 */
  move: (offset: number) => void;
}

/** 行の配列（明細など）。 */
export interface FormList<R> {
  /** 行の並び。`each(list.rows(), row => …, { key: 'key' })` で使う。 */
  rows: ReadSignal<readonly FormRow<R>[]>;
  /** 配列そのものの誤り（「1 行以上」など）。 */
  error: () => string;
  dirty: () => boolean;
  append: (row: R) => void;
  insert: (index: number, row: R) => void;
}

export interface Form<T extends object> {
  /** いまの値。 */
  values: ReadSignal<T>;
  /** 保存済みの値（変更の有無を比べる基準）。 */
  baseline: ReadSignal<T>;
  field: <P extends FieldPath<T>>(path: P) => FormFieldState<PathValue<T, P>>;
  list: <P extends ListPath<T>>(path: P) => FormList<RowOf<T, P>>;
  /** 保存していない変更があるか。 */
  dirty: ReadSignal<boolean>;
  /** 同期の検証に誤りがないか（出す時期に関係ない）。 */
  valid: ReadSignal<boolean>;
  /** 保存中か（保存前の非同期の検証も含む）。 */
  saving: ReadSignal<boolean>;
  /** フォーム全体の誤り。 */
  error: ReadSignal<string>;
  /** 検証して保存する。保存中に呼んでも、二重には送らない。 */
  submit: () => Promise<SubmitResult>;
  /** `<form novalidate @submit=${form.handleSubmit}>`。誤りがあれば、最初の項目へフォーカスを移す。 */
  handleSubmit: (event: Event) => Promise<SubmitResult>;
  /** 保存して、できたかを返す（離脱の確認で使う）。保存中なら、その結果を待つ。 */
  save: () => Promise<boolean>;
  /** 保存済みの値（渡せば、その値）に戻し、誤りと操作の状態を消す。保存中なら取り消す。 */
  reset: (values?: T) => void;
  /** 変更を捨てる（reset と同じ。離脱の確認で使う）。 */
  discard: () => void;
  /** 基準だけを新しい値にし、自分の変更はその上に残す（ほかの人の保存と重なったとき）。 */
  rebase: (latest: T) => void;
  /** サーバーの誤りを出す。その項目の値を変えると消える。 */
  setErrors: (errors: FormErrors) => void;
}

const FOCUSABLE = 'input:not([type=hidden]):not(:disabled), select:not(:disabled), textarea:not(:disabled), button:not(:disabled), [tabindex]';

/** 最初の誤りの項目へフォーカスを移す。 */
export function focusInvalid(container: Element): void {
  const invalid = container.querySelector<HTMLElement>('[aria-invalid="true"]');
  const target = invalid?.matches(FOCUSABLE) ? invalid : invalid?.querySelector<HTMLElement>(FOCUSABLE);
  target?.focus();
}

/** フォームの状態（値・変更・検証・保存）。見た目は持たないので、部品を自由に並べられる。部品の関数の中で作る。 */
export function createForm<T extends object>(options: FormOptions<T>): Form<T> {
  const rowKeys = createRowKeys();
  const baseline = signal<T>(rowKeys.unique(options.initial));
  const values = signal<T>(baseline.peek());
  const touched = signal<ReadonlySet<string>>(new Set());
  const submitted = signal(false);
  const saving = signal(false);
  const serverErrors = signal<ReadonlyMap<string, { message: string; value: unknown }>>(new Map());
  const formErrors = signal<readonly string[]>([]);
  /** 部品のスコープの外で作る計算を、まとめて止める */
  const disposers = new Map<string, () => void>();
  const fields = new Map<string, FormFieldState<unknown>>();
  const lists = new Map<string, FormList<unknown>>();
  const rowObjects = new Map<string, FormRow<unknown>>();
  let run: { controller: AbortController; done: Promise<SubmitResult> } | undefined;

  const issues = computed(() => {
    const found = new Map<string, string>();
    const current = values();
    options.validate?.(current, (path, message) => {
      const parts = typeof path === 'string' ? path.split('.').filter(Boolean) : path.map(String);
      const id = rowKeys.toId(current, parts);
      if (message && !found.has(id)) found.set(id, message);
    });
    return found;
  });
  const at = (id: string) => rowKeys.readAt(values(), id);
  const checks = createChecks(at, values);
  const isDirty = (id: string) => !equal(at(id), rowKeys.readAt(baseline(), id)) || !rowKeys.exists(baseline(), id);

  // ---- 非同期の検証 ----
  const checkTargets = (current: T): CheckTarget[] =>
    Object.entries((options.checks ?? {}) as Record<string, FormCheck<never, never>>).flatMap(([pattern, check]) => {
      const expand = (node: unknown, parts: readonly string[], path: readonly string[]): string[][] => {
        const [head, ...rest] = parts;
        if (head === undefined) return [[...path]];
        if (head === '*') return Array.isArray(node) ? node.flatMap((item, i) => expand(item, rest, [...path, String(i)])) : [];
        return isRecord(node) ? expand(node[head], rest, [...path, head]) : [];
      };
      return expand(current, pattern.split('.'), [])
        .map(path => rowKeys.toId(current, path))
        .filter(id => !issues().has(id) && (check.always || isDirty(id)))
        .map(id => ({ id, value: rowKeys.readAt(current, id), check }));
    });
  if (options.checks) {
    effect(() => {
      const targets = checkTargets(values());
      untrack(() => checks.sync(targets));
    });
  }

  // ---- 誤り ----
  const serverIssue = (id: string) => {
    const error = serverErrors().get(id);
    return error && equal(error.value, at(id)) ? error.message : '';
  };
  const issueOf = (id: string) => serverIssue(id) || issues().get(id) || checks.issue(id);
  const mode = options.showErrors ?? 'touched';
  const shows = (id: string) => mode === 'always' || submitted() || (mode === 'touched' && touched().has(id));
  const errorOf = (id: string) => serverIssue(id) || (shows(id) ? issueOf(id) : '');
  const setErrorsFor = (errors: FormErrors, snapshot: T) => {
    const entries = Object.entries(errors.fields ?? {}).map(([path, message]) => ({ id: rowKeys.toId(snapshot, path.split('.')), message }));
    const shown = entries.filter(({ id }) => (fields.has(id) || lists.has(id)) && rowKeys.exists(values.peek(), id));
    // 画面に無い項目の誤りは、見落とさないようフォーム全体の誤りに出す
    const others = entries.filter(entry => !shown.includes(entry)).map(entry => entry.message);
    batch(() => {
      serverErrors.set(new Map(shown.map(({ id, message }) => [id, { message, value: rowKeys.readAt(snapshot, id) }])));
      formErrors.set([errors.form ?? '', ...others].filter(Boolean));
    });
  };

  // ---- 項目と行 ----
  /** 項目の計算は、最初に使った部品が消えても残るよう、フォームの持ち物として作る */
  const owned = <R>(id: string, create: () => R): R =>
    root(dispose => {
      disposers.set(id, dispose);
      return create();
    });
  const write = (id: string, value: unknown) => values.set(rowKeys.writeAt(values.peek(), id, value));
  const touch = (id: string) => {
    if (!touched.peek().has(id) && rowKeys.exists(values.peek(), id)) touched.update(set => new Set(set).add(id));
  };
  const createField = (id: string): FormFieldState<unknown> =>
    owned(id, () => {
      const value = computed(() => at(id));
      return {
        value: Object.assign(() => value(), {
          peek: () => value.peek(),
          set: (next: unknown) => write(id, next),
          update: (fn: (current: unknown) => unknown) => write(id, fn(value.peek())),
        }),
        error: computed(() => errorOf(id)),
        issue: computed(() => issueOf(id)),
        dirty: computed(() => isDirty(id)),
        touched: () => touched().has(id),
        validating: computed(() => checks.pending(id)),
        touch: () => touch(id),
      };
    });
  const cached = <V>(map: Map<string, V>, id: string, create: () => V): V => {
    const known = map.get(id);
    if (known) return known;
    const made = create();
    map.set(id, made);
    return made;
  };
  const field = (id: string) => cached(fields, id, () => createField(id));
  const rowsAt = (id: string) => (rowKeys.readAt(values.peek(), id) as readonly object[] | undefined) ?? [];

  const createRow = (listId: string, key: string): FormRow<unknown> => {
    const id = `${listId}.${key}`;
    const position = () => ((rowKeys.readAt(values(), listId) as readonly object[] | undefined) ?? []).findIndex(row => rowKeys.keyOf(row) === key);
    return {
      key,
      index: owned(id, () => computed(position)),
      field: ((path: string) => field(`${id}.${path}`)) as FormRow<unknown>['field'],
      list: ((path: string) => list(`${id}.${path}`)) as FormRow<unknown>['list'],
      remove: () => changeRows(listId, rows => rows.filter(row => rowKeys.keyOf(row) !== key)),
      move: offset =>
        changeRows(listId, rows => {
          const from = rows.findIndex(row => rowKeys.keyOf(row) === key);
          const to = from + offset;
          if (from < 0 || to < 0 || to >= rows.length) return rows;
          const others = rows.filter((_, i) => i !== from);
          return [...others.slice(0, to), rows[from]!, ...others.slice(to)];
        }),
    };
  };
  const createList = (id: string): FormList<unknown> =>
    owned(`${id}[]`, () => {
      const insert = (index: number, row: object) => changeRows(id, rows => [...rows.slice(0, index), { ...row }, ...rows.slice(index)]);
      return {
        rows: computed(() =>
          ((at(id) as readonly object[] | undefined) ?? []).map(row => {
            const key = rowKeys.keyOf(row);
            return cached(rowObjects, `${id}.${key}`, () => createRow(id, key));
          }),
        ),
        error: computed(() => errorOf(id)),
        dirty: computed(() => isDirty(id)),
        append: row => insert(rowsAt(id).length, row as object),
        insert: (index, row) => insert(index, row as object),
      };
    });
  const list = (id: string): FormList<unknown> => cached(lists, id, () => createList(id));

  /** 無くなった行の状態を片付ける */
  const prune = () => {
    const alive = (id: string) => rowKeys.exists(values.peek(), id);
    for (const map of [fields, lists, rowObjects])
      for (const id of [...map.keys()]) {
        if (alive(id)) continue;
        map.delete(id);
        const key = map === lists ? `${id}[]` : id;
        disposers.get(key)?.();
        disposers.delete(key);
      }
    if ([...touched.peek()].some(id => !alive(id))) touched.update(set => new Set([...set].filter(alive)));
  };
  function changeRows(id: string, change: (rows: readonly object[]) => readonly object[]): void {
    batch(() => {
      write(id, change(rowsAt(id)));
      touch(id);
    });
    prune();
  }

  // ---- 保存 ----
  const clearState = () => {
    submitted.set(false);
    touched.set(new Set());
    serverErrors.set(new Map());
    formErrors.set([]);
  };
  const adopt = (snapshot: T, returned: T | void) => {
    const saved = returned ? rowKeys.unique(returned) : snapshot;
    if (returned) rowKeys.align(snapshot, saved);
    batch(() => {
      // 保存中に続けて入力した分は、変更として残す
      const merged = rowKeys.merge(snapshot, values.peek(), saved) as T;
      baseline.set(saved);
      values.set(merged);
      clearState();
    });
    prune();
  };
  const send = async (snapshot: T, abort: AbortSignal): Promise<SubmitResult> => {
    const settled = await checks.settle(checkTargets(snapshot));
    if (abort.aborted) return 'cancelled';
    if (settled === 'invalid') return 'invalid';
    if (settled !== 'ok') {
      formErrors.set([formText(settled === 'stale' ? 'changed' : 'checkFailed')]);
      return 'failed';
    }
    try {
      const returned = await options.onSubmit(snapshot, { signal: abort });
      if (abort.aborted) return 'cancelled';
      adopt(snapshot, returned);
      return 'saved';
    } catch (error) {
      if (abort.aborted) return 'cancelled';
      setErrorsFor(error instanceof FormSubmitError ? error.errors : { form: options.errorMessage?.(error) ?? formText('failed') }, snapshot);
      return 'failed';
    }
  };
  const submit = (): Promise<SubmitResult> => {
    if (run) return Promise.resolve('busy');
    batch(() => {
      clearState();
      submitted.set(true);
    });
    if (issues.peek().size) return Promise.resolve('invalid');
    const controller = new AbortController();
    saving.set(true);
    const done = send(values.peek(), controller.signal).finally(() => {
      if (run?.controller !== controller) return;
      run = undefined;
      saving.set(false);
    });
    run = { controller, done };
    return done;
  };
  const cancel = () => {
    run?.controller.abort();
    run = undefined;
    saving.set(false);
  };
  const reset = (next?: T) => {
    batch(() => {
      cancel();
      checks.clear();
      if (next) baseline.set(rowKeys.unique(next));
      values.set(baseline.peek());
      clearState();
    });
    prune();
  };

  // 消えていく表示を動かさないよう、シグナルは書き換えずに、通信だけを止める
  onCleanup(() => {
    run?.controller.abort();
    run = undefined;
    checks.stop();
    for (const dispose of disposers.values()) dispose();
    disposers.clear();
  });

  return {
    values,
    baseline,
    field: field as unknown as Form<T>['field'],
    list: list as unknown as Form<T>['list'],
    dirty: computed(() => !equal(values(), baseline())),
    valid: computed(() => !issues().size),
    saving,
    error: computed(() => [...formErrors(), submitted() || mode === 'always' ? (issues().get('') ?? '') : ''].filter(Boolean).join(' ')),
    submit,
    handleSubmit: async event => {
      event.preventDefault();
      const element = event.currentTarget as Element;
      const result = await submit();
      if (result === 'invalid' || result === 'failed') focusInvalid(element);
      return result;
    },
    save: async () => (await (run?.done ?? submit())) === 'saved',
    reset,
    discard: () => reset(),
    rebase: latest => {
      const next = rowKeys.unique(latest);
      rowKeys.align(baseline.peek(), next);
      batch(() => {
        const merged = rowKeys.merge(baseline.peek(), values.peek(), next) as T;
        baseline.set(next);
        values.set(merged);
        serverErrors.set(new Map());
        formErrors.set([]);
      });
      prune();
    },
    setErrors: errors => setErrorsFor(errors, values.peek()),
  };
}
