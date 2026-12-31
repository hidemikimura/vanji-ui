import { signal, type ReadSignal } from '@hidemikimura/vanji';

export interface CheckContext<T> {
  /** 値が変わった・リセットした・画面が消えたときに中止される。fetch に渡す。 */
  signal: AbortSignal;
  /** 検証を始めたときの、フォーム全体の値。 */
  values: T;
}

/** 非同期の検証（重複の確認など）。 */
export interface FormCheck<T, V> {
  /** 誤りの文言を返す。問題なければ ''。通信の失敗は例外のままにする（誤りとも、正しいともしない）。 */
  run: (value: V, context: CheckContext<T>) => Promise<string | void> | string | void;
  /** 値が変わってから始めるまでの待ち時間（既定 300ms）。 */
  delay?: number;
  /** 保存済みの値から変わっていないときも検証する（既定は、しない）。 */
  always?: boolean;
}

type Status = 'pending' | 'ok' | 'invalid' | 'failed';
interface CheckState {
  value: unknown;
  status: Status;
  message: string;
}
export interface CheckTarget {
  id: string;
  value: unknown;
  check: FormCheck<never, never>;
}
/** stale: 検証の途中で、その項目の値が変わった */
export type Settled = 'ok' | 'invalid' | 'failed' | 'stale';

const DEFAULT_DELAY = 300;

const aborted = (abort: AbortSignal) => new Promise<void>(resolve => abort.addEventListener('abort', () => resolve(), { once: true }));

const sleep = (ms: number, abort: AbortSignal) =>
  new Promise<void>(resolve => {
    const timer = setTimeout(resolve, ms);
    abort.addEventListener('abort', () => (clearTimeout(timer), resolve()), { once: true });
  });

/** 項目ごとの非同期の検証。結果は「どの値を調べたか」と一緒に持ち、いまの値と違えば使わない。 */
export function createChecks(current: (id: string) => unknown, values: ReadSignal<unknown>) {
  const states = signal<ReadonlyMap<string, CheckState>>(new Map());
  const running = new Map<string, AbortController>();

  const put = (id: string, state: CheckState) => states.update(map => new Map(map).set(id, state));
  const drop = (id: string) => {
    running.get(id)?.abort();
    running.delete(id);
    if (states.peek().has(id)) states.update(map => new Map([...map].filter(([key]) => key !== id)));
  };
  const start = async ({ id, value, check }: CheckTarget, delay: number): Promise<Settled> => {
    running.get(id)?.abort();
    const controller = new AbortController();
    running.set(id, controller);
    const { signal: abort } = controller;
    put(id, { value, status: 'pending', message: '' });
    if (delay > 0) await sleep(delay, abort);
    if (abort.aborted) return 'stale';
    const answer = Promise.resolve()
      .then(() => (check as FormCheck<unknown, unknown>).run(value, { signal: abort, values: values.peek() }))
      .then(
        message => ({ status: message ? ('invalid' as const) : ('ok' as const), message: message || '' }),
        () => ({ status: 'failed' as const, message: '' }),
      );
    // 古い検証の結果で、新しい値の結果を上書きしない。中止しても応答を待ち続ける run でも、ここで打ち切る
    const result = await Promise.race([answer, aborted(abort)]);
    if (!result || abort.aborted) return 'stale';
    running.delete(id);
    put(id, { value, ...result });
    return result.status;
  };
  const stop = () => {
    for (const controller of running.values()) controller.abort();
    running.clear();
  };
  const stateFor = (id: string, value: unknown) => {
    const state = states().get(id);
    return state && Object.is(state.value, value) ? state : undefined;
  };

  return {
    /** いまの値の検証中か。 */
    pending: (id: string) => stateFor(id, current(id))?.status === 'pending',
    /** いまの値について分かっている誤り。 */
    issue: (id: string) => stateFor(id, current(id))?.message ?? '',
    /** 値に合わせて、要らなくなった検証をやめ、必要なものを始める。 */
    sync: (targets: readonly CheckTarget[]) => {
      const wanted = new Set(targets.map(target => target.id));
      for (const id of [...states.peek().keys()]) if (!wanted.has(id)) drop(id);
      for (const target of targets) {
        const state = states.peek().get(target.id);
        if (!state || !Object.is(state.value, target.value)) void start(target, target.check.delay ?? DEFAULT_DELAY);
      }
    },
    /** 保存の前に、すべての検証を（待ち時間なしで）終わらせる。 */
    settle: async (targets: readonly CheckTarget[]): Promise<Settled> => {
      const results = await Promise.all(
        targets.map(target => {
          const state = states.peek().get(target.id);
          return state && Object.is(state.value, target.value) && (state.status === 'ok' || state.status === 'invalid') ? state.status : start(target, 0);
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
