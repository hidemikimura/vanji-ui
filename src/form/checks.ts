import { signal, type ReadSignal } from '@hidemikimura/vanji';
import { reportDependency, watchValues } from '../internal/diagnostics';
import type { CheckPath, DependencyPath, PathValue } from './paths';
import { equal } from './row-keys';

interface CheckBase<T> {
  /** 値か依存する項目が変わった・リセットした・画面が消えたときに中止される。fetch に渡す。 */
  signal: AbortSignal;
  /** 検証を始めたときの、フォーム全体の値。対象のほかに読む項目は、dependsOn にも書く。 */
  values: T;
}
interface CheckDependencies<T, D extends string> {
  /** dependsOn に書いた項目の、検証を始めたときの値。'*' は、検証する項目と同じ行になる。 */
  dependency<P extends D>(path: P): PathValue<T, P>;
}
/** run に渡すもの。checks に直接書くと dependency も使える。別に書く FormCheck では、依存する項目を 3 つ目の型に書いたときだけ使える。 */
export type CheckContext<T, D extends string = never> = CheckBase<T> & ([D] extends [never] ? unknown : CheckDependencies<T, D>);

/** 非同期の検証（重複の確認など）。 */
export interface FormCheck<T, V, D extends string = never> {
  /** 誤りの文言を返す。問題なければ ''。通信の失敗は例外のままにする（誤りとも、正しいともしない）。 */
  run: (value: V, context: CheckContext<T, D>) => Promise<string | void> | string | void;
  /**
   * 結果を左右する、ほかの項目（会社ごとの重複確認なら ['company']）。対象か、ここに書いた項目が変わると、前の結果を捨てて確かめ直す。
   * 同じ行の項目は '*' で書く（['lines.*.warehouse']）。
   */
  dependsOn?: readonly D[];
  /** 値が変わってから始めるまでの待ち時間（既定 300ms）。 */
  delay?: number;
  /** 対象も依存する項目も、保存済みの値から変わっていないときも検証する（既定は、しない）。 */
  always?: boolean;
}

/** checks に渡す形。場所ごとに、値と、依存できる項目の型が決まる。 */
export type FormChecks<T> = { readonly [P in CheckPath<T>]?: FormCheck<T, PathValue<T, P>, DependencyPath<T, P>> };

type Status = 'pending' | 'ok' | 'invalid' | 'failed';
/** 検証した項目の場所と値の組。1 つ目が対象、残りが依存する項目。 */
type Inputs = readonly (readonly [id: string, value: unknown])[];
interface CheckState {
  inputs: Inputs;
  status: Status;
  message: string;
}
export interface CheckTarget {
  id: string;
  /** checks に書いた場所（'lines.*.code'）。 */
  pattern: string;
  inputs: Inputs;
  check: FormCheck<never, never>;
  /** 場所の '*' を、対象と同じ行にする。 */
  resolve: (path: string) => string;
}
/** stale: 検証の途中で、対象か依存する項目の値が変わった */
export type Settled = 'ok' | 'invalid' | 'failed' | 'stale';

const DEFAULT_DELAY = 300;

const aborted = (abort: AbortSignal) => new Promise<void>(resolve => abort.addEventListener('abort', () => resolve(), { once: true }));

const sleep = (ms: number, abort: AbortSignal) =>
  new Promise<void>(resolve => {
    const timer = setTimeout(resolve, ms);
    abort.addEventListener('abort', () => (clearTimeout(timer), resolve()), { once: true });
  });

const sameInputs = (a: Inputs, b: Inputs) => a.length === b.length && a.every(([id, value], i) => id === b[i]![0] && equal(value, b[i]![1]));

/**
 * 項目ごとの非同期の検証。結果は「どの値の組み合わせ（対象と、依存する項目）を調べたか」と一緒に持ち、いまの値と違えば使わない。
 * readAt は、フォームの値から、その場所の値を読む。
 */
