import { batch, computed, effect, onCleanup, signal, untrack, type ReadSignal } from '@hidemikimura/vanji';
import { writeValue, type Form } from '../form/form';
import { isRecord } from '../form/row-keys';
import { reportSecretFields } from '../internal/diagnostics';
import { changesOf, conflictsOf, isEmpty, isStorable, openRecord, pathsToRestore, sameChanges, type DraftDropReason, type DraftPath, type DraftRecord } from './record';
import { DraftClosedError, DraftConflictError, scopeKey, type DraftStore } from './store';

const DEFAULT_DELAY = 1000;
const DEFAULT_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

/** だれの、何の下書きか。1 つでも違えば、別の下書きになる。空の文字は使えない。 */
export interface DraftScope {
  /** テナント。無いアプリでは、決まった文字（'default' など）にする。 */
  tenant: string;
  /** サインインしている利用者。 */
  user: string;
  /** フォームの種類（'applicant' など）。 */
  form: string;
  /** レコードの id。新しく作るときは 'new' など。 */
  record: string;
}

export interface DraftOptions<T extends object> {
  /** 保存先。browserDrafts() か、自分のサーバーにつなぐ DraftStore。 */
  store: DraftStore;
  /** だれの、何の下書きか。作ったあとは変わらない。テナントやレコードが変わる画面では、部品ごと作り直す。 */
  scope: DraftScope;
  /** 下書きにする項目。書いた項目だけを保存する。パスワードなどの秘密は書かない。 */
  fields: readonly DraftPath<T>[];
  /** 値の形の版。項目の名前や形を変えたら、数を増やす。 */
  version: number;
  /** 前の版の下書きを、いまの形に読み替える。undefined を返すと（省くと）、前の版の下書きは捨てる。 */
  migrate?: (values: Readonly<Record<string, unknown>>, fromVersion: number) => Record<string, unknown> | undefined;
  /** 読んだ下書きの値（'address.city' のような場所ごと）の形が正しいか。false か例外なら、壊れているとして捨てる。省くと、配列とオブジェクトの別だけを見る。 */
  accepts?: (values: Readonly<Record<string, unknown>>) => boolean;
  /** 入力してから保存するまでの時間（ミリ秒。既定 1000）。打ち続けているあいだも、この間隔で保存する。 */
  delay?: number;
  /** 使える期間（ミリ秒。既定 7 日）。過ぎた下書きは、使わずに消す。 */
  maxAge?: number;
}

/**
 * 下書きの状態。idle: 保存していない変更がない。pending: 変更があり、まだ下書きにしていない。saving: 下書きを保存中。
 * saved: いまの入力が下書きにある（正式な保存ではない）。failed: 下書きの読み書きに失敗した。held: 前の下書きへの答えを待っていて、保存しない。
 */
export type DraftStatus = 'idle' | 'pending' | 'saving' | 'saved' | 'failed' | 'held';

/** 見つかった下書き。restore か discard で答えるまで、自動の保存は止まる。 */
export interface FoundDraft<P extends string = string> {
  /** stored: 画面を開いたときにあった。other-tab: 編集中に、ほかのタブ（端末）が保存した。 */
  source: 'stored' | 'other-tab';
  /** 保存した時刻（ミリ秒）。 */
  savedAt: number;
  /** 復元すると変わる項目。 */
  fields: readonly P[];
  /** そのうち、下書きのあとに値が変わった項目（ほかの人の保存や、いまの入力）。 */
  conflicts: readonly P[];
}

export interface Draft<T extends object> {
  status: ReadSignal<DraftStatus>;
  /** いまある下書きを保存した時刻（ミリ秒）。無ければ undefined。 */
  savedAt: ReadSignal<number | undefined>;
  /** 答えを待っている下書き。 */
  found: ReadSignal<FoundDraft<DraftPath<T>> | undefined>;
  /** 開いたときの下書きを、使わずに消した理由。 */
  dropped: ReadSignal<DraftDropReason | undefined>;
  /** 見つかった下書きをフォームに入れる。値が変わっていた項目（conflicts）は、既定ではいまの値を残す。'draft' なら下書きの値にする。 */
  restore: (conflicts?: 'current' | 'draft') => void;
  /** 見つかった下書きを捨てる。いまの入力は変えない。 */
  discard: () => void;
  /** いますぐ下書きを保存する（失敗したあとの再試行にも使う）。いまの入力が下書きになったか、変更がなければ true。 */
  save: () => Promise<boolean>;
  /**
   * この画面の下書きを消し、もう保存しない。onSubmit の中で、保存できた直後に画面を離れるときに呼ぶ（画面が消えても続くので、待たなくてよい）。
   * まだ答えていない前の下書きは残す。消せたら true。
   */
  complete: () => Promise<boolean>;
}

