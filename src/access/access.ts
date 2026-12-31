import { computed, untrack, type ReadSignal } from '@hidemikimura/vanji';
import { accessText } from './text';

/** 利用側の判定結果。true: 操作できる。'hide': 見せない。{ deny }: 見せるが操作できない（理由を出す）。 */
export type AccessDecision = true | 'hide' | { deny: string };

/** 操作 1 つの状態。pending: 取得中。unknown: 判定が無い、または取得に失敗した。allowed 以外では操作できない。 */
export type AccessState = 'allowed' | 'denied' | 'hidden' | 'pending' | 'unknown';

/** 取得した判定。scope は、どのテナント（や利用者）についての判定か。 */
export interface AccessData<K extends string> {
  scope: string;
  decisions: Readonly<Partial<Record<K, AccessDecision>>>;
}

export interface AccessOptions<K extends string> {
  /** いまの範囲（テナントの id など）。判定の scope と違うあいだは、取得中とみなす。 */
  scope: () => string;
  /** 取得した判定。まだ無ければ undefined。 */
  data: () => AccessData<K> | undefined;
  /** 取得中・更新中か。true のあいだは、前の判定があっても操作させない。 */
  loading?: () => boolean;
}

/** 操作 1 つ分の表示の制御。 */
export interface AccessGateState {
  state: () => AccessState;
  allowed: () => boolean;
  /** 部品の disabled に渡す。allowed のとき以外は true。 */
  disabled: () => boolean;
  hidden: () => boolean;
  /** 操作できない理由（操作できるときと、見せないときは ''）。 */
  reason: () => string;
}

export interface Access<K extends string> {
  /** 操作できるか。イベントの中で、実行の直前にも確かめられる。 */
  can: (action: K) => boolean;
  gate: (action: K) => AccessGateState;
  /** 判定がそろっているか。 */
  ready: ReadSignal<boolean>;
}

/**
 * 利用側の判定結果を、表示・非表示・操作不可・理由にそろえる。権限の仕組みや名前は決めない。
 * 画面の表示を合わせるためのもので、認可ではない。API は、呼ばれるたびにサーバーで権限を確かめる。
 */
export function createAccess<K extends string>(options: AccessOptions<K>): Access<K> {
  const current = computed(() => {
    const data = options.data();
    return data && data.scope === options.scope() && !options.loading?.() ? data : undefined;
  });
  const pending = computed(() => {
    const data = options.data();
    return !!options.loading?.() || (!!data && data.scope !== options.scope());
  });
  const decisionOf = (action: K): AccessDecision | undefined => {
    const decisions = current()?.decisions;
    return decisions && Object.hasOwn(decisions, action) ? decisions[action] : undefined;
  };
  const stateOf = (action: K): AccessState => {
    const decision = decisionOf(action);
    if (decision === true) return 'allowed';
    if (decision === 'hide') return 'hidden';
    // 知らない形の判定（true 以外の値など）では、操作させない
    if (decision) return 'denied';
    return pending() ? 'pending' : 'unknown';
  };
  const reasonOf = (action: K): string => {
    const state = stateOf(action);
    if (state === 'pending' || state === 'unknown') return accessText(state);
    const decision = decisionOf(action);
    return state === 'denied' ? (typeof decision === 'object' && decision.deny) || accessText('denied') : '';
  };
  return {
    can: action => untrack(() => stateOf(action) === 'allowed'),
    gate: action => ({
      state: () => stateOf(action),
      allowed: () => stateOf(action) === 'allowed',
      disabled: () => stateOf(action) !== 'allowed',
      hidden: () => stateOf(action) === 'hidden',
      reason: () => reasonOf(action),
    }),
    ready: computed(() => !!current()),
  };
}