export function createChecks(readAt: (values: unknown, id: string) => unknown, values: ReadSignal<unknown>) {
  const states = signal<ReadonlyMap<string, CheckState>>(new Map());
  const running = new Map<string, AbortController>();

  const put = (id: string, state: CheckState) => states.update(map => new Map(map).set(id, state));
  const drop = (id: string) => {
    running.get(id)?.abort();
    running.delete(id);
    if (states.peek().has(id)) states.update(map => new Map([...map].filter(([key]) => key !== id)));
  };
  /** 誤りの文言を返す。snapshot は、対象・依存する項目・フォーム全体で同じ時点の値。 */
  const call = ({ id, pattern, check, resolve }: CheckTarget, snapshot: unknown, abort: AbortSignal) => {
    const dependency = (path: string) => {
      reportDependency(check, pattern, path);
      return readAt(snapshot, resolve(path));
    };
    return (check as unknown as FormCheck<unknown, unknown, string>).run(readAt(snapshot, id), { signal: abort, values: watchValues(check, pattern, snapshot), dependency: dependency as never });
  };
  const start = async (target: CheckTarget, delay: number, submitted?: unknown): Promise<Settled> => {
    const { id, inputs } = target;
    running.get(id)?.abort();
    const controller = new AbortController();
    running.set(id, controller);
    const { signal: abort } = controller;
    put(id, { inputs, status: 'pending', message: '' });
    if (delay > 0) await sleep(delay, abort);
    if (abort.aborted) return 'stale';
    // 対象と依存する項目が変わっていれば中止されているので、いまの値は inputs と同じ組み合わせ
    const snapshot = submitted ?? values.peek();
    const answer = Promise.resolve()
      .then(() => call(target, snapshot, abort))
      .then(
        message => ({ status: message ? ('invalid' as const) : ('ok' as const), message: message || '' }),
        () => ({ status: 'failed' as const, message: '' }),
      );
    // 古い検証の結果で、新しい値の結果を上書きしない。中止しても応答を待ち続ける run でも、ここで打ち切る
    const result = await Promise.race([answer, aborted(abort)]);
    if (!result || abort.aborted) return 'stale';
    running.delete(id);
    put(id, { inputs, ...result });
    return result.status;
  };
  const stop = () => {
    for (const controller of running.values()) controller.abort();
    running.clear();
  };
  /** いまの値の組み合わせについての状態。 */
  const stateFor = (id: string) => {
    const state = states().get(id);
    return state?.inputs.every(([key, value]) => equal(readAt(values(), key), value)) ? state : undefined;
  };

  return {
    /** いまの値の組み合わせを検証中か。 */
    pending: (id: string) => stateFor(id)?.status === 'pending',
    /** いまの値の組み合わせについて分かっている誤り。 */
    issue: (id: string) => stateFor(id)?.message ?? '',
    /** 値に合わせて、要らなくなった検証をやめ、必要なものを始める。 */
    sync: (targets: readonly CheckTarget[]) => {
      const wanted = new Set(targets.map(target => target.id));
      for (const id of [...states.peek().keys()]) if (!wanted.has(id)) drop(id);
      for (const target of targets) {
        const state = states.peek().get(target.id);
        if (!state || !sameInputs(state.inputs, target.inputs)) void start(target, target.check.delay ?? DEFAULT_DELAY);
      }
    },
    /** 保存の前に、送る値（snapshot）について、すべての検証を（待ち時間なしで）終わらせる。 */
    settle: async (targets: readonly CheckTarget[], snapshot: unknown): Promise<Settled> => {
      const results = await Promise.all(
        targets.map(target => {
          const state = states.peek().get(target.id);
          return state && sameInputs(state.inputs, target.inputs) && (state.status === 'ok' || state.status === 'invalid') ? state.status : start(target, 0, snapshot);
        }),
      );
      return (['invalid', 'failed', 'stale'] as const).find(status => results.includes(status)) ?? 'ok';
    },
    stop,
    clear: () => {
      stop();
      states.set(new Map());
    },
  };
}
