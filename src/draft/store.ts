import type { DraftRecord } from './record';

/** 保存先の下書きが、自分の知っているものと違う（ほかのタブや端末が先に保存した）。write の中で投げる。 */
export class DraftConflictError extends Error {
  constructor() {
    super('draft conflict');
    this.name = 'DraftConflictError';
  }
}

/** この利用者の下書きは、もう受け付けない（サインアウトなどで消したあと）。createDraft は、この画面での保存をやめる。write の中で投げる。 */
export class DraftClosedError extends Error {
  constructor() {
    super('draft store is closed');
    this.name = 'DraftClosedError';
  }
}

/** 下書きの保存先。ブラウザの中（browserDrafts）か、自分のサーバーにつなぐもの。失敗は例外（reject）で知らせる。 */
export interface DraftStore {
  /** 下書きを読む。無ければ undefined。中身は createDraft が検査する。 */
  read: (key: string) => unknown;
  /**
   * 下書きを書く。いま保存先にあるものの revision が expected と違えば、書かずに DraftConflictError を投げる
   * （expected が undefined なら「まだ無い」はず）。
   */
  write: (key: string, record: DraftRecord, expected: string | undefined) => Promise<void> | void;
  /** 下書きを消す。expected を渡したときは、revision が同じものだけを消す（違えば、何もせずに終わる）。 */
  remove: (key: string, expected?: string) => Promise<void> | void;
}

export interface BrowserDraftsOptions {
  /** 保存する場所（既定は localStorage）。タブを閉じたら消すなら sessionStorage を渡す。 */
  storage?: Storage;
  /** 保存するときの名前の頭（既定 'vanji-ui-draft/'）。 */
  prefix?: string;
}
export interface BrowserDraftStore extends DraftStore {
  /** その利用者の下書きを、すべて消す（サインアウトのとき）。開いている画面の、待っている保存も受け付けない。 */
  clear: (owner: { tenant: string; user: string }) => void;
}

const parse = (text: string | null): unknown => {
  if (text === null) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text; // 壊れている。createDraft が 'broken' として扱う
  }
};
const fieldOf = (raw: unknown, name: 'revision' | 'expiresAt') => (typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>)[name] : undefined);

/** clear で消した利用者（名前の頭）と、そのあとで開き直した下書き。開いたままの画面が書き戻すのを防ぐ */
const closedIn = new WeakMap<Storage, Map<string, Set<string>>>();
const closedOwners = (area: Storage): Map<string, Set<string>> => {
  const owners = closedIn.get(area) ?? new Map<string, Set<string>>();
  closedIn.set(area, owners);
  return owners;
};
const reopen = (area: Storage, name: string): void => closedOwners(area).forEach((reopened, owner) => void (name.startsWith(owner) && reopened.add(name)));
const isClosed = (area: Storage, name: string): boolean => [...closedOwners(area)].some(([owner, reopened]) => name.startsWith(owner) && !reopened.has(name));

/**
 * ブラウザの中に下書きを置く。暗号化はしない。同じ端末・同じオリジンのスクリプトから読める。
 * ほかのタブとの競合は、書く直前に比べて見つける（まったく同時の書き込みまでは防げない）。
 */
export function browserDrafts({ storage, prefix = 'vanji-ui-draft/' }: BrowserDraftsOptions = {}): BrowserDraftStore {
  // 使えない環境では、参照するだけで例外になる。createDraft が失敗として扱えるよう、使うときに読む
  const area = () => storage ?? localStorage;
  const names = () => Array.from({ length: area().length }, (_, i) => area().key(i)!).filter(name => name.startsWith(prefix));
  let swept = false;
  const sweep = () => {
    if (swept) return;
    swept = true;
    const now = Date.now();
    for (const name of names()) {
      const expiresAt = fieldOf(parse(area().getItem(name)), 'expiresAt');
      if (typeof expiresAt === 'number' && expiresAt <= now) area().removeItem(name);
    }
  };
  return {
    read: key => {
      reopen(area(), prefix + key);
      return parse(area().getItem(prefix + key));
    },
    write: (key, record, expected) => {
      if (isClosed(area(), prefix + key)) throw new DraftClosedError();
      sweep();
      if (fieldOf(parse(area().getItem(prefix + key)), 'revision') !== expected) throw new DraftConflictError();
      area().setItem(prefix + key, JSON.stringify(record));
    },
    remove: (key, expected) => {
      if (expected === undefined || fieldOf(parse(area().getItem(prefix + key)), 'revision') === expected) area().removeItem(prefix + key);
    },
    clear: ({ tenant, user }) => {
      const owner = `${prefix}${scopeKey([tenant, user])}/`;
      for (const name of names()) if (name.startsWith(owner)) area().removeItem(name);
      closedOwners(area()).set(owner, new Set());
    },
  };
}

/** 区切りの文字を含む値でも、ほかの組み合わせと同じにならない名前にする。 */
export const scopeKey = (parts: readonly string[]): string => parts.map(encodeURIComponent).join('/');