const newRevision = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
const keyOf = (scope: DraftScope): string => {
  const parts = (['tenant', 'user', 'form', 'record'] as const).map(name => {
    const value: unknown = scope[name];
    if (typeof value !== 'string' || !value) throw new Error(`[vanji-ui] createDraft: scope.${name} が空です。ほかの人やテナントの下書きと混ざらないよう、すべて決まってから作ってください。`);
    return value;
  });
  return scopeKey(parts);
};

/**
 * createForm の入力を、下書きとして自動で保存し、あとで復元する。createForm と同じ部品の中で作る。
 * form.dirty は変えない。正式に保存する・取り消す・元の値に戻すと、下書きも消える。
 */
export function createDraft<T extends object>(form: Form<T>, options: DraftOptions<T>): Draft<T> {
  const { store, version, migrate, accepts, delay = DEFAULT_DELAY, maxAge = DEFAULT_MAX_AGE } = options;
  const fields: readonly string[] = options.fields;
  const key = keyOf(options.scope);
  reportSecretFields(fields);

  /** この画面が最後に見た、保存先の下書き */
  const stored = signal<DraftRecord | undefined>(undefined);
  const waiting = signal<{ record: DraftRecord; source: FoundDraft['source'] } | undefined>(undefined);
  const dropped = signal<DraftDropReason | undefined>(undefined);
  /** 書けたかどうか分からない（失敗した）保存の revision。応答だけが失われ、保存先にはあることがある */
  const uncertain = signal<string | undefined>(undefined);
  const busy = signal(false);
  const failed = signal(false);
  let loaded = false;
  let finished = false;
  let closed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** 読み書きは 1 つずつ、順に行う。遅い前の保存が、後の保存を上書きしない */
  let queue: Promise<unknown> = Promise.resolve();

  const changes = computed(() => changesOf(fields, form.values(), form.baseline()));
  // 部品が消えたあとの最後の保存でも使うので、computed ではなく、元の値から求める
  const latest = () => changesOf(fields, form.values.peek(), form.baseline.peek());

  const load = async (source: FoundDraft['source']) => {
    const raw = await store.read(key);
    loaded = true;
    if (raw === undefined || raw === null) return stored.set(undefined);
    if (closed && source === 'stored') return;
    const current = form.values.peek();
    // 新しい版の画面が保存したもの。読めないが、捨ててもいけない
    if (isRecord(raw) && typeof raw.version === 'number' && raw.version > version) throw new Error('[vanji-ui] createDraft: 新しい版の画面が保存した下書きがあります。再読み込みしてください。');
    const record = openRecord(raw, { version, migrate, accepts, fields, current, now: Date.now() });
    if (typeof record === 'string') {
      dropped.set(record);
      stored.set(undefined);
      return store.remove(key, isRecord(raw) && typeof raw.revision === 'string' ? raw.revision : undefined);
    }
    // 入れても何も変わらない下書きは、聞かずに引き継ぐ（変更がなければ、このあと消える）
    const isOwn = record.revision === uncertain.peek();
    if (!isOwn && pathsToRestore(record, current).length) waiting.set({ record, source });
    else stored.set(record);
  };

  const attempt = async (record: DraftRecord) => {
    try {
      await store.write(key, record, stored.peek()?.revision);
    } catch (error) {
      if (!(error instanceof DraftConflictError) && !(error instanceof DraftClosedError)) uncertain.set(record.revision);
      throw error;
    }
    batch(() => {
      stored.set(record);
      uncertain.set(undefined);
    });
  };
  const write = async (record: DraftRecord) => {
    try {
      await attempt(record);
    } catch (error) {
      if (error instanceof DraftClosedError) {
        finished = true;
        return;
      }
      if (!(error instanceof DraftConflictError)) throw error;
      await load('other-tab');
      if (!waiting.peek()) await attempt(record);
    }
  };
  /** この画面が書いたか、引き継いだ下書きを消す */
  const clear = async () => {
    for (const revision of [stored.peek()?.revision, uncertain.peek()]) if (revision) await store.remove(key, revision);
    batch(() => {
      stored.set(undefined);
      uncertain.set(undefined);
    });
  };

  /** 保存先を、いまの入力に合わせる */
  const sync = async () => {
    if (!loaded) await load('stored');
    if (waiting.peek()) return;
    const now = latest();
    const known = stored.peek();
    if (finished || isEmpty(now)) return clear();
    if (known && sameChanges(known, now)) return;
    const unsafe = Object.keys(now.values).find(path => !isStorable(now.values[path]));
    if (unsafe) throw new Error(`[vanji-ui] createDraft: ${unsafe} の値は JSON にできないため、下書きにできません。fields から外すか、文字や数で持ってください。`);
    const savedAt = Date.now();
    await write({ revision: newRevision(), savedAt, expiresAt: Number.isFinite(maxAge) ? savedAt + maxAge : null, version, ...now });
  };
  const enqueue = (): Promise<boolean> => {
    clearTimeout(timer);
    timer = undefined;
    const done = queue.then(async () => {
      busy.set(true);
      try {
        await sync();
        failed.set(false);
        return !waiting.peek();
      } catch (error) {
        failed.set(true);
        console.error(error);
        return false;
      } finally {
        busy.set(false);
      }
    });
    queue = done;
    return done;
  };
  const isSynced = () => {
    const known = stored();
    return isEmpty(changes()) ? !known && !uncertain() : !!known && sameChanges(known, changes());
  };

  effect(() => {
    const done = isSynced();
    if (waiting() || done || finished) return;
    const isUnchanged = isEmpty(changes());
    untrack(() => {
      if (isUnchanged) void enqueue(); // 保存・取り消しのあとは、待たずに消す
      else timer ??= setTimeout(enqueue, delay);
    });
  });
  void enqueue(); // 前の下書きを読む

  /** スマートフォンでは、これが最後の機会になることがある */
  const flush = () => {
    if (timer !== undefined) void enqueue();
  };
  const onHide = () => {
    if (document.visibilityState === 'hidden') flush();
  };
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', flush);
  onCleanup(() => {
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('pagehide', flush);
    // 書いている途中に捨てた・保存できた入力を、残さない。途中のものが終わってから、もう一度合わせる
    if (timer !== undefined || busy.peek()) void enqueue();
    closed = true;
  });

  type Path = DraftPath<T>;
  const answer = (apply: (record: DraftRecord) => void) => {
    const current = waiting.peek();
    if (!current) return;
    batch(() => {
      apply(current.record);
      // 答えた下書きを土台にする。次の保存で上書きするか、変更がなければ消える
      stored.set(current.record);
      waiting.set(undefined);
    });
  };

  return {
    status: computed(() => {
      if (waiting()) return 'held';
      if (failed()) return 'failed';
      if (isEmpty(changes())) return 'idle';
      if (isSynced()) return 'saved';
      return busy() ? 'saving' : 'pending';
    }),
    savedAt: computed(() => stored()?.savedAt),
    found: computed(() => {
      const current = waiting();
      if (!current) return undefined;
      const { record, source } = current;
      return { source, savedAt: record.savedAt, fields: pathsToRestore(record, form.values()) as Path[], conflicts: conflictsOf(record, form.values()) as Path[] };
    }),
    dropped,
    restore: (prefer = 'current') =>
      answer(record => {
        const kept = prefer === 'draft' ? [] : conflictsOf(record, form.values.peek());
        for (const path of pathsToRestore(record, form.values.peek())) if (!kept.includes(path)) writeValue(form, path, record.values[path]);
      }),
    discard: () => answer(() => {}),
    save: enqueue,
    complete: () => {
      finished = true;
      return enqueue();
    },
  };
}
