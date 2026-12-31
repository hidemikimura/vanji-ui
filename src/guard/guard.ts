import { batch, computed, effect, onCleanup, signal, untrack, type ReadSignal } from '@hidemikimura/vanji';
import { guardText } from './text';

/** 保存していない変更を持つもの。createForm の戻り値を、そのまま渡せる。 */
export interface LeaveSource {
  /** 保存していない変更があるか。 */
  dirty: () => boolean;
  /** 保存して、できたかを返す。無ければ「保存して移動」を出さない。 */
  save?: () => Promise<boolean>;
  /** 変更を捨てる。 */
  discard?: () => void;
}
export type LeaveAnswer = 'stay' | 'discard' | 'save';

/** 確認の内容（LeaveDialog が表示する）。 */
export interface LeaveRequest {
  /** 変更のあるものの名前（register の name）。 */
  names: readonly string[];
  /** 「保存して移動」を選べるか（変更のあるものすべてに save があるとき）。 */
  canSave: boolean;
}

/** 登録したもの 1 つ分の確認。Dialog や Drawer を閉じるときに使う。 */
export interface LeaveHandle {
  /** この変更についてだけ確認する。離れてよければ true。 */
  confirm: () => Promise<boolean>;
  /**
   * 変更が無ければ、すぐに close を呼んで true を返す。あれば false を返して確認し、離れてよくなったら close を呼ぶ。
   * `Dialog({ open, onCloseRequest: () => handle.tryClose(() => open.set(false)) })`
   */
  tryClose: (close: () => void) => boolean;
  unregister: () => void;
}

export interface LeaveGuard {
  /** 変更を持つものを登録する。部品の中で呼ぶと、部品が消えたときに外れる。 */
  register: (source: LeaveSource, options?: { name?: string }) => LeaveHandle;
  /** 登録したもののどれかに、保存していない変更があるか。 */
  dirty: ReadSignal<boolean>;
  /**
   * 離れてよいかを確認する（テナントの切り替えなど、Router を通らない操作で使う）。変更が無ければ、確認を出さずに true。
   * 確認中に別の確認を求めると、先の方は false になり、新しい方だけが残る。保存中は新しい方が false になる。
   */
  confirm: () => Promise<boolean>;
  /** createRouter の beforeLeave に渡す。 */
  beforeLeave: () => boolean | Promise<boolean>;
  /** 確認中の内容。 */
  request: ReadSignal<LeaveRequest | undefined>;
  /** 確認の中で「保存して移動」を実行中か。 */
  saving: ReadSignal<boolean>;
  /** 確認に答える（LeaveDialog が呼ぶ）。 */
  answer: (answer: LeaveAnswer) => Promise<void>;
  /** 確認を出す部品があることを知らせる（LeaveDialog が呼ぶ）。戻り値で外す。 */
  attach: () => () => void;
}

interface Entry extends LeaveSource {
  name?: string;
}
interface Pending {
  entries: readonly Entry[];
  resolve: (ok: boolean) => void;
}

const dirtyOf = (entries: readonly Entry[]) => entries.filter(entry => entry.dirty());

/**
 * 保存していない変更の離脱確認。アプリに 1 つ作り、LeaveDialog を 1 つ置く。
 * 変更があるあいだだけ、タブを閉じる・再読み込みのブラウザの確認（beforeunload）も有効にする。
 */
export function createLeaveGuard(): LeaveGuard {
  const entries = signal<readonly Entry[]>([]);
  const pending = signal<Pending | undefined>(undefined);
  const saving = signal(false);
  const dialogs = signal(0);
  const dirty = computed(() => dirtyOf(entries()).length > 0);

  // 変更が無いときに beforeunload を付けたままにすると、ブラウザの「戻る」の高速な復元（bfcache）が効かなくなる
  effect(() => {
    if (!dirty()) return undefined;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  });

  const settle = (ok: boolean) => {
    const current = pending.peek();
    batch(() => {
      pending.set(undefined);
      saving.set(false);
    });
    current?.resolve(ok);
  };
  const namesText = (list: readonly Entry[]) => list.flatMap(entry => entry.name ?? []);
  const ask = (targets: () => readonly Entry[]): Promise<boolean> =>
    untrack(() => {
      const changed = dirtyOf(targets());
      if (!changed.length) return Promise.resolve(true);
      if (saving()) return Promise.resolve(false);
      if (!dialogs()) {
        // LeaveDialog が置かれていないときも、確認なしで変更を失わないようにする
        const ok = window.confirm(leaveMessage({ names: namesText(changed), canSave: false }));
        if (ok) changed.forEach(entry => entry.discard?.());
        return Promise.resolve(ok);
      }
      pending()?.resolve(false);
      return new Promise<boolean>(resolve => pending.set({ entries: changed, resolve }));
    });

  const answer = async (choice: LeaveAnswer): Promise<void> => {
    const current = pending.peek();
    if (!current || saving.peek()) return;
    if (choice === 'stay') return settle(false);
    if (choice === 'discard') {
      batch(() => current.entries.forEach(entry => entry.discard?.()));
      return settle(true);
    }
    saving.set(true);
    let ok = true;
    try {
      for (const entry of current.entries) if (ok && entry.dirty()) ok = !!(await entry.save?.()) && !entry.dirty();
    } catch {
      // 保存の失敗は、フォームの側が画面に出す
      ok = false;
    }
    // 保存中に確認が取り消されていたら、あとから出た別の確認に答えない
    if (pending.peek() === current) settle(ok);
  };

  const guard: LeaveGuard = {
    register: (source, options = {}) => {
      const entry: Entry = { dirty: () => source.dirty(), save: source.save && (() => source.save!()), discard: source.discard && (() => source.discard!()), name: options.name };
      entries.update(list => [...list, entry]);
      const unregister = () => {
        // 確認の途中で編集していた画面が消えたら、失う変更はもう無い
        const current = pending.peek();
        entries.update(list => list.filter(item => item !== entry));
        if (current?.entries.every(item => !entries.peek().includes(item)) && !saving.peek()) settle(true);
      };
      onCleanup(unregister);
      const confirm = () => ask(() => entries().filter(item => item === entry));
      return {
        confirm,
        tryClose: close => {
          if (!untrack(() => entry.dirty())) {
            close();
            return true;
          }
          void confirm().then(ok => ok && close());
          return false;
        },
        unregister,
      };
    },
    dirty,
    confirm: () => ask(() => entries()),
    beforeLeave: () => !dirty.peek() || guard.confirm(),
    request: computed(() => {
      const current = pending();
      return current && { names: namesText(current.entries), canSave: current.entries.every(entry => !!entry.save) };
    }),
    saving,
    answer,
    attach: () => {
      dialogs.update(n => n + 1);
      return () => {
        dialogs.update(n => n - 1);
        if (!dialogs.peek()) settle(false);
      };
    },
  };
  return guard;
}

/** 確認の本文。 */
export const leaveMessage = ({ names }: LeaveRequest): string => (names.length ? guardText('bodyNamed', { names: names.join(guardText('separator')) }) : guardText('body'));
